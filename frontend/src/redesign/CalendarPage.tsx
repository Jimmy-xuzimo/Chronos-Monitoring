import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin } from 'lucide-react';
import type { Course } from '../types';
import type { LiveOverview } from './useWorkspace';
import { Empty, SourceState } from './GlassUI';
import { dateKey, time } from './selectors';
import './calendar.css';

type View = 'day'|'week'|'month';
const parse=(day:string)=>new Date(day+'T00:00:00Z');
const key=(date:Date)=>date.toISOString().slice(0,10);
const offset=(day:string,n:number)=>{const date=parse(day);date.setUTCDate(date.getUTCDate()+n);return key(date);};
function monday(day:string){return offset(day,-((parse(day).getUTCDay()+6)%7));}
function moveMonth(day:string,n:number){const date=parse(day),number=date.getUTCDate();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+n);const end=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();date.setUTCDate(Math.min(number,end));return key(date);}
const label=(day:string)=>new Intl.DateTimeFormat('zh-CN',{timeZone:'UTC',month:'long',day:'numeric',weekday:'long'}).format(parse(day));
const courseTime=(course:Course)=>course.untimed?'时间待定':course.all_day?'全天':time(course.start)+'—'+time(course.end);

export default function CalendarPage({calendar,open}:{calendar:LiveOverview['calendar'];open:(course:Course)=>void}){
  const [view,setView]=useState<View>('week'),[day,setDay]=useState(dateKey());
  const today=dateKey(),start=monday(day),week=Array.from({length:7},(_,i)=>offset(start,i));
  const month=day.slice(0,7),monthStart=monday(month+'-01'),monthDays=Array.from({length:42},(_,i)=>offset(monthStart,i));
  const events=[...calendar.events].sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start));
  const rows=(date:string)=>events.filter(c=>c.date===date);
  const stale=calendar.sources.some(s=>s.status!=='ok');
  function previous(direction:number){setDay(view==='month'?moveMonth(day,direction):offset(day,direction*(view==='week'?7:1)));}
  function course(course:Course,compact=false){return <button className={'cal-course '+(compact?'compact':'')} key={course.id+'-'+course.start} onClick={()=>open(course)}><span className="cal-course-time"><Clock3 size={13}/>{courseTime(course)}</span><strong>{course.title}</strong><span className="cal-course-place"><MapPin size={13}/>{course.location||'地点待定'}</span>{course.warning&&<small className="g-inline-warning">{course.warning}</small>}</button>;}
  function agenda(date:string){const list=rows(date);return list.length?<div className="cal-agenda">{list.map(c=>course(c))}</div>:<Empty>{stale?'同步异常，暂不能确认当天安排':'这一天没有课程'}</Empty>;}
  return <section className="g-calendar glass cal-page">
    <div className="cal-heading"><h2><CalendarDays size={19}/>我的课表</h2><button className="g-button" onClick={()=>setDay(today)}>回到今天</button></div>
    <div className="cal-toolbar"><div className="g-tabs" role="group" aria-label="课表视图">{([['day','每日'],['week','周课表'],['month','月历']] as const).map(([id,name])=><button key={id} className={view===id?'active':''} aria-pressed={view===id} onClick={()=>setView(id)}>{name}</button>)}</div><div className="cal-date-control"><button className="g-icon" aria-label={view==='month'?'上个月':view==='week'?'上一周':'前一天'} onClick={()=>previous(-1)}><ChevronLeft size={19}/></button><label><span className="cal-sr-only">选择课表日期</span><input type="date" value={day} onChange={e=>{if(/^\d{4}-\d{2}-\d{2}$/.test(e.target.value))setDay(e.target.value);}}/></label><button className="g-icon" aria-label={view==='month'?'下个月':view==='week'?'下一周':'后一天'} onClick={()=>previous(1)}><ChevronRight size={19}/></button></div></div>
    {stale&&<p className="g-inline-warning" role="status">课表同步异常，以下保留上次读取的安排。</p>}
    {view==='day'&&<><h3 className="cal-range">{label(day)}<small>{rows(day).length} 项安排</small></h3>{agenda(day)}</>}
    {view==='week'&&<><h3 className="cal-range">{start.slice(5).replace('-','月')}日—{week[6].slice(5).replace('-','月')}日<small>{events.filter(c=>c.date>=start&&c.date<=week[6]).length} 项安排</small></h3><div className="cal-week-grid">{week.map(date=><section className={'cal-week-day '+(date===today?'today':'')} key={date}><button className="cal-day-heading" onClick={()=>{setDay(date);setView('day');}}><span>{label(date)}</span><small>{rows(date).length} 项</small></button>{rows(date).length?rows(date).map(c=>course(c,true)):<p className="cal-no-class">{stale?'待确认':'无课'}</p>}</section>)}</div></>}
    {view==='month'&&<><h3 className="cal-range">{parse(day).getUTCFullYear()} 年 {parse(day).getUTCMonth()+1} 月<small>选择日期查看当天详情</small></h3><div className="cal-month-weekdays" aria-hidden="true">{['一','二','三','四','五','六','日'].map(d=><span key={d}>{d}</span>)}</div><div className="cal-month-grid">{monthDays.map(date=>{const list=rows(date);return <div className={'cal-month-cell '+(date.startsWith(month)?'':'outside ')+(date===day?'selected ':'')+(date===today?'today':'')} key={date}><button aria-label={label(date)+'，'+list.length+'项安排'} aria-pressed={date===day} className="cal-month-date" onClick={()=>setDay(date)}><span>{parse(date).getUTCDate()}</span>{list.length>0&&<small>{list.length}课</small>}</button><div className="cal-month-mini">{list.slice(0,2).map(c=><button key={c.id+'-'+c.start} onClick={()=>open(c)} title={c.title}>{c.title}</button>)}{list.length>2&&<button onClick={()=>setDay(date)}>另有 {list.length-2} 项</button>}</div></div>;})}</div><h3 className="cal-range cal-selected-date">{label(day)}<small>{rows(day).length} 项安排</small></h3>{agenda(day)}</>}
    <div className="cal-sources">{calendar.sources.map(source=><span key={source.id}><span>{source.name||'日历订阅'} · </span><SourceState source={source}/></span>)}</div>
  </section>;
}
