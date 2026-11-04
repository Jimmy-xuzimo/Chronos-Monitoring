"""Check staged/tracked public files for obvious credentials and runtime artifacts."""
from pathlib import Path
import re
import subprocess
import sys
import argparse

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--binary', action='append', type=Path, default=[])
args = parser.parse_args()
if args.binary:
    names = []
    for item in args.binary:
        target = item.resolve()
        if not target.is_relative_to(ROOT / 'clients/windows-agent') or target.name not in {'WorkbenchAgent.exe', 'WorkbenchAgentSetup.exe'}:
            raise SystemExit('Binary audit only accepts the public Windows agent build outputs')
        if not target.is_file():
            raise SystemExit('Missing public binary')
        names.append(str(target.relative_to(ROOT)))
else:
    names = subprocess.check_output(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], cwd=ROOT).decode().split('\0')
patterns = [
    re.compile(rb'gh[pousr]_[A-Za-z0-9]{30,}'),
    re.compile(rb'github_pat_[A-Za-z0-9_]{40,}'),
    re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
    re.compile(rb'AKIA[A-Z0-9]{16}'),
    re.compile(b'xuzimo' + rb'\.top', re.I),
    re.compile(b'106' + rb'\.15\.126\.75'),
    re.compile(b'192' + rb'\.168\.31\.'),
    re.compile(rb'C:[\\/]Users[\\/][^\\/\s]+', re.I),
]
failures = []
for name in filter(None, names):
    path = ROOT / name
    if not path.is_file():
        continue
    parts = Path(name).parts
    if not args.binary and (path.name in {'config.json', 'agent-config.json', '.env', 'status.json', 'local.properties', 'signing.properties', 'credentials.bin'}
            or any(p in {'node_modules', '.venv', '.gradle', '.kotlin', '__pycache__'} for p in parts)
            or ('data' in parts and parts[:3] != ('examples', 'news', 'data'))
            or path.suffix in {'.sqlite', '.sqlite3', '.db', '.log', '.zip', '.gz', '.jks', '.keystore', '.pfx', '.p12', '.apk', '.aab', '.exe', '.bin'}):
        failures.append(name + ': runtime artifact')
    raw = path.read_bytes()
    if any(pattern.search(raw) or pattern.search(raw.replace(b'\0', b'')) for pattern in patterns):
        failures.append(name + ': possible credential')
if failures:
    print('\n'.join(failures))
    sys.exit(1)
print(('Public binary check passed.' if args.binary else 'Public file check passed.') + ' Manual review is still required.')
