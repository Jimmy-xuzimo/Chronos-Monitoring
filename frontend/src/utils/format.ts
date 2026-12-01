import type { CalendarData, Course } from '../types';

export function dateKey(now = new Date(), timeZone = 'Asia/Shanghai') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  return ['year', 'month', 'day']
    .map((key) => parts.find((part) => part.type === key)?.value)
    .join('-');
}

export function formatTime(value: string | number, timeZone = 'Asia/Shanghai') {
  const d = new Date(typeof value === 'number' ? value * 1000 : value);
  if (!Number.isFinite(d.getTime())) return '—';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(d);
}

export function formatShortDate(value: string | number | null | undefined, timeZone = 'Asia/Shanghai') {
  if (value == null || value === '') return '—';
  const raw = typeof value === 'string' ? value.replace(' ', 'T') : value;
  const parsed =
    typeof raw === 'number'
      ? new Date(raw * 1000)
      : new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : `${raw}Z`);
  if (!Number.isFinite(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone,
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(parsed);
}

export function dayLabel(value: string, timeZone = 'Asia/Shanghai') {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return value;
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone,
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).format(d);
}

export function formatBytes(value: number | null | undefined, rate = false) {
  if (value == null || !Number.isFinite(value)) return '—';
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
  const abs = Math.max(0, value);
  const level = abs < 1 ? 0 : Math.min(Math.floor(Math.log(abs) / Math.log(1024)), units.length - 1);
  const scaled = abs / 1024 ** level;
  return `${scaled.toFixed(level > 0 && scaled < 100 ? 1 : 0)} ${units[level]}${rate ? '/s' : ''}`;
}

export function formatUptime(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days} 天 ${hours} 小时`;
  if (hours > 0) return `${hours} 小时 ${mins} 分钟`;
  return `${Math.max(1, mins)} 分钟`;
}

export function formatNumber(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return '—';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(Math.round(value));
}

export function ago(ts: number | null | undefined) {
  if (!ts) return '尚未同步';
  const mins = Math.max(0, Math.floor((Date.now() / 1000 - ts) / 60));
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins} 分钟前`;
  if (mins < 1440) return `${Math.floor(mins / 60)} 小时前`;
  return `${Math.floor(mins / 1440)} 天前`;
}

export function currentWeekNumber(semesterStart: string | undefined, semesterWeeks = 20, now = new Date()) {
  if (!semesterStart) return null;
  const start = Date.parse(`${semesterStart}T00:00:00+08:00`);
  if (!Number.isFinite(start)) return null;
  const diffDays = Math.floor((+now - start) / 86400000);
  if (diffDays < 0) return { state: 'before' as const, daysUntil: Math.abs(diffDays) };
  const week = Math.floor(diffDays / 7) + 1;
  if (week > semesterWeeks) return { state: 'after' as const, week };
  return { state: 'active' as const, week, total: semesterWeeks };
}

export function selectSchedule(calendar: CalendarData, now = new Date()) {
  const day = dateKey(now, calendar.timezone);
  const sorted = [...calendar.events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const today = sorted.filter(
    (event) =>
      event.date === day ||
      (event.date < day &&
        (event.all_day
          ? dateKey(new Date(event.end), calendar.timezone) > day
          : Date.parse(event.end) > Date.parse(`${day}T00:00:00+08:00`))),
  );
  const timed = sorted.filter((event) => !event.untimed && !event.all_day);
  const current = timed.find((event) => Date.parse(event.start) <= +now && Date.parse(event.end) > +now);
  const next = timed.find((event) => Date.parse(event.start) > +now);
  const progress =
    current && Date.parse(current.end) > Date.parse(current.start)
      ? Math.max(0, Math.min(100, ((+now - Date.parse(current.start)) / (Date.parse(current.end) - Date.parse(current.start))) * 100))
      : null;

  return {
    today,
    target: current || next || null,
    current: current || null,
    progress,
    failed: calendar.sources.some((s) => s.status !== 'ok'),
    updated: Math.max(0, ...calendar.sources.map((s) => s.updated || 0)),
  };
}

export function courseCountdown(course: Course, isCurrent: boolean, now: Date) {
  const mins = Math.max(1, Math.ceil((Date.parse(isCurrent ? course.end : course.start) - +now) / 60000));
  if (mins < 60) return `${isCurrent ? '距下课' : '距上课'} ${mins} 分钟`;
  if (mins < 1440) return `${isCurrent ? '距下课' : '距上课'} ${Math.floor(mins / 60)} 小时 ${mins % 60} 分钟`;
  return `${isCurrent ? '距下课' : '距上课'} ${Math.floor(mins / 1440)} 天`;
}

export function safeLink(value: unknown) {
  try {
    const u = new URL(String(value));
    return ['https:', 'http:'].includes(u.protocol) ? u.href : undefined;
  } catch {
    return undefined;
  }
}

export function kindLabel(kind: string, name: string) {
  if (kind === 'server') return '云服务器';
  if (kind === 'nas') return 'NAS 存储';
  if (kind === 'windows') return '本地电脑';
  return name;
}

export function exportCsv(filename: string, header: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCell = (value: string | number | null | undefined) => {
    const raw = String(value ?? '');
    const safe = /^[\s]*[=+@\-]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const content = [header, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${filename}.csv`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
