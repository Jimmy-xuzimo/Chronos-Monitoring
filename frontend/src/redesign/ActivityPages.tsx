import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, Code2, GitBranch, GitPullRequest, Newspaper, Search, Star, Tag, TriangleAlert } from 'lucide-react';
import type { Source } from '../types';
import { api } from '../api';
import { Empty, SourceState } from './GlassUI';
import { safeLink } from './selectors';

function Pagination({ page, total, onChange }: { page:number; total:number; onChange:(p:number)=>void }) {
  const pages=Math.max(1,Math.ceil(total/12));
  return total>12?<div className="g-pagination"><span>共 {total} 项 · 每页 12 项</span><button className="g-button" disabled={page<=1} onClick={()=>onChange(page-1)}>上一页</button><span>{page} / {pages}</span><button className="g-button" disabled={page>=pages} onClick={()=>onChange(page+1)}>下一页</button></div>:null;
}
const stateText:Record<string,string>={open:'进行中',merged:'已合并',closed:'已关闭'};
const ciText:Record<string,string>={success:'CI 通过',failure:'CI 失败',pending:'CI 进行中',unknown:'CI 未知',unavailable:'CI 无法读取',none:'无 CI 检查'};
const reviewText:Record<string,string>={approved:'审阅通过',changes_requested:'需修改',requested:'待审阅',none:'暂无审阅',unknown:'审阅未知',unavailable:'无法读取审阅'};
export function GithubPage({ source }: { source:Source }) {
  const [tab,setTab]=useState('prs'),[query,setQuery]=useState(''),[attention,setAttention]=useState(false),[page,setPage]=useState(1);
  const prs:any[]=source.data?.prs||[],repos:any[]=source.data?.repos||[];
  const releases=Object.entries(source.data?.releases||{}).filter(([,r])=>r).map(([name,r]:any)=>({name,...r}));
  const search=(s:string)=>s.toLowerCase().includes(query.toLowerCase());
  const rows=(tab==='prs'?prs.filter(p=>search(p.title+' '+p.repo)&&(!attention||(p.state==='open'&&['failure','changes_requested','requested'].includes(p.ci==='failure'?p.ci:p.review)))):tab==='repos'?repos.filter(r=>search(r.name+' '+r.full_name+' '+(r.description||''))):releases.filter(r=>search(r.name+' '+r.tag_name)));
  useEffect(()=>setPage(1),[tab,query,attention]);
  const current=Math.min(page,Math.max(1,Math.ceil(rows.length/12)));
  return <section className="g-activity-page glass"><div className="g-activity-intro"><div><span className="g-activity-overline"><GitBranch size={15}/>CODE & COLLABORATION</span><h2>项目与开源</h2><p>仓库、协作与版本发布，分开看更清楚。</p></div><div className="g-activity-stats"><span><strong>{repos.length}</strong>公开仓库</span><span><strong>{prs.filter(p=>p.state==='open').length}</strong>进行中 PR</span><span><strong>{releases.length}</strong>最近版本</span></div></div>
    <div className="g-activity-toolbar"><div className="g-tabs" aria-label="GitHub 内容">{[['prs','参与的 PR',prs.length],['repos','公开仓库',repos.length],['releases','版本发布',releases.length]].map(([key,label,count])=><button key={key} className={tab===key?'active':''} aria-pressed={tab===key} onClick={()=>setTab(String(key))}>{label}<small>{count}</small></button>)}</div><label className="g-search"><Search size={16}/><input aria-label="搜索 GitHub" placeholder="搜索项目、标题或仓库" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
    <div className="g-activity-result"><span>{tab==='prs'?'参与的协作':tab==='repos'?'公开仓库':'版本发布'}<small>{rows.length} 项</small></span>{tab==='prs'&&<label className="g-filter-check"><input type="checkbox" checked={attention} onChange={e=>setAttention(e.target.checked)}/>只看待关注</label>}</div>
    <div className="g-activity-grid">{rows.slice((current-1)*12,current*12).map((r:any,i:number)=><a className="g-activity-card" key={r.id||r.full_name||r.name||i} href={safeLink(r.url||r.html_url)} target="_blank" rel="noopener noreferrer"><div className="g-card-top"><span>{tab==='prs'?<GitPullRequest size={17}/>:tab==='repos'?<Code2 size={17}/>:<Tag size={17}/>}<small>{r.repo||r.full_name||r.name}{tab==='prs'&&r.number?' #'+r.number:''}</small></span>{tab==='prs'?<span className={'g-badge '+(r.state==='merged'?'success':'')}>{stateText[r.state]||'状态未知'}</span>:<ArrowUpRight size={15}/>}</div><h3 title={r.title||r.name}>{r.title||r.name}</h3>{tab==='repos'?<p>{r.description||'暂未填写项目描述'}</p>:tab==='releases'?<p>{r.tag_name} · {r.published_at?.slice(0,10)||'日期未提供'}</p>:null}<div className="g-card-bottom">{tab==='prs'?<><span className={r.ci==='failure'?'warning':''}>{r.ci==='failure'?<TriangleAlert size={13}/>:r.ci==='success'?<Check size={13}/>:<GitBranch size={13}/>} {ciText[r.ci]||'CI 状态未知'}</span><span>{reviewText[r.review]||'审阅状态未知'}</span></>:tab==='repos'?<><span><i className="g-language-dot"/>{r.language||'未标注语言'}</span><span><Star size={13}/>{r.stargazers_count??0}</span></>:<><span><Tag size={13}/>{r.tag_name}</span><span>查看发布<ArrowUpRight size={13}/></span></>}</div></a>)}</div>{!rows.length&&<Empty>{source.status==='ok'?'没有匹配的内容':'GitHub 数据暂不可用，等待同步'}</Empty>}<Pagination page={current} total={rows.length} onChange={setPage}/><div className="g-activity-source"><SourceState source={source}/></div>
  </section>;
}
export function NewsPage({ source }: { source:Source }) {
  const [selected,setSelected]=useState(''),[edition,setEdition]=useState<any>(source.data),[category,setCategory]=useState('全部'),[query,setQuery]=useState(''),[page,setPage]=useState(1),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{let live=true;if(!selected||selected===source.data?.date){setEdition(source.data);setError('');setBusy(false);return;}setBusy(true);setError('');api('/news?date='+encodeURIComponent(selected)).then(r=>{if(live)setEdition(r.data);}).catch(e=>{if(live)setError(e.message);}).finally(()=>{if(live)setBusy(false);});return()=>{live=false;};},[selected,source.updated]);
  useEffect(()=>setPage(1),[selected,category,query]);
  const items:any[]=edition?.items||[], categories=['全部',...new Set(items.map(n=>n.category||'其他'))];
  const dates:string[]=source.data?.dates||[source.data?.date].filter(Boolean);
  const rows=items.filter(n=>(category==='全部'||(n.category||'其他')===category)&&(n.title+' '+n.source).toLowerCase().includes(query.toLowerCase()));
  const current=Math.min(page,Math.max(1,Math.ceil(rows.length/12)));
  return <section className="g-activity-page g-news-page glass"><div className="g-activity-intro"><div><span className="g-activity-overline"><Newspaper size={15}/>DAILY READING</span><h2>每天，读一点新进展</h2><p>按日期归档，按主题阅读。内容来自你的每日资讯站。</p></div><div className="g-edition-stamp"><BookOpen size={20}/><span><strong>{edition?.date||'等待同步'}</strong><small>{items.length} 篇 · {Math.max(0,categories.length-1)} 个分类</small></span></div></div>
    <div className="g-activity-toolbar"><label className="g-edition-picker">阅读日期<select aria-label="资讯日期" value={selected||source.data?.date||''} onChange={e=>{setSelected(e.target.value);setCategory('全部');}}>{dates.map(d=><option key={d}>{d}</option>)}</select></label><label className="g-search"><Search size={16}/><input aria-label="搜索资讯" placeholder="搜索标题或来源" value={query} onChange={e=>setQuery(e.target.value)}/></label></div><div className="g-tabs g-news-categories" aria-label="资讯分类">{categories.map(c=><button key={c} className={c===category?'active':''} aria-pressed={c===category} onClick={()=>setCategory(c)}>{c}<small>{c==='全部'?items.length:items.filter(n=>(n.category||'其他')===c).length}</small></button>)}</div>
    {(busy||error)&&<p className={error?'g-error':'g-source'} role="status">{error?error+'，保留上次读取内容。':'正在读取所选日期…'}当前显示 {edition?.date||'尚无数据'}。</p>}
    <div className="g-activity-result"><span>{category==='全部'?'全部资讯':category}<small>{rows.length} 篇</small></span><span>{edition?.date||''}</span></div>
    <div className="g-activity-grid g-news-grid">{rows.slice((current-1)*12,current*12).map((n:any,i:number)=><a className="g-activity-card g-news-card" key={n.url||i} href={safeLink(n.url)} target="_blank" rel="noopener noreferrer"><div className="g-card-top"><span className="g-topic">{n.category||'其他'}</span><span className="g-reading-number">{String((current-1)*12+i+1).padStart(2,'0')}</span></div><h3>{n.title}</h3><div className="g-card-bottom"><span title={n.source}>{n.source||'来源未标注'}</span><span>阅读原文<ArrowUpRight size={14}/></span></div></a>)}</div>{!rows.length&&<Empty>{busy?'正在读取资讯…':'没有匹配的资讯'}</Empty>}<Pagination page={current} total={rows.length} onChange={setPage}/><div className="g-activity-source"><SourceState source={source}/></div>
  </section>;
}
