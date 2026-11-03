import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Code2, Command, ExternalLink, Globe2, HardDrive, Search, Settings2, Star, X } from 'lucide-react';
import type { Entry } from '../types';
import { Empty, Heading, Modal } from './GlassUI';
import { safeLink } from './selectors';
import { EntryIcon, iconNames, iconForEntry } from './EntryIcons';

const homeNames:Record<string,string>={tower:'宝塔',github:'GitHub',nasLocal:'飞牛内网',home:'主页',news:'资讯',calendar:'课表',console:'工作台',portfolio:'作品集',drive:'网盘',ai:'AI 助手',nasRemote:'飞牛外网',mail:'邮箱'};
function homeName(entry:Entry){return homeNames[iconForEntry(entry)||'']||entry.name;}

export default function Entries({ items, compact = false, save, all }: { items: Entry[]; compact?: boolean; save: (items: Entry[]) => Promise<void>; all?: () => void }) {
  const [query,setQuery] = useState(''), [group,setGroup] = useState('全部'), [editing,setEditing] = useState(false), [draft,setDraft] = useState(items), [edit,setEdit] = useState<Entry | null>(null), [error,setError] = useState(''), [busy,setBusy] = useState(false), [page,setPage] = useState(1), [drag,setDrag] = useState<string | null>(null), [over,setOver] = useState<string | null>(null);
  const previous = useRef(new Map<string, DOMRect>()), root = useRef<HTMLElement>(null);
  useEffect(() => { if (!editing) setDraft(items); }, [items, editing]);
  const source = editing ? draft : items;
  const favorites = source.filter(e => e.pinned);
  const groups = [...new Set(source.map(e => e.group || '其他'))];
  const visible = source.filter(e => (compact || group === '全部' || (group === '收藏' ? e.pinned : (e.group || '其他') === group)) && (e.name+' '+e.group).toLowerCase().includes(query.toLowerCase()));
  const ordered = [...visible].sort((a,b) => editing ? 0 : Number(!!b.pinned)-Number(!!a.pinned));
  const size = compact ? 24 : 48, pages = Math.max(1,Math.ceil(ordered.length/size));
  const shown = ordered.slice(compact ? 0 : (Math.min(page,pages)-1)*size, compact ? 24 : Math.min(page,pages)*size);
  useLayoutEffect(() => {
    const next = new Map<string,DOMRect>();
    root.current?.querySelectorAll<HTMLElement>('[data-entry]').forEach(el => { const rect = el.getBoundingClientRect(), before = previous.current.get(el.dataset.entry!); if (before && editing && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const x = before.x-rect.x, y = before.y-rect.y; if (Math.abs(x)+Math.abs(y)>1) el.animate([{ transform:`translate(${x}px,${y}px)` },{ transform:'translate(0,0)' }],{ duration:260,easing:'cubic-bezier(.22,1,.36,1)' }); } next.set(el.dataset.entry!,rect); });
    previous.current = next;
  }, [draft,editing]);
  function move(id: string, target: string) { if (busy || id === target) return; setDraft(old => { const next = [...old], i = next.findIndex(e=>e.id===id), j = next.findIndex(e=>e.id===target); if (i<0 || j<0) return old; next.splice(j,0,next.splice(i,1)[0]); return next; }); }
  async function finish() { setBusy(true); setError(''); try { await save(draft); setEditing(false); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
  const renderTile = (e: Entry) => {
    const group = e.group || '其他', Icon = /开发/.test(group) ? Code2 : /存储|NAS/.test(group) ? HardDrive : /网站/.test(group) ? Globe2 : Command;
    return <article className={'g-entry '+(over===e.id?'drop-target':'')} data-entry={e.id} key={e.id} draggable={editing && !busy} onDragStart={ev=>{ setDrag(e.id); ev.dataTransfer.setData('text/plain',e.id); }} onDragOver={ev=>{if(editing){ev.preventDefault();setOver(e.id);}}} onDrop={ev=>{ev.preventDefault();if(drag)move(drag,e.id);setOver(null);setDrag(null);}} onDragEnd={()=>{setDrag(null);setOver(null);}}>
      <a href={safeLink(e.url)} target="_blank" rel="noopener noreferrer" onClick={ev=>{if(editing){ev.preventDefault();setEdit({...e});}}} aria-label={e.name}><span className="g-entry-symbol"><EntryIcon entry={e} size={26}/></span><span><strong title={e.name}>{compact?homeName(e):e.name}</strong>{!compact && <small>{group}</small>}</span>{e.pinned && !compact && <Star className="g-entry-star" size={10} fill="currentColor"/>}</a>
      {editing && <div className="g-entry-tools"><button disabled={busy || draft[0]?.id===e.id} aria-label={e.name+'向前移动'} onClick={()=>{const i=draft.findIndex(x=>x.id===e.id);if(i>0)move(e.id,draft[i-1].id);}}><ArrowUp size={14}/></button><button disabled={busy || draft.at(-1)?.id===e.id} aria-label={e.name+'向后移动'} onClick={()=>{const i=draft.findIndex(x=>x.id===e.id);if(i<draft.length-1)move(e.id,draft[i+1].id);}}><ArrowDown size={14}/></button><button disabled={busy} aria-label={'编辑'+e.name} onClick={()=>setEdit({...e})}><Settings2 size={14}/></button></div>}
    </article>;
  };
  return <section ref={root} className={'g-entries glass '+(compact?'compact':'full')}><Heading title="常用入口" icon={<Command size={17}/>} count={items.length} action={compact?'全部入口':undefined} onClick={all}/><div className={'g-entry-toolbar '+(editing?'is-editing':'')}><label className="g-search"><Search size={16}/><input aria-label={compact?'搜索常用入口':'搜索全部入口'} placeholder="搜索名称或分类" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/>{query && <button className="g-icon" aria-label="清除搜索" onClick={()=>setQuery('')}><X size={15}/></button>}</label>{!compact && <div className="g-edit-actions">{editing ? <><button className="g-button" disabled={busy} onClick={()=>{setEditing(false);setDraft(items);setError('');}}>取消</button><button className="g-button primary" disabled={busy} onClick={finish}><Check size={15}/>{busy?'保存中':'保存整理'}</button></> : <button className="g-button" onClick={()=>setEditing(true)}><Settings2 size={15}/><span>整理</span></button>}</div>}</div>
    {!compact && <div className="g-tabs" aria-label="入口分类">{['全部','收藏',...groups].map(g=><button key={g} aria-pressed={g===group} className={g===group?'active':''} onClick={()=>{setGroup(g);setPage(1);}}>{g}<small>{g==='全部'?source.length:source.filter(e=>g==='收藏'?e.pinned:(e.group||'其他')===g).length}</small></button>)}</div>}
    {error && <p className="g-error" role="alert">{error} · 整理尚未保存，可重试或取消。</p>}{editing && <p className="g-source">拖动或使用箭头调整顺序，点击名称编辑；点击“保存整理”才会写入服务器。</p>}
    {!shown.length ? <Empty>{query?'没有匹配的入口':'尚未配置入口'}</Empty> : !compact && group==='全部' && !query ? <div className="g-entry-groups">{['收藏',...groups].map(g=>{const groupItems=shown.filter(e=>g==='收藏'?e.pinned:!e.pinned&&(e.group||'其他')===g);return groupItems.length ? <section key={g} className={g==='收藏'?'pinned':''}><h3>{g}<small>{groupItems.length}</small></h3><div className="g-entry-grid">{groupItems.map(renderTile)}</div></section>:null;})}</div> : <div className="g-entry-grid">{shown.map(renderTile)}</div>}
    {!compact && ordered.length>48 && <div className="g-pagination"><span>共 {ordered.length} 项</span><button className="g-button" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>上一页</button><span>{Math.min(page,pages)} / {pages}</span><button className="g-button" disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>下一页</button></div>}
    {edit && <Modal title="编辑入口" close={()=>setEdit(null)}><form className="g-form" onSubmit={ev=>{ev.preventDefault();if(edit.name.trim()){setDraft(old=>old.map(e=>e.id===edit.id?{...edit,name:edit.name.trim()}:e));setEdit(null);}}}><label>名称<input autoFocus required maxLength={80} value={edit.name} onChange={e=>setEdit({...edit,name:e.target.value})}/></label><label>分类<input required maxLength={40} list="entry-groups" value={edit.group} onChange={e=>setEdit({...edit,group:e.target.value})}/><datalist id="entry-groups">{groups.map(g=><option key={g}>{g}</option>)}</datalist></label><label>图案<select aria-label="入口图案" value={edit.icon_id||''} onChange={e=>setEdit({...edit,icon_id:e.target.value||undefined})}><option value="">按名称自动识别</option>{Object.entries(iconNames).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label className="g-check"><input type="checkbox" checked={!!edit.pinned} onChange={e=>setEdit({...edit,pinned:e.target.checked})}/>收藏到首页</label><button className="g-button primary">应用到整理草稿</button></form></Modal>}
  </section>;
}
