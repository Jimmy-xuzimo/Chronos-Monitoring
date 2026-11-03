"""fnOS/Linux host sampler. Read-only host mounts, outbound HTTPS, no dependencies."""
import datetime as dt
import json
import os
from pathlib import Path
import time
import urllib.request
from urllib.parse import urlsplit

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

class Sampler:
    def __init__(self,root='/host'):
        self.root=Path(root);self.proc=self.root/'proc';self.previous=None
    def read(self,name):return (self.proc/name).read_text()
    def collect(self):
        now=time.time();previous=self.previous;duration=max(.1,now-previous['time']) if previous else 1
        cpus={}
        for line in self.read('stat').splitlines():
            key,*raw=line.split()
            if key.startswith('cpu'):
                values=list(map(int,raw[:8]));cpus[key]=(sum(values),values[3]+(values[4] if len(values)>4 else 0))
        def cpu(key):
            old=previous['cpus'].get(key) if previous else None
            if not old:return 0
            total=cpus[key][0]-old[0];idle=cpus[key][1]-old[1]
            return round(max(0,min(100,100*(total-idle)/total)),1) if total>0 else 0
        memory={line.split(':')[0]:int(line.split()[1])*1024 for line in self.read('meminfo').splitlines() if ':' in line}
        total=memory['MemTotal'];available=memory.get('MemAvailable',memory['MemFree']);swap=memory['SwapTotal'];swap_used=swap-memory['SwapFree']
        # /proc/1/net belongs to host PID 1, unlike /proc/net (the container namespace).
        network={};interfaces=[]
        for line in self.read('1/net/dev').splitlines()[2:]:
            name,raw=line.split(':',1);name=name.strip();v=list(map(int,raw.split()))
            if name=='lo':continue
            network[name]=(v[0],v[8]);old=previous['network'].get(name) if previous else None
            interfaces.append(dict(name=name,addresses=[],rx=max(0,(v[0]-old[0])/duration) if old else 0,tx=max(0,(v[8]-old[1])/duration) if old else 0,total_rx=v[0],total_tx=v[8]))
        diskio={}
        for line in self.read('diskstats').splitlines():
            v=line.split()
            if len(v)>=14:diskio[(int(v[0]),int(v[1]))]=(int(v[5])*512,int(v[9])*512)
        disks=[]
        for mount in os.environ.get('PANEL_NAS_VOLUMES','/vol1').split(','):
            path=self.root/mount.lstrip('/')
            if not path.is_dir():continue
            usage=os.statvfs(path);dev=os.stat(path).st_dev;key=(os.major(dev),os.minor(dev));counters=diskio.get(key,(0,0));old=previous['diskio'].get(key) if previous else None
            capacity=usage.f_blocks*usage.f_frsize;used=(usage.f_blocks-usage.f_bfree)*usage.f_frsize
            disks.append(dict(mount=mount,device='%s:%s'%key,total=capacity,used=used,percent=round(used/capacity*100,1) if capacity else 0,io=dict(r=max(0,(counters[0]-old[0])/duration) if old else 0,w=max(0,(counters[1]-old[1])/duration) if old else 0)))
        processes=[];proc_ticks={};hz=os.sysconf('SC_CLK_TCK');page=os.sysconf('SC_PAGE_SIZE')
        for entry in self.proc.iterdir():
            if not entry.name.isdigit():continue
            try:
                stat=(entry/'stat').read_text();end=stat.rfind(')');v=stat[end+2:].split();identity=(entry.name,v[19]);ticks=int(v[11])+int(v[12]);proc_ticks[identity]=ticks
                old=previous['proc_ticks'].get(identity) if previous else None
                processes.append(dict(pid=int(entry.name),name=stat[stat.index('(')+1:end],cpu=round(max(0,(ticks-old)/hz/duration*100),1) if old is not None else 0,memory=max(0,int(v[21])*page)))
            except (OSError,ValueError,IndexError):continue
        connections=dict(est=None,lsn=None)
        try:
            states=[]
            for name in ['1/net/tcp','1/net/tcp6']:states.extend(line.split()[3] for line in self.read(name).splitlines()[1:])
            connections=dict(est=states.count('01'),lsn=states.count('0A'))
        except OSError:pass
        uptime=float(self.read('uptime').split()[0]);model=next((line.split(':',1)[1].strip() for line in self.read('cpuinfo').splitlines() if line.startswith('model name')),'Linux CPU')
        self.previous=dict(time=now,cpus=cpus,network=network,diskio=diskio,proc_ticks=proc_ticks)
        return dict(cpu=dict(total=cpu('cpu'),percpu=[cpu(k) for k in sorted(cpus) if k!='cpu']),mem=dict(total=total,available=available,used=total-available,percent=round((total-available)/total*100,1)),swap=dict(total=swap,used=swap_used,percent=round(swap_used/swap*100,1) if swap else 0),net={**{k:sum(i[k] for i in interfaces) for k in ['rx','tx','total_rx','total_tx']},'ifaces':interfaces,'conns':connections},disks=disks,processes=sorted(processes,key=lambda p:(-p['cpu'],-p['memory']))[:12],system=dict(os='fnOS / Linux',hostname=(self.root/'hostname').read_text().strip(),cpu_model=model,kernel=self.read('sys/kernel/osrelease').strip(),cpu_cores=len(cpus)-1,procs=len(processes),uptime=int(uptime),load=list(map(float,self.read('loadavg').split()[:3])),boot_time=dt.datetime.fromtimestamp(now-uptime,dt.timezone.utc).isoformat(),server_time=dt.datetime.now(dt.timezone.utc).isoformat()),sampled_at=now)

def main():
    server=os.environ['PANEL_SERVER'].rstrip('/');token=os.environ['PANEL_AGENT_TOKEN']
    uri=urlsplit(server)
    if uri.scheme!='https' or not uri.hostname or uri.username or uri.password or uri.path or uri.query or uri.fragment:raise ValueError('HTTPS origin required')
    sampler=Sampler();opener=urllib.request.build_opener(NoRedirect)
    sampler.collect();time.sleep(1)
    while True:
        start=time.monotonic()
        try:
            body=json.dumps(sampler.collect(),allow_nan=False).encode()
            req=urllib.request.Request(server+'/api/agent/report',data=body,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},method='POST')
            with opener.open(req,timeout=10) as response:
                if response.status!=200:raise RuntimeError('Report rejected')
            print('Report accepted',flush=True)
        except Exception as error:print('Report failed: '+type(error).__name__,flush=True)
        time.sleep(max(1,10-(time.monotonic()-start)))
if __name__=='__main__':main()
