import { useState } from 'react';
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Copy,
  Cpu,
  Database,
  ExternalLink,
  FileDown,
  HardDrive,
  Laptop,
  Link2,
  Monitor,
  Network,
  RefreshCw,
  Search,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { useRustDesk } from '../hooks/useRustDesk';
import type { RustDeskAudit, RustDeskRange, RustDeskResponse, RustDeskSnapshot } from '../types';
import { CardHeader, DualAreaChart, EmptyState, StatusPill } from '../components/UI';
import { exportCsv, formatBytes, formatNumber, formatShortDate, formatUptime } from '../utils/format';

const RANGES: [RustDeskRange, string][] = [
  ['1h', '1 小时'],
  ['6h', '6 小时'],
  ['24h', '24 小时'],
  ['7d', '7 天'],
];

const CHANNEL_LABELS: [string, string][] = [
  ['signal', '原生信令'],
  ['relay', '原生中继'],
  ['web_signal', 'Web 信令'],
  ['web_relay', 'Web 中继'],
];

function statusMeta(status: string, snapshot: RustDeskSnapshot | null | undefined) {
  if (status === 'error') return { tone: 'danger' as const, label: '监测异常' };
  if (!snapshot) return { tone: 'neutral' as const, label: '未采样' };
  if (status === 'stale') return { tone: 'warn' as const, label: '数据已过期' };
  if (!snapshot.running || snapshot.health === 'unhealthy') return { tone: 'danger' as const, label: '服务离线' };
  if (snapshot.health === 'healthy') return { tone: 'good' as const, label: '服务正常' };
  return { tone: 'warn' as const, label: '启动中' };
}

function sessionLabel(record: RustDeskAudit) {
  if (record.action === 'close') return '连接结束';
  if (record.close_time) return '已结束';
  if (record.action === 'new') return '连接建立';
  return '连接事件';
}

function relayEventLabel(kind: string) {
  if (kind === 'paired') return '中继配对';
  if (kind === 'closed') return '中继断开';
  if (kind === 'rejected') return '公钥拒绝';
  return kind;
}

export function RustDeskSummaryCard({
  response,
  onOpen,
}: {
  response: RustDeskResponse | null;
  onOpen: () => void;
}) {
  const snapshot = response?.snapshot.data;
  const meta = statusMeta(response?.snapshot.status ?? 'pending', snapshot);
  const activeConns = snapshot?.metrics?.connections
    ? Object.values(snapshot.metrics.connections).reduce((sum, n) => sum + (n || 0), 0)
    : null;
  const webUrl = snapshot?.endpoints?.webclient_url;

  return (
    <section className="cs-card cs-span-5" aria-label="RustDesk 远控摘要">
      <CardHeader
        icon={<Monitor size={18} />}
        title="RustDesk 远控"
        subtitle="RustDesk 自建中继与设备"
        extra={<StatusPill tone={meta.tone}>{meta.label}</StatusPill>}
      />

      <div className="cs-rd-mini-grid">
        <div className="cs-mini-stat">
          <small>在线 / 已注册</small>
          <strong>
            {snapshot?.data?.online ?? '—'}
            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)' }}>
              {' '}
              / {snapshot?.data?.registered ?? '—'}
            </span>
          </strong>
        </div>
        <div className="cs-mini-stat">
          <small>实时接收</small>
          <strong>{formatBytes(snapshot?.metrics?.rx, true)}</strong>
        </div>
        <div className="cs-mini-stat">
          <small>实时发送</small>
          <strong>{formatBytes(snapshot?.metrics?.tx, true)}</strong>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {activeConns !== null ? `活跃通道 TCP ${activeConns}` : '等待容器采样'}
          {snapshot?.metrics?.memory ? ` · 内存 ${formatBytes(snapshot.metrics.memory)}` : ''}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          {webUrl && (<a className="cs-btn cs-btn-sm" href={webUrl} target="_blank" rel="noreferrer">
            网页远控
            <ExternalLink size={13} />
          </a>)}
          <button type="button" className="cs-btn cs-btn-sm cs-btn-primary" onClick={onOpen}>
            远控监测
          </button>
        </div>
      </div>
    </section>
  );
}

type RecordsTab = 'devices' | 'sessions' | 'relay_events' | 'transfers';

export default function RustDeskPage({ refreshSignal }: { refreshSignal: number }) {
  const [range, setRange] = useState<RustDeskRange>('6h');
  const [manual, setManual] = useState(0);
  const [tab, setTab] = useState<RecordsTab>('devices');
  const [search, setSearch] = useState('');
  const [deviceFilter, setDeviceFilter] = useState<'all' | 'online' | 'paired'>('all');
  const [limit, setLimit] = useState(12);
  const [copied, setCopied] = useState('');

  const { response, error, loading } = useRustDesk(range, refreshSignal + manual, true);
  const snapshot = response?.snapshot.data;
  const metrics = snapshot?.metrics;
  const data = snapshot?.data;
  const meta = statusMeta(response?.snapshot.status ?? 'pending', snapshot);
  const warnings = [error, response?.snapshot.error, ...(snapshot?.warnings ?? [])].filter(Boolean);

  const endpoints = snapshot?.endpoints || {
    id_server: '',
    relay_server: '',
    api_server: '',
    admin_url: '',
    webclient_url: '',
  };

  const uptimeSec = snapshot?.online_since ? Math.max(0, Date.now() / 1000 - snapshot.online_since) : null;
  const keyword = search.trim().toLowerCase();
  const matches = (...values: (string | null | undefined)[]) =>
    !keyword || values.some((v) => v?.toLowerCase().includes(keyword));

  const devices = (data?.devices ?? []).filter(
    (d) =>
      matches(d.id, d.name, d.os, d.version) &&
      (deviceFilter === 'all' || (deviceFilter === 'online' ? d.online === true : d.address_book)),
  );
  const sessions = (data?.sessions ?? []).filter((r) => matches(r.from_name, r.from_peer, r.peer_id, r.action));
  const relayEvents = (data?.relay_events ?? []).filter((r) => matches(r.kind, r.peer, r.partner));
  const transfers = (data?.transfers ?? []).filter((r) => matches(r.from_name, r.from_peer, r.peer_id));

  const currentCount =
    tab === 'devices'
      ? devices.length
      : tab === 'sessions'
        ? sessions.length
        : tab === 'relay_events'
          ? relayEvents.length
          : transfers.length;

  function copyValue(key: string, value: string) {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(key);
      setTimeout(() => setCopied((old) => (old === key ? '' : old)), 1600);
    });
  }

  function handleExport() {
    if (tab === 'devices') {
      exportCsv(
        'RustDesk-设备列表',
        ['设备 ID', '名称', '系统', '客户端版本', '硬件', '在线状态', '地址簿'],
        devices.map((d) => [
          d.id,
          d.name,
          d.os,
          d.version,
          [d.cpu, d.memory].filter(Boolean).join(' / '),
          d.online === true ? '在线' : d.online === false ? '离线' : '未知',
          d.address_book ? '是' : '否',
        ]),
      );
    } else if (tab === 'sessions') {
      exportCsv(
        'RustDesk-连接审计',
        ['时间', '来源名称', '来源 ID', '目标 ID', '动作'],
        sessions.map((r) => [formatShortDate(r.created_at), r.from_name, r.from_peer, r.peer_id, sessionLabel(r)]),
      );
    } else if (tab === 'relay_events') {
      exportCsv(
        'RustDesk-中继日志事件',
        ['时间', '事件类型', '发起方(脱敏)', '对端(脱敏)'],
        relayEvents.map((r) => [formatShortDate(r.at), relayEventLabel(r.kind), r.peer, r.partner]),
      );
    } else {
      exportCsv(
        'RustDesk-文件传输审计',
        ['时间', '来源名称', '来源 ID', '目标 ID', '文件数'],
        transfers.map((r) => [formatShortDate(r.created_at), r.from_name, r.from_peer, r.peer_id, r.num]),
      );
    }
  }

  const chartPoints = (response?.points ?? []).map((p) => ({ ts: p.ts, a: p.rx, b: p.tx }));

  return (
    <div>
      <div className="cs-page-head">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1>RustDesk 远控监测</h1>
            <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
          </div>
          <p>
            RustDesk 容器流量、端口监听、在线设备与连接/文件审计
            {response?.snapshot.updated ? ` · 上次采样 ${formatShortDate(response.snapshot.updated)}` : ''}
            {uptimeSec != null ? ` · 已运行 ${formatUptime(uptimeSec)}` : ''}
            {typeof snapshot?.restart_count === 'number' ? ` · 重启 ${snapshot.restart_count} 次` : ''}
          </p>
        </div>

        <div className="cs-page-actions">
          <button type="button" className="cs-btn" onClick={() => setManual((v) => v + 1)}>
            <RefreshCw size={15} className={loading ? 'cs-spin' : ''} />
            刷新采样
          </button>
          {endpoints.admin_url && (<a className="cs-btn" href={endpoints.admin_url} target="_blank" rel="noreferrer">
            RustDesk 后台
            <ExternalLink size={14} />
          </a>)}
          {endpoints.webclient_url && (<a className="cs-btn cs-btn-primary" href={endpoints.webclient_url} target="_blank" rel="noreferrer">
            <Monitor size={15} />
            网页远控
          </a>)}
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="cs-banner" role="status" style={{ marginBottom: 'var(--gap)' }}>
          <TriangleAlert size={16} />
          <span>{warnings.join(' · ')}</span>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="cs-kpi-grid">
        <section className="cs-card cs-kpi-card">
          <div className="cs-kpi-top">
            <span>实时接收 (RX)</span>
            <ArrowDownToLine size={16} style={{ color: 'var(--chart-rx)' }} />
          </div>
          <strong className="cs-kpi-val">{formatBytes(metrics?.rx, true)}</strong>
          <span className="cs-kpi-sub">
            累计 {formatBytes(metrics?.rx_total)}
            {metrics?.packets ? ` · ${formatNumber(metrics.packets.rx)} 包` : ''}
          </span>
        </section>

        <section className="cs-card cs-kpi-card">
          <div className="cs-kpi-top">
            <span>实时发送 (TX)</span>
            <ArrowUpFromLine size={16} style={{ color: 'var(--chart-tx)' }} />
          </div>
          <strong className="cs-kpi-val">{formatBytes(metrics?.tx, true)}</strong>
          <span className="cs-kpi-sub">
            累计 {formatBytes(metrics?.tx_total)}
            {metrics?.packets
              ? ` · 丢包/错包 ${(metrics.packets.rx_dropped || 0) + (metrics.packets.tx_dropped || 0) + (metrics.packets.rx_errors || 0) + (metrics.packets.tx_errors || 0)}`
              : ''}
          </span>
        </section>

        <section className="cs-card cs-kpi-card">
          <div className="cs-kpi-top">
            <span>在线设备</span>
            <Laptop size={16} style={{ color: 'var(--good)' }} />
          </div>
          <strong className="cs-kpi-val">{data?.online ?? '—'}</strong>
          <span className="cs-kpi-sub">中继已注册 {data?.registered ?? '—'} 台（含 21115 实时探针）</span>
        </section>

        <section className="cs-card cs-kpi-card">
          <div className="cs-kpi-top">
            <span>地址簿与托管</span>
            <Link2 size={16} style={{ color: 'var(--accent)' }} />
          </div>
          <strong className="cs-kpi-val">{data?.paired ?? '—'}</strong>
          <span className="cs-kpi-sub">API 托管设备 {data?.managed ?? '—'} 台</span>
        </section>
      </div>

      {/* Traffic Chart + Runtime & Ports */}
      <div className="cs-rd-split">
        <section className="cs-card">
          <CardHeader
            icon={<Activity size={17} />}
            title="中继流量趋势"
            subtitle="RustDesk 容器网卡速率 · P2P 直连流量不经过云服务器"
            extra={
              <label>
                <span className="sr-only">历史范围</span>
                <select
                  className="cs-select"
                  aria-label="历史范围"
                  value={range}
                  onChange={(e) => setRange(e.target.value as RustDeskRange)}
                >
                  {RANGES.map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            }
          />
          <DualAreaChart
            points={chartPoints}
            start={response?.start ?? Math.floor(Date.now() / 1000) - 21600}
            end={response?.end ?? Math.floor(Date.now() / 1000)}
            seriesA={{ label: '接收 RX', color: 'var(--chart-rx)' }}
            seriesB={{ label: '发送 TX', color: 'var(--chart-tx)' }}
            formatY={(v) => formatBytes(v, true)}
            footerRight="分钟级历史自动保留 7 天"
            ariaLabel="RustDesk 容器入站和出站流量历史曲线"
          />

          <div className="cs-rd-mini-grid" style={{ marginTop: 16, marginBottom: 0 }}>
            <div className="cs-mini-stat">
              <small>区间峰值接收</small>
              <strong>
                {chartPoints.length ? formatBytes(Math.max(...chartPoints.map((p) => p.a)), true) : '—'}
              </strong>
            </div>
            <div className="cs-mini-stat">
              <small>区间峰值发送</small>
              <strong>
                {chartPoints.length ? formatBytes(Math.max(...chartPoints.map((p) => p.b)), true) : '—'}
              </strong>
            </div>
            <div className="cs-mini-stat">
              <small>区间均值 (RX / TX)</small>
              <strong style={{ fontSize: 13.5 }}>
                {chartPoints.length
                  ? `${formatBytes(chartPoints.reduce((s, p) => s + p.a, 0) / chartPoints.length, true)} / ${formatBytes(chartPoints.reduce((s, p) => s + p.b, 0) / chartPoints.length, true)}`
                  : '—'}
              </strong>
            </div>
          </div>
        </section>

        <section className="cs-card">
          <CardHeader
            icon={<ShieldCheck size={17} />}
            title="容器与通道状态"
            subtitle={snapshot?.image ? snapshot.image.split('@')[0] : 'RustDesk'}
          />
          <dl className="cs-kv-grid">
            <div className="cs-kv-box">
              <dt>
                <Cpu size={13} />
                容器 CPU
              </dt>
              <dd>{metrics?.cpu == null ? '—' : `${metrics.cpu.toFixed(1)}%`}</dd>
            </div>
            <div className="cs-kv-box">
              <dt>
                <HardDrive size={13} />
                容器内存
              </dt>
              <dd>{formatBytes(metrics?.memory)}</dd>
            </div>
            {CHANNEL_LABELS.map(([key, label]) => (
              <div className="cs-kv-box" key={key}>
                <dt>
                  <Network size={13} />
                  {label}
                </dt>
                <dd>{metrics?.connections?.[key] ?? '—'} TCP</dd>
              </div>
            ))}
          </dl>

          {metrics?.ports && metrics.ports.length > 0 && (
            <div className="cs-port-list" aria-label="监听端口状态">
              {metrics.ports.map((p) => (
                <div className="cs-port-row" key={`${p.protocol}-${p.port}`}>
                  <span>
                    <strong className="mono">
                      {p.protocol} {p.port}
                    </strong>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>· {p.label}</span>
                  </span>
                  <StatusPill tone={p.listening ? 'good' : 'danger'}>
                    {p.listening ? (p.established > 0 ? `监听中 (${p.established})` : '监听中') : '未监听'}
                  </StatusPill>
                </div>
              ))}
            </div>
          )}

          <div className="cs-endpoint-box">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
              <span>客户端自建接入地址</span>
              {snapshot?.storage && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Database size={12} />
                  {snapshot.storage.retention_days} 天自动清理 · {formatBytes(snapshot.storage.db_bytes)}
                </span>
              )}
            </div>
            {[
              ['ID', endpoints.id_server],
              ['中继', endpoints.relay_server],
              ['API', endpoints.api_server],
            ].map(([label, val]) => (
              <div className="cs-endpoint-row" key={label}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{label}</span>
                <code>{val}</code>
                <button
                  type="button"
                  className="cs-btn cs-btn-sm cs-btn-ghost"
                  aria-label={`复制 ${label} 地址`}
                  onClick={() => copyValue(label, val)}
                >
                  {copied === label ? <Check size={13} style={{ color: 'var(--good)' }} /> : <Copy size={13} />}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Devices & Audits Table */}
      <section className="cs-card">
        <CardHeader
          icon={<Laptop size={17} />}
          title="设备与连接审计"
          subtitle="融合中继注册库、21115 在线探针、RustDesk 地址簿与审计记录（对端 IP 已脱敏）"
          extra={
            <button type="button" className="cs-btn cs-btn-sm" disabled={!currentCount} onClick={handleExport}>
              <FileDown size={14} />
              导出 CSV
            </button>
          }
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div className="cs-tabs" role="group" aria-label="RustDesk 记录类型">
            {(
              [
                ['devices', '设备', devices.length],
                ['sessions', '连接审计', sessions.length],
                ['relay_events', '中继日志', relayEvents.length],
                ['transfers', '文件审计', transfers.length],
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                className={tab === key ? 'active' : ''}
                onClick={() => {
                  setTab(key);
                  setSearch('');
                  setLimit(12);
                }}
              >
                {label}
                <small>{count}</small>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <label className="cs-search">
              <Search size={15} />
              <span className="sr-only">搜索设备或记录</span>
              <input
                value={search}
                placeholder="搜索设备 ID / 名称"
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLimit(12);
                }}
              />
            </label>
            {tab === 'devices' && (
              <select
                className="cs-select"
                aria-label="筛选设备"
                value={deviceFilter}
                onChange={(e) => {
                  setDeviceFilter(e.target.value as 'all' | 'online' | 'paired');
                  setLimit(12);
                }}
              >
                <option value="all">全部设备</option>
                <option value="online">仅看在线</option>
                <option value="paired">仅看地址簿</option>
              </select>
            )}
          </div>
        </div>

        {currentCount > 0 ? (
          <div className="cs-table-wrap">
            <table className="cs-table">
              <thead>
                {tab === 'devices' ? (
                  <tr>
                    <th>设备名称 / ID</th>
                    <th>系统与版本</th>
                    <th>硬件配置</th>
                    <th>在线状态</th>
                    <th>数据来源</th>
                  </tr>
                ) : tab === 'relay_events' ? (
                  <tr>
                    <th>时间</th>
                    <th>事件</th>
                    <th>发起方（脱敏）</th>
                    <th>对端（脱敏）</th>
                  </tr>
                ) : (
                  <tr>
                    <th>时间</th>
                    <th>控制端</th>
                    <th>被控设备 ID</th>
                    <th>{tab === 'sessions' ? '动作' : '文件数量'}</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {tab === 'devices' &&
                  devices.slice(0, limit).map((d) => (
                    <tr key={d.id}>
                      <td>
                        <strong>{d.name || d.id}</strong>
                        {d.name && <small className="mono">{d.id}</small>}
                      </td>
                      <td>
                        {d.os || '—'}
                        {d.version && <small>v{d.version}</small>}
                      </td>
                      <td>
                        {d.cpu || '—'}
                        {d.memory && <small>{d.memory}</small>}
                      </td>
                      <td>
                        <StatusPill tone={d.online === true ? 'good' : d.online === false ? 'neutral' : 'warn'}>
                          {d.online === true ? '在线' : d.online === false ? '离线' : '未知'}
                        </StatusPill>
                        {d.last_seen && <small>{formatShortDate(d.last_seen)}</small>}
                      </td>
                      <td>
                        {[d.registered_at ? '中继注册' : '', d.managed ? 'API 托管' : '', d.address_book ? '地址簿' : '']
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                    </tr>
                  ))}

                {tab === 'sessions' &&
                  sessions.slice(0, limit).map((r) => (
                    <tr key={r.id}>
                      <td className="tabular">{formatShortDate(r.created_at)}</td>
                      <td>
                        <strong>{r.from_name || r.from_peer || '—'}</strong>
                        {r.from_name && r.from_peer && <small className="mono">{r.from_peer}</small>}
                      </td>
                      <td className="mono">{r.peer_id || '—'}</td>
                      <td>
                        <StatusPill tone={r.action === 'new' ? 'accent' : 'neutral'}>{sessionLabel(r)}</StatusPill>
                      </td>
                    </tr>
                  ))}

                {tab === 'relay_events' &&
                  relayEvents.slice(0, limit).map((r, i) => (
                    <tr key={`${r.at}-${i}`}>
                      <td className="tabular">{formatShortDate(r.at)}</td>
                      <td>
                        <StatusPill tone={r.kind === 'paired' ? 'good' : r.kind === 'rejected' ? 'danger' : 'neutral'}>
                          {relayEventLabel(r.kind)}
                        </StatusPill>
                      </td>
                      <td className="mono">{r.peer || '—'}</td>
                      <td className="mono">{r.partner || '—'}</td>
                    </tr>
                  ))}

                {tab === 'transfers' &&
                  transfers.slice(0, limit).map((r) => (
                    <tr key={r.id}>
                      <td className="tabular">{formatShortDate(r.created_at)}</td>
                      <td>
                        <strong>{r.from_name || r.from_peer || '—'}</strong>
                        {r.from_name && r.from_peer && <small className="mono">{r.from_peer}</small>}
                      </td>
                      <td className="mono">{r.peer_id || '—'}</td>
                      <td className="tabular">{r.num ?? '—'} 个文件</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>
            {!data
              ? '等待 RustDesk 设备与审计采样…'
              : keyword || (tab === 'devices' && deviceFilter !== 'all')
                ? '没有匹配的记录。'
                : tab === 'devices'
                  ? '设备注册或同步地址簿后会显示在这里。'
                  : tab === 'relay_events'
                    ? '最近 24 小时暂无中继配对或异常拒绝日志（P2P 直连不走中继）。'
                    : '客户端登录 RustDesk 并产生远程操作后会显示在这里。'}
          </EmptyState>
        )}

        {(currentCount > 0 || (tab === 'devices' && data?.devices_truncated)) && (
          <div className="cs-pagination">
            <span>
              共 {currentCount} 条{tab === 'devices' && data?.devices_truncated ? ' · 仅展示最近采样设备' : ''}
            </span>
            {currentCount > limit && (
              <button type="button" className="cs-btn cs-btn-sm" onClick={() => setLimit((l) => l + 12)}>
                显示更多
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
