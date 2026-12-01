"""Collect the local RustDesk service through read-only Linux and SQLite interfaces."""
from contextlib import closing
from datetime import datetime
import ipaddress
import json
import os
from pathlib import Path
import re
import socket
import sqlite3
import subprocess
import time
from urllib.parse import urlsplit

from store import DATA, db, put_cache


INSTALL = Path(os.environ.get('PANEL_RUSTDESK_DIR', '/opt/rustdesk')).resolve()
CONTAINER = os.environ.get('PANEL_RUSTDESK_CONTAINER', '')
DEVICE_LIMIT = 200
AUDIT_LIMIT = 80
RELAY_EVENT_LIMIT = 60
HISTORY_SECONDS = 7 * 86400
PEER_ID = re.compile(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,99}')
PORT_GROUPS = {21115: 'signal', 21116: 'signal', 21117: 'relay', 21118: 'web_signal', 21119: 'web_relay'}
EXPECTED_PORTS = (
    ('TCP', 21114, 'API / 后台'),
    ('TCP', 21115, 'NAT / 探针'),
    ('TCP', 21116, 'ID 信令 TCP'),
    ('UDP', 21116, 'ID 信令 UDP'),
    ('TCP', 21117, '中继 Relay'),
    ('TCP', 21118, 'WebSocket ID'),
    ('TCP', 21119, 'WebSocket 中继'),
)


def optional_web_url(variable):
    value = os.environ.get(variable, '')
    try:
        url = urlsplit(value)
        if url.scheme == 'https' and url.hostname and not url.username and not url.password:
            return value
    except ValueError:
        pass
    return ''


ENDPOINTS = {
    'id_server': os.environ.get('PANEL_RUSTDESK_ID_SERVER', ''),
    'relay_server': os.environ.get('PANEL_RUSTDESK_RELAY_SERVER', ''),
    'api_server': os.environ.get('PANEL_RUSTDESK_API_SERVER', ''),
    'admin_url': optional_web_url('PANEL_RUSTDESK_ADMIN_URL'),
    'webclient_url': optional_web_url('PANEL_RUSTDESK_WEBCLIENT_URL'),
}
RELAY_PAIR = re.compile(r'\bRelayrequest ([A-Za-z0-9_-]+) from (\S+) got paired')
RELAY_REQUEST = re.compile(r'\bNew relay request ([A-Za-z0-9_-]+) from (\S+)')
RELAY_CLOSED = re.compile(r'\bRelay of (\S+) closed')
RELAY_REJECTED = re.compile(r'\b(?:Relay )?[Aa]uthentication failed from (\S+).*invalid key')


def masked_ip(value):
    try:
        address = ipaddress.ip_address(value)
    except ValueError:
        return None
    if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
        address = address.ipv4_mapped
    if isinstance(address, ipaddress.IPv4Address):
        return '.'.join(str(address).split('.')[:3]) + '.x'
    return ':'.join(address.exploded.split(':')[:3]) + '::/48'


def masked_endpoint(endpoint):
    if not endpoint:
        return None
    host = endpoint.rsplit(':', 1)[0].strip('[]')
    return masked_ip(host)


def inspect_container():
    result = subprocess.run(
        ['/usr/bin/docker', 'inspect', '--format', '{{json .State}}|{{.Config.Image}}|{{.RestartCount}}', CONTAINER],
        check=False, capture_output=True, text=True, timeout=3,
    )
    if result.returncode:
        raise RuntimeError('无法读取 RustDesk 容器状态')
    parts = result.stdout.strip().split('|')
    state = json.loads(parts[0])
    image = parts[1] if len(parts) > 1 else ''
    restarts = int(parts[2]) if len(parts) > 2 and parts[2].isdecimal() else 0
    return state, image, restarts


def read_database(relative):
    connection = sqlite3.connect((INSTALL / relative).as_uri() + '?mode=ro', uri=True, timeout=0.4)
    connection.row_factory = sqlite3.Row
    return closing(connection)


def receive(sock, length):
    data = bytearray()
    while len(data) < length:
        chunk = sock.recv(length - len(data))
        if not chunk:
            raise OSError('RustDesk query closed')
        data.extend(chunk)
    return bytes(data)


def varint(value):
    data = bytearray()
    while value >= 128:
        data.append((value & 127) | 128)
        value >>= 7
    return bytes(data + bytes([value]))


def field(number, payload):
    return varint((number << 3) | 2) + varint(len(payload)) + payload


def online_peers(ids):
    if not ids:
        return {}
    request = field(23, b''.join(field(2, identifier.encode('ascii')) for identifier in ids))
    size = next(n for n in range(1, 5) if len(request) * 4 + n - 1 < 1 << (8 * n))
    try:
        with socket.create_connection(('127.0.0.1', 21115), timeout=1.2) as sock:
            sock.sendall((len(request) * 4 + size - 1).to_bytes(size, 'little') + request)
            first = receive(sock, 1)
            length = int.from_bytes(first + receive(sock, first[0] & 3), 'little') >> 2
            bitmap_size = (len(ids) + 7) // 8
            prefix = varint((24 << 3) | 2) + varint(bitmap_size + 2) + field(1, b'')[:1] + varint(bitmap_size)
            if length != len(prefix) + bitmap_size:
                return None
            reply = receive(sock, length)
            if not reply.startswith(prefix):
                return None
    except OSError:
        return None
    bitmap = reply[len(prefix):]
    return {identifier: bool(bitmap[index // 8] & (1 << (7 - index % 8))) for index, identifier in enumerate(ids)}


def read_relay_events():
    try:
        result = subprocess.run(
            ['/usr/bin/docker', 'logs', '--timestamps', '--since', '24h', '--tail', '200', CONTAINER],
            check=False, capture_output=True, text=True, errors='replace', timeout=2.5,
        )
    except (OSError, subprocess.TimeoutExpired):
        return []
    if result.returncode != 0:
        return []
    combined = '\n'.join(part for part in (result.stdout, result.stderr) if part)
    rows = []
    initiators = {}
    for line in combined.splitlines():
        stamp, _, message = line.partition(' ')
        try:
            when = datetime.fromisoformat(stamp.replace('Z', '+00:00')).timestamp()
        except ValueError:
            continue
        req = RELAY_REQUEST.search(message)
        if req:
            initiators[req.group(1)] = masked_endpoint(req.group(2))
            continue
        pair = RELAY_PAIR.search(message)
        if pair:
            rows.append({
                'at': when, 'kind': 'paired',
                'peer': initiators.get(pair.group(1)),
                'partner': masked_endpoint(pair.group(2)),
            })
            continue
        closed = RELAY_CLOSED.search(message)
        if closed:
            rows.append({'at': when, 'kind': 'closed', 'peer': masked_endpoint(closed.group(1)), 'partner': None})
            continue
        rejected = RELAY_REJECTED.search(message)
        if rejected:
            rows.append({'at': when, 'kind': 'rejected', 'peer': masked_endpoint(rejected.group(1)), 'partner': None})
    rows.sort(key=lambda item: item['at'], reverse=True)
    return rows[:RELAY_EVENT_LIMIT]


def read_extension_data(running, now):
    with read_database('transport/db_v2.sqlite3') as transport, read_database('api/rustdeskapi.db') as api:
        transport_total = transport.execute('SELECT count(*) FROM peer').fetchone()[0]
        registered = {
            row['id']: row['created_at'] for row in transport.execute(
                'SELECT id, created_at FROM peer ORDER BY created_at DESC LIMIT ?', (DEVICE_LIMIT,),
            ) if PEER_ID.fullmatch(row['id'] or '')
        }
        count = api.execute("SELECT count(DISTINCT id) FROM peers WHERE id != ''").fetchone()[0]
        managed = {}
        for row in api.execute('''
            SELECT id, hostname, alias, os, version, cpu, memory, last_online_time
            FROM peers WHERE id != '' ORDER BY last_online_time DESC, row_id DESC LIMIT ?
        ''', (DEVICE_LIMIT,)):
            if PEER_ID.fullmatch(row['id']):
                managed.setdefault(row['id'], dict(row))
        address_book_count = api.execute('SELECT count(*) FROM address_books').fetchone()[0]
        address_book = {}
        for row in api.execute('''
            SELECT id, alias, hostname, platform FROM address_books
            WHERE id != '' ORDER BY updated_at DESC, row_id DESC LIMIT ?
        ''', (DEVICE_LIMIT,)):
            if PEER_ID.fullmatch(row['id']):
                address_book.setdefault(row['id'], dict(row))
        sessions = [dict(row) for row in api.execute('''
            SELECT id, peer_id, from_peer, from_name, action, type, close_time, created_at
            FROM audit_conns ORDER BY id DESC LIMIT ?
        ''', (AUDIT_LIMIT,))]
        transfers = [dict(row) for row in api.execute('''
            SELECT id, peer_id, from_peer, from_name, num, created_at
            FROM audit_files ORDER BY id DESC LIMIT ?
        ''', (AUDIT_LIMIT,))]

    states = online_peers(list(registered)) if running else None
    devices = []
    for identifier in dict.fromkeys([*registered, *managed, *address_book]):
        data = managed.get(identifier, {})
        book = address_book.get(identifier, {})
        last = data.get('last_online_time') or None
        current = states.get(identifier) if states is not None else None
        if current is None and running and isinstance(last, (int, float)):
            current = now - last <= 120
        devices.append({
            'id': identifier,
            'name': data.get('alias') or book.get('alias') or data.get('hostname') or book.get('hostname') or None,
            'os': data.get('os') or book.get('platform') or None,
            'version': data.get('version') or None,
            'cpu': data.get('cpu') or None,
            'memory': data.get('memory') or None,
            'registered_at': registered.get(identifier),
            'last_seen': last,
            'online': current,
            'managed': identifier in managed,
            'address_book': identifier in address_book,
        })
    devices.sort(key=lambda row: (row['online'] is not True, -(row['last_seen'] or 0) if isinstance(row['last_seen'], (int, float)) else 0, row['id']))
    available = any(row['online'] is not None for row in devices) or (states is not None and not devices)
    return {
        'registered': transport_total, 'managed': count, 'paired': address_book_count,
        'online': sum(row['online'] is True for row in devices) if available else None,
        'devices': devices[:DEVICE_LIMIT],
        'devices_truncated': len(devices) > DEVICE_LIMIT or max(transport_total, count, address_book_count) > DEVICE_LIMIT,
        'sessions': sessions, 'transfers': transfers,
        'relay_events': read_relay_events() if running else [],
    }


def process_metrics(pid):
    proc = Path('/proc') / str(pid)
    counters = {'rx_total': 0, 'tx_total': 0, 'rx_packets': 0, 'tx_packets': 0,
                'rx_errors': 0, 'tx_errors': 0, 'rx_dropped': 0, 'tx_dropped': 0}
    for line in (proc / 'net/dev').read_text().splitlines()[2:]:
        name, raw = line.split(':', 1)
        if name.strip() != 'lo':
            values = raw.split()
            if len(values) >= 12:
                counters['rx_total'] += int(values[0])
                counters['rx_packets'] += int(values[1])
                counters['rx_errors'] += int(values[2])
                counters['rx_dropped'] += int(values[3])
                counters['tx_total'] += int(values[8])
                counters['tx_packets'] += int(values[9])
                counters['tx_errors'] += int(values[10])
                counters['tx_dropped'] += int(values[11])

    connections = {kind: 0 for kind in PORT_GROUPS.values()}
    observed = {}
    for proto in ('TCP', 'UDP'):
        for suffix in ('', '6'):
            path = proc / 'net' / (proto.lower() + suffix)
            if not path.exists():
                continue
            for line in path.read_text().splitlines()[1:]:
                fields = line.split()
                if len(fields) < 4:
                    continue
                port = int(fields[1].rsplit(':', 1)[1], 16)
                state_hex = fields[3]
                if proto == 'TCP' and state_hex == '01' and port in PORT_GROUPS:
                    connections[PORT_GROUPS[port]] += 1
                entry = observed.setdefault((proto, port), {'listening': False, 'established': 0})
                if state_hex == ('0A' if proto == 'TCP' else '07'):
                    entry['listening'] = True
                elif proto == 'TCP' and state_hex == '01':
                    entry['established'] += 1

    ports = [
        {
            'protocol': proto, 'port': port, 'label': label,
            **observed.get((proto, port), {'listening': False, 'established': 0}),
        }
        for proto, port, label in EXPECTED_PORTS
    ]
    group = next(line[3:] for line in (proc / 'cgroup').read_text().splitlines() if line.startswith('0::'))
    cgroup = Path('/sys/fs/cgroup') / group.lstrip('/')
    cpu = dict(line.split() for line in (cgroup / 'cpu.stat').read_text().splitlines())
    return {
        'rx_total': counters['rx_total'], 'tx_total': counters['tx_total'],
        'packets': {
            'rx': counters['rx_packets'], 'tx': counters['tx_packets'],
            'rx_errors': counters['rx_errors'], 'tx_errors': counters['tx_errors'],
            'rx_dropped': counters['rx_dropped'], 'tx_dropped': counters['tx_dropped'],
        },
        'cpu_us': int(cpu['usage_usec']),
        'memory': int((cgroup / 'memory.current').read_text()),
        'connections': connections,
        'ports': ports,
    }


def storage_status():
    try:
        with db() as connection:
            rows = connection.execute('SELECT COUNT(*) FROM rustdesk_minutes').fetchone()[0]
        db_path = DATA / 'panel.sqlite3'
        db_bytes = db_path.stat().st_size if db_path.exists() else 0
        return {'history_rows': rows, 'retention_days': 7, 'db_bytes': db_bytes}
    except (sqlite3.Error, OSError):
        return None


class RustDeskTelemetry:
    def __init__(self):
        self.last = None
        self.saved_minute = None

    def collect(self, _config=None):
        now = time.time()
        state, image, restarts = inspect_container()
        pid = state['Pid']
        running = bool(state['Running'] and pid)
        snapshot = {
            'running': running, 'health': state.get('Health', {}).get('Status', state['Status']),
            'image': image, 'restart_count': restarts, 'online_since': None,
            'metrics': None, 'data': None, 'storage': None, 'endpoints': ENDPOINTS, 'warnings': [],
        }
        started = state.get('StartedAt', '')
        if running:
            try:
                snapshot['online_since'] = datetime.fromisoformat(started.replace('Z', '+00:00')).timestamp()
                current = process_metrics(pid)
                previous = self.last
                self.last = (pid, started, time.monotonic(), current)
                rates = {'rx': None, 'tx': None, 'cpu': None}
                if previous and previous[:2] == self.last[:2]:
                    elapsed = self.last[2] - previous[2]
                    for name, key, factor in (('rx', 'rx_total', 1), ('tx', 'tx_total', 1), ('cpu', 'cpu_us', 0.0001)):
                        if current[key] >= previous[3][key] and elapsed > 0:
                            rates[name] = round((current[key] - previous[3][key]) * factor / elapsed, 2)
                snapshot['metrics'] = {**{k: v for k, v in current.items() if k != 'cpu_us'}, **rates}
                minute = int(now // 60) * 60
                if rates['rx'] is not None and rates['tx'] is not None and minute != self.saved_minute:
                    with db() as connection:
                        connection.execute('INSERT OR REPLACE INTO rustdesk_minutes VALUES (?, ?, ?)',
                                           (minute, rates['rx'], rates['tx']))
                        connection.execute('DELETE FROM rustdesk_minutes WHERE ts < ?', (minute - HISTORY_SECONDS,))
                    self.saved_minute = minute
            except (OSError, ValueError, KeyError, StopIteration):
                self.last = None
                snapshot['warnings'].append('暂时无法读取容器流量或资源占用')
        else:
            self.last = None
        try:
            snapshot['data'] = read_extension_data(running, now)
        except (sqlite3.Error, OSError, ValueError):
            snapshot['warnings'].append('暂时无法读取 RustDesk 设备和审计数据库')
        snapshot['storage'] = storage_status()
        put_cache('rustdesk', snapshot)
