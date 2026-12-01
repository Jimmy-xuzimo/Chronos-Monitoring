import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Activity, ArrowUpRight, X } from 'lucide-react';
import type { Source } from '../types';
import { ago, formatShortDate } from '../utils/format';

export function BrandMark({ subtitle = 'PERSONAL STUDIO' }: { subtitle?: string }) {
  return (
    <div className="cs-brand">
      <span className="cs-brand-mark" aria-hidden="true">
        <Activity size={20} strokeWidth={2.5} />
      </span>
      <span className="cs-brand-text">
        <strong>Chronos</strong>
        <small>{subtitle}</small>
      </span>
    </div>
  );
}

export function CardHeader({
  icon,
  title,
  subtitle,
  badge,
  actionLabel,
  onAction,
  extra,
}: {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  badge?: string | number;
  actionLabel?: string;
  onAction?: () => void;
  extra?: ReactNode;
}) {
  return (
    <div className="cs-card-head">
      <div className="cs-card-title">
        {icon && <span className="cs-card-icon">{icon}</span>}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2>{title}</h2>
            {badge !== undefined && <span className="cs-count-badge">{badge}</span>}
          </div>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {extra}
        {actionLabel && onAction && (
          <button type="button" className="cs-link-btn" onClick={onAction}>
            {actionLabel}
            <ArrowUpRight size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

export function StatusPill({
  tone = 'neutral',
  children,
}: {
  tone?: 'good' | 'warn' | 'danger' | 'accent' | 'neutral';
  children: ReactNode;
}) {
  return (
    <span className={`cs-pill ${tone === 'neutral' ? '' : tone}`}>
      <span className="cs-pill-dot" aria-hidden="true" />
      {children}
    </span>
  );
}

export function SourceHint({ source }: { source?: Omit<Source, 'data'> }) {
  if (!source) return null;
  const warn = source.status !== 'ok';
  return (
    <span style={{ fontSize: 12, color: warn ? 'var(--warn)' : 'var(--text-muted)' }}>
      {warn ? `${source.error || '等待同步'} · ` : ''}
      {ago(source.updated)}
    </span>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="cs-empty">{children}</div>;
}

export function MeterBar({ value }: { value: number | null | undefined }) {
  const safe = value == null || !Number.isFinite(value) ? 0 : Math.max(0, Math.min(100, value));
  const tone = safe >= 88 ? 'danger' : safe >= 72 ? 'warn' : 'good';
  return (
    <div className="cs-meter" aria-hidden="true">
      <div className={`cs-meter-fill ${tone}`} style={{ width: `${safe}%` }} />
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.showModal();
    return () => previous?.focus();
  }, []);

  return (
    <dialog
      className="cs-modal"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        closeRef.current();
      }}
      onClick={(e) => {
        if (e.target === ref.current) closeRef.current();
      }}
    >
      <div className="cs-modal-head">
        <h2>{title}</h2>
        <button type="button" className="cs-icon-btn" aria-label="关闭弹窗" onClick={() => closeRef.current()}>
          <X size={18} />
        </button>
      </div>
      <div className="cs-modal-body">{children}</div>
    </dialog>
  );
}

export function Sparkline({
  points,
  name,
}: {
  points: { ts: number; cpu: number; mem: number }[];
  name: string;
}) {
  if (points.length < 2) {
    return <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>历史积累中</span>;
  }
  const end = points[points.length - 1].ts;
  const start = Math.min(points[0].ts, end - 3600);
  const span = Math.max(1, end - start);
  const toPath = (key: 'cpu' | 'mem') =>
    points
      .map(
        (p, i) =>
          `${i ? 'L' : 'M'}${(((p.ts - start) / span) * 110).toFixed(1)},${(36 - Math.max(0, Math.min(100, p[key])) * 0.32).toFixed(1)}`,
      )
      .join(' ');

  return (
    <svg
      className="cs-sparkline"
      viewBox="0 0 110 40"
      preserveAspectRatio="none"
      role="img"
      aria-label={`${name} 24小时 CPU 和内存趋势`}
    >
      <path d={toPath('mem')} fill="none" stroke="var(--chart-mem)" strokeWidth="1.4" strokeDasharray="3 3" opacity="0.7" vectorEffect="non-scaling-stroke" />
      <path d={toPath('cpu')} fill="none" stroke="var(--chart-cpu)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function DualAreaChart({
  points,
  start,
  end,
  seriesA,
  seriesB,
  formatY,
  fixedMax,
  emptyText = '采样开始后，这里会显示趋势曲线。',
  footerRight,
  ariaLabel,
}: {
  points: { ts: number; a: number; b: number }[];
  start: number;
  end: number;
  seriesA: { label: string; color: string };
  seriesB: { label: string; color: string };
  formatY: (val: number) => string;
  fixedMax?: number;
  emptyText?: string;
  footerRight?: string;
  ariaLabel: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const uid = useId().replace(/:/g, '');
  const maxVal = fixedMax ?? Math.max(1024, ...points.flatMap((p) => [p.a, p.b])) * 1.12;
  const width = 760;
  const height = 166;
  const padTop = 10;
  const padBottom = 10;
  const plotH = height - padTop - padBottom;
  const timeRange = Math.max(1, end - start);

  const px = (ts: number) => Math.max(2, Math.min(width - 2, ((ts - start) / timeRange) * (width - 4) + 2));
  const py = (v: number) => padTop + plotH - (Math.max(0, Math.min(maxVal, v)) / maxVal) * plotH;

  const linePath = (key: 'a' | 'b') =>
    points.map((p, i) => `${i ? 'L' : 'M'} ${px(p.ts).toFixed(1)} ${py(p[key]).toFixed(1)}`).join(' ');

  const areaPath = (key: 'a' | 'b') => {
    if (points.length < 2) return '';
    const firstX = px(points[0].ts).toFixed(1);
    const lastX = px(points[points.length - 1].ts).toFixed(1);
    const baseY = (padTop + plotH).toFixed(1);
    return `${linePath(key)} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  const active = hoverIdx != null ? points[hoverIdx] : null;

  return (
    <div className="cs-chart-wrap">
      <div className="cs-chart-stage">
        <div className="cs-chart-yaxis">
          <span>{formatY(maxVal)}</span>
          <span>{formatY(maxVal / 2)}</span>
          <span>{formatY(0)}</span>
        </div>
        {points.length > 0 ? (
          <svg
            className="cs-chart-svg"
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={ariaLabel}
            onPointerLeave={() => setHoverIdx(null)}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              const mouseX = ((e.clientX - box.left) / box.width) * width;
              let best = 0;
              let bestDist = Infinity;
              for (let i = 0; i < points.length; i++) {
                const dist = Math.abs(px(points[i].ts) - mouseX);
                if (dist < bestDist) {
                  bestDist = dist;
                  best = i;
                }
              }
              setHoverIdx(best);
            }}
          >
            <defs>
              <linearGradient id={`grad-a-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={seriesA.color} stopOpacity="0.26" />
                <stop offset="100%" stopColor={seriesA.color} stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id={`grad-b-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={seriesB.color} stopOpacity="0.22" />
                <stop offset="100%" stopColor={seriesB.color} stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {[padTop, padTop + plotH / 2, padTop + plotH].map((y) => (
              <line key={y} className="cs-chart-grid" x1="0" x2={width} y1={y} y2={y} />
            ))}
            {points.length >= 2 && (
              <>
                <path d={areaPath('a')} fill={`url(#grad-a-${uid})`} />
                <path d={areaPath('b')} fill={`url(#grad-b-${uid})`} />
              </>
            )}
            <path className="cs-chart-line" stroke={seriesA.color} d={linePath('a')} />
            <path className="cs-chart-line" stroke={seriesB.color} d={linePath('b')} />
            {points.length === 1 && (
              <>
                <circle cx={px(points[0].ts)} cy={py(points[0].a)} r="4" fill={seriesA.color} />
                <circle cx={px(points[0].ts)} cy={py(points[0].b)} r="3.5" fill={seriesB.color} />
              </>
            )}
            {active && (
              <>
                <line className="cs-chart-marker" x1={px(active.ts)} x2={px(active.ts)} y1={padTop} y2={padTop + plotH} />
                <circle cx={px(active.ts)} cy={py(active.a)} r="4.5" fill={seriesA.color} stroke="var(--bg-elevated)" strokeWidth="2" />
                <circle cx={px(active.ts)} cy={py(active.b)} r="4.5" fill={seriesB.color} stroke="var(--bg-elevated)" strokeWidth="2" />
              </>
            )}
          </svg>
        ) : (
          <div style={{ flex: 1 }}>
            <EmptyState>{emptyText}</EmptyState>
          </div>
        )}
      </div>
      <div className="cs-chart-footer">
        <div className="cs-chart-legend">
          <span>
            <i style={{ background: seriesA.color }} />
            {seriesA.label}
          </span>
          <span>
            <i style={{ background: seriesB.color }} />
            {seriesB.label}
          </span>
        </div>
        <span className="tabular">
          {active
            ? `${formatShortDate(active.ts)} · ${seriesA.label} ${formatY(active.a)} / ${seriesB.label} ${formatY(active.b)}`
            : points.length
              ? `${formatShortDate(start)} 至 ${formatShortDate(end)}`
              : footerRight || ''}
        </span>
      </div>
    </div>
  );
}
