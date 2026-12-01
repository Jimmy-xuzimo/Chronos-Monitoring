"""Configurable Chinese city weather. Data is fetched and cached on the server."""
import datetime as dt
import json,math,re,time,urllib.request,urllib.parse
from zoneinfo import ZoneInfo
from net import SourceError,fetch
from store import put_cache,cache

def location(cfg):return cfg.get('weather_location',{'station_id':'58238','name':'南京'})
def key(cfg):return 'weather:'+location(cfg)['station_id']
def page(station):return 'https://weather.cma.cn/web/weather/'+station+'.html'

def read_json(path):
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs):return None
    request=urllib.request.Request('https://weather.cma.cn'+path,headers={'User-Agent':'Mozilla/5.0','Referer':'https://weather.cma.cn/','Accept':'application/json'})
    with urllib.request.build_opener(NoRedirect).open(request,timeout=8) as response:
        if response.status!=200:raise SourceError(f'气象数据源返回 HTTP {response.status}')
        body=response.read(256*1024+1)
    if len(body)>256*1024:raise SourceError('气象数据源响应过大')
    return json.loads(body)

def search_locations(query):
    query=str(query).strip()
    if not 1<=len(query)<=40:raise ValueError('请输入 1—40 字的城市或区县名称')
    payload=read_json('/api/autocomplete?q='+urllib.parse.quote(query))
    if payload.get('code')!=0:raise SourceError('城市检索暂时不可用')
    rows=[];seen=set()
    for raw in payload.get('data',[]):
        parts=str(raw).split('|')
        if len(parts)>=4 and re.fullmatch('[0-9]{5}',parts[0]) and parts[3]=='中国' and query.lower() in (parts[1]+parts[2]).lower() and parts[0] not in seen:
            seen.add(parts[0]);rows.append({'station_id':parts[0],'name':parts[1]})
    return rows[:20]

def fetch_payload(station_id='58238'):
    if not re.fullmatch('[0-9]{5}',station_id):raise SourceError('气象站点无效')
    return read_json('/api/weather/view?stationid='+station_id)

def normalize(payload,now=None,station_id='58238',city='南京'):
    if payload.get('code')!=0:raise SourceError('气象数据源暂时不可用')
    data=payload['data'];loc=data['location']
    if str(loc['id'])!=station_id:raise SourceError('气象站点不匹配')
    if loc.get('path') and not str(loc['path']).startswith('中国'):raise SourceError('仅支持中国城市气象站')
    zone=ZoneInfo('Asia/Shanghai');now=now or dt.datetime.now(zone)
    observed=dt.datetime.strptime(data['lastUpdate'],'%Y/%m/%d %H:%M').replace(tzinfo=zone)
    if (now-observed).total_seconds()>7200 or (observed-now).total_seconds()>1200:raise SourceError('气象站实况已过期，保留上次结果')
    def number(value,low,high):
        try:n=float(value)
        except (ValueError,TypeError):return None
        return n if math.isfinite(n) and low<=n<=high else None
    current=data['now'];temperature=number(current.get('temperature'),-80,65)
    if temperature is None:raise SourceError('气象站温度读数无效')
    daily=data.get('daily',[]);today=next((d for d in daily if d.get('date')==now.strftime('%Y/%m/%d')),{})
    period='day' if 6<=now.hour<18 else 'night'
    return dict(city=str(loc.get('name') or city),location_path=str(loc.get('path','')),station_id=station_id,temperature=temperature,feels_like=number(current.get('feelst'),-100,80),humidity=number(current.get('humidity'),0,100),wind_direction=str(current.get('windDirection',''))[:30],wind_speed=number(current.get('windSpeed'),0,150),high=number(today.get('high'),-80,65),low=number(today.get('low'),-80,65),condition=str(today.get(period+'Text',''))[:30],condition_period='今日' if period=='day' else '今晚',condition_kind='forecast',condition_code=today.get(period+'Code'),observed_at=observed.isoformat(),source='中国气象局',source_url=page(station_id),forecast=[dict(date=d.get('date'),high=number(d.get('high'),-80,65),low=number(d.get('low'),-80,65),day=d.get('dayText'),night=d.get('nightText')) for d in daily[:7]])

def fallback_json(url):
    status,body,_=fetch(url,max_bytes=256*1024,timeout=10)
    if status!=200:raise SourceError(f'备用天气源返回 HTTP {status}')
    return json.loads(body)

def model_coordinates(selected):
    # Resolve only Chinese places with the configured name; never silently choose
    # an unrelated search hit. Keep coordinates separately from weather results.
    geo_key='weather-geo:'+selected['station_id']
    stored=cache(geo_key)['data'] or {}
    if stored.get('name')==selected['name']:return stored
    query_name=selected['name'] if re.search(r'(市|县|区)$',selected['name']) else selected['name']+'市'
    query=urllib.parse.urlencode(dict(name=query_name,count=20,language='zh',format='json'))
    payload=fallback_json('https://geocoding-api.open-meteo.com/v1/search?'+query)
    if not payload.get('results') and query_name!=selected['name']:
        query=urllib.parse.urlencode(dict(name=selected['name'],count=20,language='zh',format='json'))
        payload=fallback_json('https://geocoding-api.open-meteo.com/v1/search?'+query)
    def stem(value):return re.sub(r'(市|县|区)$','',str(value))
    rows=[r for r in payload.get('results',[]) if r.get('country_code')=='CN' and stem(r.get('name'))==stem(selected['name'])]
    old=cache('weather:'+selected['station_id'])['data'] or {}
    path=old.get('location_path','')
    matching=[r for r in rows if r.get('admin1') and r['admin1'] in path]
    if matching:rows=matching
    if not rows or len({r.get('admin1_id') for r in rows})>1:raise SourceError('备用天气源无法唯一匹配所选城市，保留上次结果')
    row=max(rows,key=lambda r:r.get('population',0))
    lat,lon=float(row['latitude']),float(row['longitude'])
    if not math.isfinite(lat+lon) or not -90<=lat<=90 or not -180<=lon<=180:raise SourceError('备用天气源地点坐标无效')
    result=dict(name=selected['name'],latitude=lat,longitude=lon)
    put_cache(geo_key,result)
    return result

def model_weather(selected,now=None):
    geo=model_coordinates(selected)
    query=urllib.parse.urlencode(dict(latitude=geo['latitude'],longitude=geo['longitude'],
        current='temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m',
        daily='weather_code,temperature_2m_max,temperature_2m_min',timezone='Asia/Shanghai',wind_speed_unit='ms',forecast_days=7))
    data=fallback_json('https://api.open-meteo.com/v1/forecast?'+query)
    if data.get('timezone')!='Asia/Shanghai':raise SourceError('备用天气源时区不匹配')
    zone=ZoneInfo('Asia/Shanghai');now=now or dt.datetime.now(zone)
    current=data['current'];observed=dt.datetime.fromisoformat(current['time']).replace(tzinfo=zone)
    if not -1200<=(now-observed).total_seconds()<=7200:raise SourceError('备用天气源数据已过期，保留上次结果')
    def number(value,low,high):
        try:n=float(value)
        except (ValueError,TypeError):return None
        return n if math.isfinite(n) and low<=n<=high else None
    temperature=number(current.get('temperature_2m'),-80,65)
    if temperature is None:raise SourceError('备用天气源温度无效')
    def condition(code):
        if code==0:return '晴'
        if code in (1,2):return '多云'
        if code==3:return '阴'
        if code in (45,48):return '雾'
        if code in (51,53,55,56,57):return '毛毛雨'
        if code in (61,63,65,66,67):return '雨'
        if code in (71,73,75,77,85,86):return '雪'
        if code in (80,81,82):return '阵雨'
        if code in (95,96,99):return '雷雨'
        return '天气'
    wind=number(current.get('wind_direction_10m'),0,360)
    direction='' if wind is None else ['北风','东北风','东风','东南风','南风','西南风','西风','西北风'][int((wind+22.5)//45)%8]
    daily=data.get('daily',{});days=daily.get('time',[])
    def at(field,i):
        values=daily.get(field,[])
        return values[i] if i<len(values) else None
    forecast=[dict(date=day.replace('-','/'),high=number(at('temperature_2m_max',i),-80,65),low=number(at('temperature_2m_min',i),-80,65),day=condition(at('weather_code',i)),night=condition(at('weather_code',i))) for i,day in enumerate(days[:7])]
    today=next((d for d in forecast if d['date']==now.strftime('%Y/%m/%d')),{})
    return dict(city=selected['name'],station_id=selected['station_id'],temperature=temperature,feels_like=number(current.get('apparent_temperature'),-100,80),humidity=number(current.get('relative_humidity_2m'),0,100),wind_direction=direction,wind_speed=number(current.get('wind_speed_10m'),0,150),high=today.get('high'),low=today.get('low'),condition=condition(current.get('weather_code')),condition_period='当前',condition_kind='model',condition_code=None,observed_at=observed.isoformat(),source='Open-Meteo · 模型估算',source_url='https://open-meteo.com/',source_license='CC BY 4.0',forecast=forecast)

def weather(cfg):
    selected=location(cfg)
    try:
        health=cache('weather-primary-health')['data'] or {}
        if time.time()>=health.get('retry_after',0):
            try:
                data=normalize(fetch_payload(selected['station_id']),station_id=selected['station_id'],city=selected['name'])
                put_cache('weather-primary-health',dict(retry_after=0))
                put_cache(key(cfg),data)
                return
            except Exception:
                # A broken upstream certificate is never bypassed. Retry later,
                # use independently validated HTTPS model data in the meantime.
                put_cache('weather-primary-health',dict(retry_after=time.time()+3600))
        put_cache(key(cfg),model_weather(selected))
    except Exception:
        put_cache(key(cfg),error='天气同步失败，保留该地点的上次结果')
        raise
