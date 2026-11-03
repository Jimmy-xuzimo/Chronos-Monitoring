import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowUpRight, Monitor, X } from 'lucide-react';
import type { Source } from '../types';
import { ago } from './selectors';
import { EntryIcon } from './EntryIcons';

export function Brand() { return <span className="g-brand"><span className="g-logo"><EntryIcon entry={{id:'brand',name:'我的工作台',url:'',group:'',icon_id:'console'}} size={27}/></span><span>我的工作台<small>PERSONAL WORKSPACE</small></span></span>; }
export function Heading({ title, icon, count, action, onClick }: { title: string; icon?: ReactNode; count?: string | number; action?: string; onClick?: () => void }) {
  return <div className="g-panel-heading"><h2>{icon}{title}{count !== undefined && <small>{count}</small>}</h2>{action && onClick && <button className="g-link" onClick={onClick}>{action}<ArrowUpRight size={14}/></button>}</div>;
}
export function SourceState({ source }: { source?: Omit<Source, 'data'> }) { return source ? <span className={'g-source '+(source.status !== 'ok' ? 'warning' : '')}>{source.status !== 'ok' ? (source.error || '数据等待更新')+' · ' : ''}{ago(source.updated)}</span> : null; }
export function Empty({ children }: { children: ReactNode }) { return <div className="g-empty">{children}</div>; }
export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), closing = useRef(false);
  const closeRef = useRef(close); closeRef.current = close;
  useEffect(() => { const previous = document.activeElement as HTMLElement; ref.current?.showModal(); return () => previous?.focus(); }, []);
  function dismiss() {
    if (closing.current) return;
    closing.current = true;
    if (!ref.current || matchMedia('(prefers-reduced-motion: reduce)').matches) { closeRef.current(); return; }
    ref.current.animate([{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(8px) scale(.98)' }], { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.then(() => closeRef.current()).catch(() => closeRef.current());
  }
  return <dialog className="g-modal glass" ref={ref} onCancel={e => { e.preventDefault(); dismiss(); }} onClick={e => { if (e.target === ref.current) dismiss(); }}><header><h2>{title}</h2><button className="g-icon" aria-label="关闭弹窗" onClick={dismiss}><X size={19}/></button></header><div className="g-modal-body">{children}</div></dialog>;
}
export function Trend({ points, error, name }: { points: { ts: number; cpu: number; mem: number }[]; error?: string; name: string }) {
  if (points.length < 2) return <span className="g-chart-empty">{error || '历史积累中'}</span>;
  const start = Date.now()/1000-86400;
  const path = (key: 'cpu' | 'mem') => points.map((p,i) => `${i ? 'L' : 'M'}${Math.max(0,Math.min(280,(p.ts-start)/86400*280)).toFixed(1)},${(42-Math.max(0,Math.min(100,p[key]))*.38).toFixed(1)}`).join(' ');
  return <svg className="g-trend" role="img" aria-label={`${name}24小时CPU和内存历史，范围0至100%${error ? '，同步失败' : ''}`} viewBox="0 0 280 48" preserveAspectRatio="none"><path className="g-chart-grid" d="M0 4H280M0 23H280M0 42H280"/><path className="g-cpu" d={path('cpu')}/><path className="g-memory" d={path('mem')}/></svg>;
}
