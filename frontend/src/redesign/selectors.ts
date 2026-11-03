import type { CalendarData, Course } from '../types';
export function dateKey(now = new Date(), timeZone = 'Asia/Shanghai') {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  return ['year','month','day'].map(k => parts.find(p => p.type === k)?.value).join('-');
}
export function time(value: string | number, timeZone = 'Asia/Shanghai') {
  return new Intl.DateTimeFormat('zh-CN', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(typeof value === 'number' ? value * 1000 : value));
}
export function dayLabel(value: string) { return new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric', weekday: 'short' }).format(new Date(value)); }
export function schedule(calendar: CalendarData, now = new Date()) {
  const day = dateKey(now, calendar.timezone);
  const sorted = [...calendar.events].sort((a,b) => Date.parse(a.start) - Date.parse(b.start));
  const today = sorted.filter(e => e.date === day || (e.date < day && (e.all_day ? dateKey(new Date(e.end),calendar.timezone) > day : Date.parse(e.end) > Date.parse(day+'T00:00:00+08:00'))));
  const timed = sorted.filter(e => !e.untimed && !e.all_day);
  const current = timed.find(e => Date.parse(e.start) <= +now && Date.parse(e.end) > +now);
  const next = timed.find(e => Date.parse(e.start) > +now);
  return { today, target: current || next, current, failed: calendar.sources.some(s => s.status !== 'ok'), updated: Math.max(0,...calendar.sources.map(s => s.updated || 0)) };
}
export function countdown(course: Course, current: boolean, now: Date) {
  const mins = Math.max(1,Math.ceil((Date.parse(current ? course.end : course.start) - +now) / 60000));
  return `${current ? '距下课' : '距上课'} ${mins < 60 ? mins+' 分钟' : mins < 1440 ? Math.floor(mins/60)+' 小时 '+mins%60+' 分钟' : Math.floor(mins/1440)+' 天'}`;
}
export function safeLink(value: unknown) { try { const u = new URL(String(value)); return ['https:','http:'].includes(u.protocol) ? u.href : undefined; } catch { return undefined; } }
export function ago(ts: number | null | undefined) { if (!ts) return '尚未同步'; const m = Math.max(0, Math.floor((Date.now()/1000-ts)/60)); return m < 1 ? '刚刚更新' : m < 60 ? m+' 分钟前' : m < 1440 ? Math.floor(m/60)+' 小时前' : Math.floor(m/1440)+' 天前'; }
export const kindLabel = (kind: string, name: string) => kind === 'server' ? '云服务器' : kind === 'nas' ? 'NAS' : kind === 'windows' ? '本地电脑' : name;
