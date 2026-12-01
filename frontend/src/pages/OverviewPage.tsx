import { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  CloudSun,
  Command,
  GitBranch,
  GitPullRequest,
  Globe2,
  HardDrive,
  MapPin,
  Monitor,
  Newspaper,
  Search,
  Server,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import type { Course, LiveOverview, NodeHistoryMap, RustDeskResponse } from '../types';
import type { RouteKey } from '../layout/AppShell';
import { EntryIcon, iconForEntry } from '../components/EntryIcons';
import { CardHeader, EmptyState, MeterBar, SourceHint, Sparkline, StatusPill } from '../components/UI';
import { RustDeskSummaryCard } from './RustDeskPage';
import {
  ago,
  courseCountdown,
  currentWeekNumber,
  dateKey,
  dayLabel,
  formatTime,
  kindLabel,
  safeLink,
  selectSchedule,
} from '../utils/format';

const SHORT_NAMES: Record<string, string> = {
  tower: '宝塔',
  github: 'GitHub',
  nasLocal: '飞牛内网',
  nasRemote: '飞牛外网',
  remote: '远控',
  home: '主页',
  news: 'AI 资讯',
  calendar: '课表',
  console: '工作台',
  portfolio: '作品集',
  drive: '网盘',
  ai: 'AI 助手',
  mail: '邮箱',
};

export default function OverviewPage({
  data,
  history,
  rustdesk,
  now,
  onNavigate,
  onOpenNode,
  onOpenCourse,
  onOpenAlerts,
  onClearAlerts,
}: {
  data: LiveOverview;
  history: NodeHistoryMap;
  rustdesk: RustDeskResponse | null;
  now: Date;
  onNavigate: (route: RouteKey) => void;
  onOpenNode: (id: string) => void;
  onOpenCourse: (course: Course) => void;
  onOpenAlerts: () => void;
  onClearAlerts: () => void;
}) {
  const [entryQuery, setEntryQuery] = useState('');

  const clock = new Intl.DateTimeFormat('zh-CN', {
    timeZone: data.timezone || 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(now);
  const hour = Number(clock.slice(0, 2));
  const greeting = hour < 6 ? '深夜好' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
  const todayLabel = new Intl.DateTimeFormat('zh-CN', {
    timeZone: data.timezone || 'Asia/Shanghai',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(now);

  const weekInfo = currentWeekNumber(data.calendar.semester_start, data.calendar.semester_weeks, now);
  const sched = selectSchedule(data.calendar, now);
  const activeAlerts = data.alerts.filter((a) => !a.resolved);
  const weather = data.weather?.data;

  const visibleEntries = [...data.entries]
    .filter((e) => (e.name + ' ' + e.group).toLowerCase().includes(entryQuery.trim().toLowerCase()))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
    .slice(0, 16);

  const sites = data.services.items;
  const certDays = (s: (typeof sites)[number]) =>
    typeof s.data?.cert_expires === 'number' ? Math.floor((s.data.cert_expires - Date.now() / 1000) / 86400) : null;
  const sitesUp = sites.filter((s) => s.status === 'ok' && s.data?.status === 'up').length;
  const sitesDown = sites.filter((s) => s.status === 'ok' && s.data?.status === 'down').length;
  const sortedSites = [...sites].sort((a, b) => (certDays(a) ?? Infinity) - (certDays(b) ?? Infinity));

  const prs: any[] = [...(data.github.data?.prs || [])].sort(
    (a, b) => Number(b.state === 'open') - Number(a.state === 'open') || Number(b.ci === 'failure') - Number(a.ci === 'failure'),
  );
  const repos: any[] = data.github.data?.repos || [];
  const newsItems: any[] = data.news.data?.items || [];

  return (
    <div>
      {/* Hero Status Bar */}
      <section className="cs-card cs-hero-bar">
        <div className="cs-hero-greet">
          <div className="cs-hero-eyebrow">
            <CalendarDays size={14} style={{ color: 'var(--accent)' }} />
            <span>{todayLabel}</span>
            {weekInfo?.state === 'active' && (
              <span className="cs-count-badge">
                第 {weekInfo.week} / {weekInfo.total} 周
              </span>
            )}
            {weekInfo?.state === 'after' && <span className="cs-count-badge">学期已结束 · 可更新课表</span>}
          </div>
          <h1>{greeting}</h1>
        </div>

        <div className="cs-hero-live">
          <div className="cs-hero-clock" aria-label="当前时间">
            <strong>{clock.slice(0, 5)}</strong>
            <span>:{clock.slice(-2)}</span>
          </div>

          {weather && (
            <div className="cs-weather-pill" title={`${weather.source || '天气'} · ${weather.observed_at || ''}`}>
              <CloudSun size={24} />
              <strong>{weather.temperature ?? '—'}°</strong>
              <div>
                <span>{weather.city || data.weather?.location?.name || '当前城市'}</span>
                <small>
                  {weather.condition_period ? `${weather.condition_period} · ` : ''}
                  {weather.condition || '天气'}
                </small>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Active Alerts Banner */}
      {activeAlerts.length > 0 && (
        <div className="cs-banner" style={{ marginBottom: 'var(--gap)', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <TriangleAlert size={17} />
            <div style={{ minWidth: 0 }}>
              <strong style={{ marginRight: 8 }}>{activeAlerts.length} 条待关注提醒</strong>
              <span>{activeAlerts[0]?.title}</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button type="button" className="cs-btn cs-btn-sm" onClick={onOpenAlerts}>
              查看提醒
            </button>
            <button type="button" className="cs-btn cs-btn-sm cs-btn-ghost" onClick={onClearAlerts}>
              清除
            </button>
          </div>
        </div>
      )}

      {/* Bento Grid */}
      <div className="cs-bento">
        {/* Course Focus */}
        <section className="cs-card cs-span-7">
          <CardHeader
            icon={<CalendarDays size={18} />}
            title={sched.current ? '正在上课' : '今日与近期课表'}
            badge={sched.today.length ? `今日 ${sched.today.length} 项` : '今日无课'}
            actionLabel="完整课表"
            onAction={() => onNavigate('calendar')}
          />

          <div className="cs-course-focus">
            <div className="cs-course-highlight">
              <StatusPill tone={sched.current ? 'good' : sched.failed ? 'warn' : 'accent'}>
                {sched.target
                  ? courseCountdown(sched.target, !!sched.current, now)
                  : sched.failed
                    ? '课表同步待恢复'
                    : '按自己的节奏安排今天'}
              </StatusPill>

              <button
                type="button"
                className="cs-course-btn"
                disabled={!sched.target}
                onClick={() => sched.target && onOpenCourse(sched.target)}
              >
                <span>{sched.target?.title || (sched.failed ? '课表等待同步' : '暂时没有后续课程')}</span>
                {sched.target && <ArrowUpRight size={18} style={{ color: 'var(--accent)', marginTop: 4 }} />}
              </button>

              {sched.target && (
                <div className="cs-course-meta">
                  <span>
                    <Clock3 size={14} />
                    {sched.target.date !== dateKey(now, data.calendar.timezone) && `${dayLabel(sched.target.start)} · `}
                    {formatTime(sched.target.start, data.calendar.timezone)}—{formatTime(sched.target.end, data.calendar.timezone)}
                  </span>
                  <span>
                    <MapPin size={14} />
                    {sched.target.location || '地点待定'}
                  </span>
                  {sched.target.teacher && <span>教师 · {sched.target.teacher}</span>}
                </div>
              )}

              {sched.progress !== null && (
                <div style={{ marginTop: 4 }}>
                  <MeterBar value={sched.progress} />
                </div>
              )}

              {sched.target?.warning && (
                <div className="cs-banner" style={{ padding: '7px 10px', fontSize: 12 }}>
                  <TriangleAlert size={14} />
                  <span>{sched.target.warning}</span>
                </div>
              )}
            </div>

            <div className="cs-course-timeline">
              {sched.today.filter((c) => c.id !== sched.target?.id).length > 0 ? (
                sched.today
                  .filter((c) => c.id !== sched.target?.id)
                  .slice(0, 3)
                  .map((c) => {
                    const done = !c.untimed && Date.parse(c.end) <= +now;
                    return (
                      <button key={c.id} type="button" className="cs-timeline-item" onClick={() => onOpenCourse(c)}>
                        <time>{c.untimed ? '待定' : c.all_day ? '全天' : formatTime(c.start, data.calendar.timezone)}</time>
                        <div>
                          <strong>{c.title}</strong>
                          <small>{c.location || '地点待定'}</small>
                        </div>
                        {done ? <Check size={14} style={{ color: 'var(--good)' }} /> : <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />}
                      </button>
                    );
                  })
              ) : (
                <EmptyState>
                  {sched.failed
                    ? '同步异常，保留最近一次成功课表。'
                    : sched.today.length
                      ? '今天其余时间暂无其他课程。'
                      : '今天没有排课，下一节安排已保留在左侧。'}
                </EmptyState>
              )}
            </div>
          </div>
        </section>

        {/* RustDesk Summary */}
        <RustDeskSummaryCard response={rustdesk} onOpen={() => onNavigate('rustdesk')} />

        {/* Device Pulse */}
        <section className="cs-card cs-span-7">
          <CardHeader
            icon={<Activity size={18} />}
            title="设备脉搏"
            subtitle="10 秒实时更新 · 24h 资源趋势"
            badge={`${data.nodes.filter((n) => n.status === 'online').length}/${data.nodes.length} 在线`}
            actionLabel="深度监控"
            onAction={() => onNavigate('services')}
          />

          <div className="cs-node-stack">
            {data.nodes.length > 0 ? (
              data.nodes.map((node) => {
                const Icon = node.kind === 'server' ? Server : node.kind === 'nas' ? HardDrive : Monitor;
                const online = node.status === 'online';
                return (
                  <button key={node.id} type="button" className="cs-node-row" onClick={() => onOpenNode(node.id)}>
                    <div className="cs-node-id">
                      <span className="cs-card-icon" style={{ width: 32, height: 32 }}>
                        <Icon size={16} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <strong>{kindLabel(node.kind, node.name)}</strong>
                        <small>
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: online ? 'var(--good)' : 'var(--warn)',
                              display: 'inline-block',
                            }}
                          />
                          {online ? node.name : `离线 · ${ago(node.updated)}`}
                        </small>
                      </div>
                    </div>

                    <div className="cs-node-stats">
                      {[
                        ['CPU', node.cpu],
                        ['内存', node.mem],
                        ['磁盘', node.disk],
                      ].map(([label, val]) => (
                        <div key={label as string}>
                          <small>{label}</small>
                          <strong>{online && typeof val === 'number' ? `${Math.round(val)}%` : '—'}</strong>
                        </div>
                      ))}
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <Sparkline name={node.name} points={history[node.id]?.points || []} />
                    </div>
                  </button>
                );
              })
            ) : (
              <EmptyState>等待节点接入采集…</EmptyState>
            )}
          </div>
        </section>

        {/* Websites & SSL */}
        <section className="cs-card cs-span-5">
          <CardHeader
            icon={<ShieldCheck size={18} />}
            title="网站与 SSL 证书"
            subtitle="云服务器每 10 分钟探测"
            badge={`${sitesUp}/${sites.length} 正常`}
            actionLabel="全部站点"
            onAction={() => onOpenNode('server')}
          />

          {sitesDown > 0 && (
            <div className="cs-banner danger" style={{ marginBottom: 10, padding: '8px 12px' }}>
              <TriangleAlert size={15} />
              <span>有 {sitesDown} 个站点当前探测异常</span>
            </div>
          )}

          <div className="cs-list-stack">
            {sortedSites.length > 0 ? (
              sortedSites.slice(0, 5).map((s) => {
                const days = certDays(s);
                const up = s.status === 'ok' && s.data?.status === 'up';
                return (
                  <button key={s.id} type="button" className="cs-list-row" onClick={() => onOpenNode('server')}>
                    <Globe2 size={16} style={{ color: up ? 'var(--good)' : 'var(--warn)' }} />
                    <div>
                      <strong>{s.name}</strong>
                      <small>
                        {s.status !== 'ok'
                          ? '待更新'
                          : up
                            ? `HTTP ${s.data?.code ?? '—'} · ${s.data?.ms ?? '—'} ms`
                            : s.data?.status === 'down'
                              ? '不可用'
                              : '复核中'}
                      </small>
                    </div>
                    <StatusPill tone={days !== null && days <= 15 ? 'danger' : days !== null && days <= 30 ? 'warn' : 'neutral'}>
                      {days === null ? '无证书' : days < 0 ? '已过期' : `${days} 天`}
                    </StatusPill>
                  </button>
                );
              })
            ) : (
              <EmptyState>尚未配置监测网站</EmptyState>
            )}
          </div>
        </section>

        {/* Quick Entries */}
        <section className="cs-card cs-span-12">
          <CardHeader
            icon={<Command size={18} />}
            title="常用入口"
            badge={data.entries.length}
            actionLabel="整理全部"
            onAction={() => onNavigate('entries')}
            extra={
              <label className="cs-search" style={{ maxWidth: 210 }}>
                <Search size={14} />
                <span className="sr-only">搜索常用入口</span>
                <input
                  value={entryQuery}
                  placeholder="快速筛选入口"
                  onChange={(e) => setEntryQuery(e.target.value)}
                />
              </label>
            }
          />
          {visibleEntries.length > 0 ? (
            <div className="cs-entry-grid compact">
              {visibleEntries.map((entry) => {
                const iconId = iconForEntry(entry);
                const short = (iconId && SHORT_NAMES[iconId]) || entry.name;
                return (
                  <article className="cs-entry-tile" key={entry.id}>
                    <a href={safeLink(entry.url)} target="_blank" rel="noopener noreferrer" title={entry.name}>
                      <span className="cs-entry-icon">
                        <EntryIcon entry={entry} size={22} />
                      </span>
                      <strong>{short}</strong>
                    </a>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState>{entryQuery ? '没有匹配的入口' : '尚未配置入口，可在设置或入口页添加。'}</EmptyState>
          )}
        </section>

        {/* GitHub Feed */}
        <section className="cs-card cs-span-6">
          <CardHeader
            icon={<GitBranch size={18} />}
            title="GitHub 动态"
            badge={`${repos.length} 仓库`}
            actionLabel="查看全部"
            onAction={() => onNavigate('github')}
          />
          <div className="cs-list-stack">
            {(prs.length ? prs : repos).length > 0 ? (
              (prs.length ? prs : repos).slice(0, 4).map((item: any, idx: number) => (
                <a
                  key={item.id || item.full_name || idx}
                  className="cs-list-row"
                  href={safeLink(item.url || item.html_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GitPullRequest size={16} style={{ color: 'var(--accent)' }} />
                  <div>
                    <strong>{item.title || item.name}</strong>
                    <small>
                      {item.repo || item.full_name}
                      {item.number ? ` #${item.number}` : ''}
                    </small>
                  </div>
                  <StatusPill
                    tone={item.ci === 'failure' ? 'danger' : item.state === 'merged' ? 'good' : item.state === 'open' ? 'accent' : 'neutral'}
                  >
                    {item.ci === 'failure'
                      ? 'CI 失败'
                      : item.state === 'merged'
                        ? '已合并'
                        : item.state === 'open'
                          ? '进行中'
                          : item.state === 'closed'
                            ? '已关闭'
                            : item.language || '仓库'}
                  </StatusPill>
                </a>
              ))
            ) : (
              <EmptyState>{data.github.status === 'ok' ? '暂无项目动态' : 'GitHub 等待同步'}</EmptyState>
            )}
          </div>
          <div style={{ marginTop: 12 }}>
            <SourceHint source={data.github} />
          </div>
        </section>

        {/* AI News Feed */}
        <section className="cs-card cs-span-6">
          <CardHeader
            icon={<Newspaper size={18} />}
            title="每日 AI 资讯"
            badge={data.news.data?.date || '等待同步'}
            actionLabel="阅读归档"
            onAction={() => onNavigate('news')}
          />
          <div className="cs-list-stack">
            {newsItems.length > 0 ? (
              newsItems.slice(0, 4).map((n: any, idx: number) => (
                <a
                  key={n.url || idx}
                  className="cs-list-row"
                  href={safeLink(n.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)', width: 22 }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <strong>{n.title}</strong>
                    <small>
                      {n.category || '资讯'} · {n.source || data.news.data?.date || ''}
                    </small>
                  </div>
                  <ArrowUpRight size={15} style={{ color: 'var(--text-muted)' }} />
                </a>
              ))
            ) : (
              <EmptyState>{data.news.status === 'ok' ? '当天暂无资讯' : '资讯等待同步'}</EmptyState>
            )}
          </div>
          <div style={{ marginTop: 12 }}>
            <SourceHint source={data.news} />
          </div>
        </section>
      </div>
    </div>
  );
}
