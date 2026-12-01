import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, TriangleAlert } from 'lucide-react';
import type { CalendarData, Course } from '../types';
import { EmptyState, SourceHint } from '../components/UI';
import { dateKey, formatTime } from '../utils/format';

type CalView = 'day' | 'week' | 'month';

const parseUtc = (day: string) => new Date(`${day}T00:00:00Z`);
const toIsoDay = (date: Date) => date.toISOString().slice(0, 10);
const offsetDay = (day: string, delta: number) => {
  const d = parseUtc(day);
  d.setUTCDate(d.getUTCDate() + delta);
  return toIsoDay(d);
};
const mondayOf = (day: string) => offsetDay(day, -((parseUtc(day).getUTCDay() + 6) % 7));
const moveMonth = (day: string, delta: number) => {
  const d = parseUtc(day);
  const original = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + delta);
  const endOfMonth = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(original, endOfMonth));
  return toIsoDay(d);
};
const formatUtcLabel = (day: string) =>
  new Intl.DateTimeFormat('zh-CN', { timeZone: 'UTC', month: 'long', day: 'numeric', weekday: 'short' }).format(
    parseUtc(day),
  );
const courseTimeLabel = (c: Course, tz: string) =>
  c.untimed ? '时间待定' : c.all_day ? '全天' : `${formatTime(c.start, tz)}—${formatTime(c.end, tz)}`;

export default function CalendarPage({
  calendar,
  onOpenCourse,
}: {
  calendar: CalendarData;
  onOpenCourse: (course: Course) => void;
}) {
  const tz = calendar.timezone || 'Asia/Shanghai';
  const today = dateKey(new Date(), tz);
  const [view, setView] = useState<CalView>('week');
  const [day, setDay] = useState(today);

  const weekStart = mondayOf(day);
  const weekDays = Array.from({ length: 7 }, (_, i) => offsetDay(weekStart, i));
  const monthPrefix = day.slice(0, 7);
  const monthGridStart = mondayOf(`${monthPrefix}-01`);
  const monthDays = Array.from({ length: 42 }, (_, i) => offsetDay(monthGridStart, i));

  const sortedEvents = [...calendar.events].sort(
    (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
  );
  const eventsFor = (d: string) => sortedEvents.filter((c) => c.date === d);
  const untimedList = sortedEvents.filter((c) => c.untimed);
  const stale = calendar.sources.some((s) => s.status !== 'ok');

  function step(direction: number) {
    setDay(view === 'month' ? moveMonth(day, direction) : offsetDay(day, direction * (view === 'week' ? 7 : 1)));
  }

  function renderCourseCard(course: Course) {
    return (
      <button
        key={`${course.id}-${course.start}`}
        type="button"
        className="cs-cal-course"
        style={course.color ? { borderLeftColor: course.color } : undefined}
        onClick={() => onOpenCourse(course)}
      >
        <span>
          <Clock3 size={12} />
          {courseTimeLabel(course, tz)}
        </span>
        <strong>{course.title}</strong>
        <span>
          <MapPin size={12} />
          {course.location || '地点待定'}
        </span>
        {course.warning && <span style={{ color: 'var(--warn)' }}>{course.warning}</span>}
      </button>
    );
  }

  return (
    <div>
      <div className="cs-page-head">
        <div>
          <h1>个人课表</h1>
          <p>订阅自 ICS 日历源 · 支持日视图、周课表与月历浏览，点击课程查看教师与备注</p>
        </div>
        <div className="cs-page-actions">
          <button type="button" className="cs-btn" onClick={() => setDay(today)}>
            <CalendarDays size={15} />
            回到今天
          </button>
        </div>
      </div>

      <section className="cs-card">
        <div className="cs-cal-toolbar">
          <div className="cs-tabs" role="group" aria-label="课表视图">
            {(
              [
                ['day', '每日'],
                ['week', '周课表'],
                ['month', '月历'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={view === id ? 'active' : ''}
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="cs-icon-btn"
              aria-label={view === 'month' ? '上个月' : view === 'week' ? '上一周' : '前一天'}
              onClick={() => step(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <label>
              <span className="sr-only">选择日期</span>
              <input
                type="date"
                className="cs-input"
                value={day}
                onChange={(e) => {
                  if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) setDay(e.target.value);
                }}
              />
            </label>
            <button
              type="button"
              className="cs-icon-btn"
              aria-label={view === 'month' ? '下个月' : view === 'week' ? '下一周' : '后一天'}
              onClick={() => step(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {stale && (
          <div className="cs-banner" role="status" style={{ marginBottom: 14 }}>
            <TriangleAlert size={16} />
            <span>课表同步异常，以下保留最近一次成功读取的日程安排。</span>
          </div>
        )}

        {view === 'day' && (
          <div>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>
              {formatUtcLabel(day)}{' '}
              <span className="cs-count-badge">{eventsFor(day).length} 项</span>
            </h2>
            {eventsFor(day).length > 0 ? (
              <div className="cs-list-stack">{eventsFor(day).map(renderCourseCard)}</div>
            ) : (
              <EmptyState>{stale ? '同步异常，暂无法确认当天安排' : '这一天没有安排课程'}</EmptyState>
            )}
          </div>
        )}

        {view === 'week' && (
          <div>
            <h2 style={{ fontSize: 16, marginBottom: 14 }}>
              {weekStart.slice(5).replace('-', ' 月 ')} 日 — {weekDays[6].slice(5).replace('-', ' 月 ')} 日{' '}
              <span className="cs-count-badge">
                {sortedEvents.filter((c) => c.date >= weekStart && c.date <= weekDays[6]).length} 项
              </span>
            </h2>
            <div className="cs-cal-week">
              {weekDays.map((d) => {
                const list = eventsFor(d);
                return (
                  <div className={`cs-cal-col ${d === today ? 'today' : ''}`} key={d}>
                    <button
                      type="button"
                      className="cs-cal-col-head"
                      onClick={() => {
                        setDay(d);
                        setView('day');
                      }}
                    >
                      <span>{formatUtcLabel(d)}</span>
                      <small style={{ color: 'var(--text-muted)' }}>{list.length}</small>
                    </button>
                    {list.length > 0 ? (
                      list.map(renderCourseCard)
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', margin: 'auto 0', textAlign: 'center' }}>
                        {stale ? '待确认' : '无课'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'month' && (
          <div>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>
              {parseUtc(day).getUTCFullYear()} 年 {parseUtc(day).getUTCMonth() + 1} 月
            </h2>
            <div className="cs-cal-month-head" aria-hidden="true">
              {['一', '二', '三', '四', '五', '六', '日'].map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <div className="cs-cal-month-grid">
              {monthDays.map((d) => {
                const list = eventsFor(d);
                const outside = !d.startsWith(monthPrefix);
                return (
                  <div
                    key={d}
                    className={`cs-cal-cell ${outside ? 'outside' : ''} ${d === today ? 'today' : ''} ${d === day ? 'selected' : ''}`}
                  >
                    <button
                      type="button"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 650 }}
                      onClick={() => setDay(d)}
                    >
                      <span>{parseUtc(d).getUTCDate()}</span>
                      {list.length > 0 && <small style={{ color: 'var(--accent)' }}>{list.length} 课</small>}
                    </button>
                    {list.slice(0, 2).map((c) => (
                      <button
                        key={`${c.id}-${c.start}`}
                        type="button"
                        className="cs-cal-mini-btn"
                        title={c.title}
                        onClick={() => onOpenCourse(c)}
                      >
                        {c.title}
                      </button>
                    ))}
                    {list.length > 2 && (
                      <button type="button" className="cs-cal-mini-btn" onClick={() => setDay(d)}>
                        +{list.length - 2} 项
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 18 }}>
              <h3 style={{ fontSize: 15, marginBottom: 10 }}>
                {formatUtcLabel(day)} <span className="cs-count-badge">{eventsFor(day).length} 项</span>
              </h3>
              {eventsFor(day).length > 0 ? (
                <div className="cs-list-stack">{eventsFor(day).map(renderCourseCard)}</div>
              ) : (
                <EmptyState>所选日期没有课程安排</EmptyState>
              )}
            </div>
          </div>
        )}

        {untimedList.length > 0 && (
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 10 }}>
              时间待定课程（不参与倒计时）
            </h3>
            <div className="cs-cards-grid">
              {untimedList.slice(0, 6).map(renderCourseCard)}
            </div>
          </div>
        )}

        <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {calendar.sources.map((src) => (
            <span key={src.id} style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {src.name || '日历订阅'} · <SourceHint source={src} />
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
