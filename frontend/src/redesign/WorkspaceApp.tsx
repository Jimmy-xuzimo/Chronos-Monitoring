import { useEffect, useState, type ReactNode } from 'react';
import { Activity, Bell, CalendarDays, Check, ChevronRight, Command, ExternalLink, GitBranch, LayoutDashboard, LogOut, MapPin, Moon, MoreHorizontal, Newspaper, Palette, RefreshCw, Server, Settings2, Sun, TriangleAlert } from 'lucide-react';
import type { Course } from '../types';
import { api } from '../api';
import { useWorkspace } from './useWorkspace';
import { Brand, Empty, Heading, Modal, SourceState } from './GlassUI';
import Entries from './Entries';
import { GithubPage, NewsPage } from './ActivityPages';
import { CoursePanel, Devices, GithubFeed, NewsFeed, Sites, Weather } from './DataPanels';
import { ago, dateKey, dayLabel, kindLabel, time } from './selectors';
import { useThemeSystem } from './themes';
import { AppearancePicker } from './DesignSystem';
import SettingsPanel from './SettingsPanel';
import CalendarPage from './CalendarPage';
import './settings.css';
import './liquid.css';
import './materials.css';
import './fonts.css';
import './readability.css';

const nav = [['home','总览',LayoutDashboard],['calendar','课表',CalendarDays],['entries','常用入口',Command],['github','GitHub',GitBranch],['news','AI 资讯',Newspaper],['services','设备与服务',Server],['settings','设置',Settings2]] as const;

function resolveRoute(){const value=location.hash.slice(1)||'home';return value==='design'?'settings':nav.some(n=>n[0]===value)?value:'home';}
export default function WorkspaceApp() {
  const workspace=useWorkspace(), { data,history,config }=workspace;
  const [route,setRoute]=useState(resolveRoute);
  const system=useThemeSystem(),theme=system.appearance.mode;
  const setTheme=(fn:(old:string)=>string)=>system.setAppearance(a=>({...a,mode:fn(a.mode) as 'light'|'dark'}));
  const [now,setNow]=useState(new Date()), [more,setMore]=useState(false), [modal,setModal]=useState<{title:string;body:ReactNode}|null>(null), [course,setCourse]=useState<Course|null>(null), [alerts,setAlerts]=useState(false), [appearance,setAppearance]=useState(false), [day,setDay]=useState(dateKey()), [node,setNode]=useState('server');
  const [nodeStats,setNodeStats]=useState<any>(null), [statsError,setStatsError]=useState('');
  useEffect(()=>{const fn=()=>{setRoute(resolveRoute());setMore(false);};addEventListener('hashchange',fn);const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setMore(false);};addEventListener('keydown',esc);return()=>{removeEventListener('hashchange',fn);removeEventListener('keydown',esc);};},[]);
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)setNow(new Date());},1000);return()=>clearInterval(timer);},[]);
  useEffect(()=>{
    if(system.appearance.effects==='low'||system.appearance.themeId==='industrial'||!matchMedia('(pointer:fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    let frame=0;
    const shine=(event:PointerEvent)=>{if(frame||document.hidden)return;const panel=(event.target as Element)?.closest<HTMLElement>('.glass');if(!panel)return;const x=event.clientX,y=event.clientY;frame=requestAnimationFrame(()=>{const rect=panel.getBoundingClientRect();panel.style.setProperty('--shine-x',`${x-rect.left}px`);panel.style.setProperty('--shine-y',`${y-rect.top}px`);frame=0;});};
    document.addEventListener('pointermove',shine,{passive:true});return()=>{document.removeEventListener('pointermove',shine);cancelAnimationFrame(frame);};
  },[system.appearance.effects,system.appearance.themeId]);
  useEffect(()=>{if(route!=='services'||!workspace.auth)return;let live=true,running=false;setNodeStats(null);setStatsError('');const load=async()=>{if(running||document.hidden)return;running=true;try{const stats=await api('/stats?node='+encodeURIComponent(node));if(live){setNodeStats(stats);setStatsError('');}}catch(e){if(live)setStatsError((e as Error).message);}finally{running=false;}};load();const timer=setInterval(load,10000);return()=>{live=false;clearInterval(timer);};},[node,route,workspace.auth]);
  function go(next:string){location.hash=next;setMore(false);window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
  const active=data?.alerts.filter(a=>!a.resolved)||[];
  const title=nav.find(n=>n[0]===route)?.[1]||(route==='design'?'设计系统':'总览');
  const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',hourCycle:'h23'}).format(now));
  const greeting=hour<5?'深夜好':hour<9?'早上好':hour<12?'上午好':hour<14?'中午好':hour<18?'下午好':'晚上好';
  const clock=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(now);
  const date=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(now);
  function openNode(id:string){setNode(id);go('services');}
  if(workspace.auth===null)return <div className="g-app"><div className="g-atmosphere"/><div className="g-auth-card glass"><Brand/><p>{workspace.error||'正在连接你的工作台…'}</p>{workspace.error&&<button className="g-button" onClick={()=>location.reload()}>重试</button>}</div></div>;
  if(!workspace.auth)return <Login login={workspace.login} theme={theme} toggle={()=>setTheme(t=>t==='dark'?'light':'dark')}/>;
  return <div className="g-app"><div className="g-atmosphere"/><aside className="g-sidebar glass"><a href="#home" aria-label="我的工作台总览"><Brand/></a><div className="g-sidebar-label">我的空间</div><nav aria-label="主导航">{nav.map(([key,label,Icon],i)=><button key={key} className={(route===key?'active ':'')+(i===5?'management':'')} aria-current={route===key?'page':undefined} onClick={()=>go(key)}><Icon size={18}/><span>{label}</span>{key==='entries'&&data&&<small>{data.entries.length}</small>}</button>)}</nav><div className="g-sidebar-footer"><span className="g-avatar">朋友</span><span><strong>我的工作空间</strong><small>{config?.username||'已登录'}</small></span><button className="g-icon" aria-label="退出登录" onClick={()=>workspace.logout().catch(e=>setModal({title:'退出失败',body:e.message}))}><LogOut size={17}/></button></div></aside>
    <div className="g-shell"><header className="g-topbar"><div><span className="g-top-label">工作空间</span><ChevronRight className="g-top-label" size={13}/><strong>{title}</strong></div><div><button className="g-icon" aria-label="刷新数据" onClick={()=>workspace.refresh()}><RefreshCw size={17}/></button><button className="g-icon" aria-label="外观配色" onClick={()=>setAppearance(true)}><Palette size={18}/></button><button className="g-icon" aria-label={theme==='dark'?'切换浅色':'切换深色'} onClick={()=>setTheme(t=>t==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button><button className="g-icon g-bell" aria-label="提醒中心" onClick={()=>setAlerts(true)}><Bell size={18}/>{active.length>0&&<i/>}</button></div></header>
    <main className="g-main" key={route}>{workspace.error&&<div className="g-error" role="alert"><TriangleAlert size={16}/>{workspace.error}{data?' · 保留上次读取的内容':''}<button onClick={()=>workspace.refresh()}>重试</button></div>}{!data||!config?<div className="g-loading glass"><RefreshCw size={22}/><p>正在读取课表、三台设备与网站状态…</p></div>:<>
      {route==='home'?<><section className="g-opening"><div><span className="g-date">{date}</span><h1>{greeting}，朋友<span>。</span></h1></div><div className="g-opening-info"><span className="g-clock">{clock.slice(0,5)}<small>:{clock.slice(-2)}</small><em>中国标准时间 · UTC+8</em></span><Weather source={data.weather}/></div></section>
      {active.length>0&&<section className="g-attention glass"><TriangleAlert size={17}/><strong>需要关注 <span>{active.length}</span></strong><div>{active.slice(0,3).map(a=><button key={a.id} onClick={()=>setAlerts(true)}><span>{a.title}</span><small>{ago(a.created)}</small><ChevronRight size={13}/></button>)}</div><button className="g-link" onClick={()=>setAlerts(true)}>全部</button></section>}
      <div className="g-dashboard"><CoursePanel data={data} now={now} open={setCourse} all={()=>go('calendar')}/><Devices data={data} history={history} open={openNode} all={()=>go('services')}/><Entries compact items={data.entries} all={()=>go('entries')} save={items=>workspace.save({entries:items})}/><Sites data={data} open={()=>openNode('server')}/><GithubFeed source={data.github} all={()=>go('github')}/><NewsFeed source={data.news} all={()=>go('news')}/></div></>:<><div className="g-page-title"><div><span className="g-date">MY WORKSPACE</span><h1>{title}<span>。</span></h1></div></div>
      {route==='entries'&&<Entries items={data.entries} save={items=>workspace.save({entries:items})}/>}
      {route==='calendar'&&<CalendarPage calendar={data.calendar} open={setCourse}/>}
      {route==='services'&&<><Devices standalone data={data} history={history} open={id=>{setNode(id);document.getElementById('g-device-detail')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}} all={()=>document.getElementById('g-device-detail')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})}/><div className="g-detail-columns" id="g-device-detail"><section className="g-details glass"><Heading title={kindLabel(data.nodes.find(n=>n.id===node)?.kind||'',data.nodes.find(n=>n.id===node)?.name||node)} icon={<Activity size={17}/>}/>{statsError&&<p className="g-error">{statsError}</p>}{nodeStats?<><dl>{[['操作系统',nodeStats.system?.os],['CPU',nodeStats.system?.cpu_model],['运行时间',Math.floor((nodeStats.system?.uptime||0)/3600)+' 小时'],['内存',((nodeStats.mem?.used||0)/1024**3).toFixed(1)+' / '+((nodeStats.mem?.total||0)/1024**3).toFixed(1)+' GB'],['网络下载',Math.round((nodeStats.net?.rx||0)/1024)+' KB/s'],['网络上传',Math.round((nodeStats.net?.tx||0)/1024)+' KB/s']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'—'}</dd></div>)}</dl><h3>存储</h3>{(nodeStats.disks||[]).map((d:any)=><div className="g-disk" key={d.mount}><span>{d.mount}</span><strong>{d.percent.toFixed(1)}%</strong><progress max="100" value={d.percent}/></div>)}</>:!statsError&&<Empty>正在读取设备详情…</Empty>}</section>{node==='server'&&<Sites full data={data} open={()=>setModal({title:'网站探测',body:<p>探测由云服务器每10分钟执行。监测对象和预期状态码可在主站“设置 → 网站”中维护。</p>})}/>}</div></>}
      {route==='github'&&<GithubPage source={data.github}/>}{route==='news'&&<NewsPage source={data.news}/>}
      {route==='settings'&&<SettingsPanel config={config} onSave={workspace.save} refresh={workspace.refresh} appearance={system.appearance} changeAppearance={system.setAppearance}/>}
      </>}
    </>}<footer className="g-footer"><span><i/>我的工作台</span><span>{data?ago(data.server_time):'连接现有服务器'}</span></footer></main></div>
    <nav className="g-mobile-nav glass" aria-label="手机导航" style={{'--nav-index':more?3:route==='home'?0:route==='calendar'?1:route==='entries'?2:3} as React.CSSProperties}>{[[LayoutDashboard,'总览','home'],[CalendarDays,'课表','calendar'],[Command,'入口','entries'],[MoreHorizontal,'更多','more']].map(([Icon,label,key]:any)=><button key={key} className={(key==='more'?(more||!['home','calendar','entries'].includes(route)):route===key)?'active':''} aria-expanded={key==='more'?more:undefined} onClick={()=>key==='more'?setMore(v=>!v):go(key)}><Icon size={20}/><small>{label}</small></button>)}</nav>
    {more&&<><button className="g-sheet-backdrop" aria-label="关闭更多菜单" onClick={()=>setMore(false)}/><section className="g-more glass"><Heading title="更多"/><div>{nav.slice(3).map(([key,label,Icon])=><button key={key} onClick={()=>go(key)}><Icon size={19}/>{label}<ChevronRight size={15}/></button>)}</div></section></>}
    {appearance&&<Modal title="光影与配色" close={()=>setAppearance(false)}><AppearancePicker value={system.appearance} change={system.setAppearance}/><div className="g-mode-switch"><button className="g-button" onClick={()=>{setAppearance(false);go('settings');}}>更多外观设置</button></div></Modal>}
    {course&&<Modal title="课程详情" close={()=>setCourse(null)}><div className="g-course-detail"><h3>{course.title}</h3><p>{dayLabel(course.start)} · {course.untimed?'时间待定':course.all_day?'全天':time(course.start)+'—'+time(course.end)}</p><p>{course.location||'地点待定'}</p>{course.teacher&&<p>教师：{course.teacher}</p>}{course.periods&&<p>节次：{course.periods}</p>}{course.warning&&<p className="g-inline-warning">{course.warning}</p>}<pre>{course.description||'暂无额外备注'}</pre><small>来源：{course.calendar}</small></div></Modal>}
    {alerts&&<Modal title="提醒中心" close={()=>setAlerts(false)}><div className="g-alert-list">{data?.alerts.map(a=><article key={a.id}><strong>{a.resolved?<Check size={16}/>:<TriangleAlert size={16}/>} {a.title}</strong><p>{a.detail}</p><small>{ago(a.created)} · {a.resolved?'已恢复':'待关注'}</small></article>)}{!data?.alerts.length&&<Empty>暂无提醒记录</Empty>}</div></Modal>}
    {modal&&<Modal title={modal.title} close={()=>setModal(null)}>{modal.body}</Modal>}
  </div>;
}
function Login({ login,theme,toggle }: { login:(u:string,p:string)=>Promise<void>;theme:string;toggle:()=>void }) {
  const [user,setUser]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  return <div className="g-app"><div className="g-atmosphere"/><button className="g-icon g-login-theme" aria-label="切换外观" onClick={toggle}>{theme==='dark'?<Sun size={20}/>:<Moon size={20}/>}</button><section className="g-auth-card glass"><Brand/><h1>回到你的工作空间。</h1><p>登录现有账户，读取真实课表、设备和网站状态。</p><form className="g-form" onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{await login(user,password);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}><label>账号<input autoFocus autoComplete="username" name="username" required value={user} onChange={e=>setUser(e.target.value)}/></label><label>密码<input type="password" autoComplete="current-password" name="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p className="g-error" role="alert">{error}</p>}<button className="g-button primary" disabled={busy}>{busy?'登录中…':'进入工作台'}</button></form><small>使用现有服务器会话 · 密码不会写入本地存储</small></section></div>;
}
