/* Public, fictional in-memory demo. This adapter never contacts a monitoring server. */
(() => {
 const nativeFetch=window.fetch.bind(window),now=Date.now()/1000;
 const day=(n=0)=>{const d=new Date(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 const source=data=>({data,status:'ok',updated:now,attempted:now,error:null});
 const names=[['宝塔管理','管理后台','tower'],['GitHub','开发工具','github'],['飞牛内网','自托管服务','nasLocal'],['个人主页','个人网站','home'],['AI 资讯','个人网站','news'],['个人课表','个人网站','calendar'],['工作台','自托管服务','console'],['作品集','个人网站','portfolio'],['网盘','自托管服务','drive'],['AI 助手','自托管服务','ai'],['飞牛外网','自托管服务','nasRemote'],['邮箱','自托管服务','mail']];
 const entries=names.map(([name,group,icon_id],i)=>({id:'example-'+i,name,group,icon_id,pinned:i<4,url:'https://example.com/entry/'+i}));
 const nodes=[['server','云服务器','server',8],['nas-demo','家庭 NAS','nas',8],['pc-demo','我的电脑','windows',16]].map(([id,name,kind,gb],i)=>({id,name,kind,memory:gb*1024**3,cores:i===2?8:4,status:'online',updated:now,cpu:12+i*6,mem:38+i*7,disk:34+i*9,tx:2048*(i+1),rx:8192*(i+1),uptime:86400*(3+i)}));
 const events=[-2,-1,0,0,1,2,3,5,7,11,17,26].map((offset,i)=>({id:'course-'+i,uid:'example-'+i,calendar_id:'demo',calendar:'示例课表',title:['交互设计基础','信息可视化','设计工作坊'][i%3],date:day(offset),start:day(offset)+`T${i%2?'14':'09'}:00:00+08:00`,end:day(offset)+`T${i%2?'15':'10'}:30:00+08:00`,all_day:false,untimed:false,teacher:'示例教师',location:['设计楼 A302','教学楼 B206'][i%2],periods:'示例节次',week:null,description:'这是一条虚构课程，用于公开界面演示。',warning:''}));
 const services={items:Array.from({length:6},(_,i)=>({id:'site-'+i,name:['项目主页','资讯站','文件服务','日历订阅','工作台 API','开发文档'][i],url:'https://example.com',...source({status:'up',code:200,ms:42+i*13,cert_expires:now+(48+i*11)*86400,error:null})}))};
 const repos=Array.from({length:6},(_,i)=>({id:i,name:['workspace','calendar-kit','tiny-agent','design-tokens','daily-notes','docs'][i],full_name:'example/'+['workspace','calendar-kit','tiny-agent','design-tokens','daily-notes','docs'][i],description:'示例项目：构建清晰、流畅的个人工作空间。',html_url:'https://example.com',language:['TypeScript','Python','Kotlin'][i%3],stargazers_count:12+i*7,open_issues_count:i,pushed_at:new Date().toISOString()}));
 const github=source({user:'example',repos,prs:[{id:1,number:12,repo:'example/workspace',title:'示例：完善课表与响应式布局',url:'https://example.com',state:'open',ci:'success',review:'requested'},{id:2,number:8,repo:'example/tiny-agent',title:'示例：为 NAS 增加独立历史曲线',url:'https://example.com',state:'merged',ci:'success',review:'approved'},{id:3,number:5,repo:'example/design-tokens',title:'示例：统一主题与高光材质',url:'https://example.com',state:'merged',ci:'success',review:'approved'}],releases:{'example/workspace':{tag_name:'v4.0.0',html_url:'https://example.com',published_at:new Date().toISOString()}}});
 const dates=[day(),day(-1),day(-2)];
 const newsFor=date=>source({date,dates,source:'https://news.example.com',items:Array.from({length:12},(_,i)=>({title:['示例：更清晰的交互与信息组织','示例：开源工具与个人工作流','示例：从研究到实用的智能应用','示例：本周值得阅读的技术文章'][i%4],category:['产品设计','开源工具','研究前沿'][i%3],source:'示例日报',published:date,url:'https://example.com/article/'+i}))});
 const calendar={events,sources:[{id:'demo',name:'示例课表',...source(null)}],timezone:'Asia/Shanghai',semester_start:new Date().getUTCFullYear()+'-08-31',semester_weeks:20};
 const weather={...source({city:'南京',temperature:21,condition:'多云',condition_period:'今日',high:24,low:16,humidity:62,wind_speed:2.4,wind_direction:'东风',source:'虚构天气示例',observed_at:new Date().toISOString()}),location:{name:'南京'}};
 let config={username:'demo',timezone:'Asia/Shanghai',semester_start:calendar.semester_start,semester_weeks:20,entries,services:services.items.map(({id,name,url})=>({id,name,url,expected:[200]})),calendars:[{id:'demo',name:'示例课表',configured:true,host:'calendar.example.com'}],github_user:'example',github_token_set:false,news_url:'https://news.example.com',pinned_repos:[],weather_location:{station_id:'58238',name:'南京'},retention:{raw_days:1,history_days:30,event_days:90,news_days:90}};
 function stats(id){const n=nodes.find(n=>n.id===id)||nodes[0];return {cpu:{total:n.cpu,percpu:Array.from({length:n.cores},(_,i)=>n.cpu+i*2)},mem:{percent:n.mem,total:n.memory,used:n.memory*n.mem/100},swap:{total:1024**3,used:0,percent:0},system:{os:n.kind==='windows'?'Windows 11':n.kind==='nas'?'Linux NAS':'Linux',cpu_model:'Example CPU',uptime:n.uptime,cpu_cores:n.cores,hostname:'example-node',load:[.2,.3,.4]},net:{rx:n.rx,tx:n.tx,conns:{est:12,lsn:5},ifaces:[{name:'example0',rx:n.rx,tx:n.tx,total_rx:1024**3,total_tx:512*1024**2,addresses:['192.0.2.10']}]},disks:[{mount:'/',device:'Example disk',percent:n.disk,total:100*1024**3,used:n.disk*1024**3,io:{r:1024,w:2048}}],processes:[{pid:100,name:'example-service',cpu:2,memory:128*1024**2}],source:{status:'ok',updated:now}};}
 function overview(){return {node_id:'server',server_time:now,timezone:'Asia/Shanghai',nodes,stats:source(stats('server')),collector:source({}),calendar,entries:config.entries,services,github,news:newsFor(day()),weather,alerts:[]};}
 window.fetch=async(input,options={})=>{
  const url=new URL(input instanceof Request?input.url:String(input),location.href);
  if(url.origin!==location.origin||!url.pathname.startsWith('/api/'))return nativeFetch(input,options);
  const p=url.pathname,method=(options.method||'GET').toUpperCase();let body={},status=200;
  if(p==='/api/session')body={authenticated:true,csrf:'public-demo-only',username:'demo'};
  else if(p==='/api/overview')body=overview();
  else if(p==='/api/config'){if(method==='PUT'){const patch=JSON.parse(options.body||'{}');if('github_token'in patch)delete patch.github_token;config={...config,...patch};}body=config;}
  else if(p==='/api/rustdesk')body={snapshot:source({running:true,health:'healthy',image:'示例版本',online_since:now-43200,warnings:[],metrics:null,data:{registered:0,managed:0,paired:0,online:null,devices:[],devices_truncated:false,sessions:[],transfers:[]}}),points:[],start:now-86400,end:now};
  else if(p==='/api/services')body=services;
  else if(p.startsWith('/api/services/')&&p.endsWith('/history'))body={events:[],points:[]};
  else if(p==='/api/alerts')body={items:[],unread:0};
  else if(p==='/api/alerts/clear'||p.startsWith('/api/alerts/'))body={ok:true};
  else if(p==='/api/nodes')body={items:nodes};
  else if(p==='/api/stats')body=stats(url.searchParams.get('node'));
  else if(p==='/api/history')body={points:Array.from({length:144},(_,i)=>({ts:now-86400+i*600,cpu:18+Math.sin(i/6)*6,mem:49+Math.cos(i/16)*4,rx:18000+Math.sin(i/8)*10000,tx:8000,disk:34,read:2048,write:4096}))};
  else if(p==='/api/news')body=newsFor(url.searchParams.get('date')||day());
  else if(p==='/api/github')body=github;
  else if(p==='/api/calendar')body=calendar;
  else if(p==='/api/weather')body=weather;
  else if(p==='/api/weather/locations')body={items:[{name:'南京',station_id:'58238'},{name:'北京',station_id:'54511'}]};
  else if(p==='/api/credentials'){status=400;body={message:'公开演示不修改账号。请部署自己的服务端后使用。'};}
  else if(p==='/api/login'||p==='/api/logout'||p==='/api/news/sync'||p==='/api/alerts/seen')body={ok:true,csrf:'public-demo-only'};
  else {status=404;body={message:'演示未实现此接口'};}
  return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
 };
 const query=new URLSearchParams(location.search),theme=query.get('theme'),mode=query.get('mode');
 if(theme||mode){try{localStorage.setItem('chronos-studio-v4-ark-appearance',JSON.stringify({themeId:theme||'slate',mode:mode==='dark'?'dark':'light',density:'compact',effects:'standard'}));}catch{}}
})();
