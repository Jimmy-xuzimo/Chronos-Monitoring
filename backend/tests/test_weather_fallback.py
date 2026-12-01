import datetime as dt
import pytest
from unittest.mock import patch
from zoneinfo import ZoneInfo
import weather
from net import SourceError
from store import cache,put_cache

NOW=dt.datetime(2026,11,19,20,30,tzinfo=ZoneInfo('Asia/Shanghai'))
SELECTED={'station_id':'58333','name':'芜湖'}
GEO={'results':[{'name':'芜湖市','country_code':'CN','latitude':31.35,'longitude':118.43,'admin1':'安徽','admin1_id':1,'population':1598165}]}
def model():
    return {'timezone':'Asia/Shanghai','current':{'time':'2026-11-19T20:15','temperature_2m':8.2,'apparent_temperature':3.8,'relative_humidity_2m':51,'weather_code':0,'wind_speed_10m':3.9,'wind_direction_10m':293},'daily':{'time':['2026-11-19'],'weather_code':[3],'temperature_2m_max':[13],'temperature_2m_min':[4.7]}}
def response(url):return GEO if 'geocoding' in url else model()

def test_model_data_keeps_location_and_is_distinct_from_station_observation():
    with patch('weather.fallback_json',side_effect=response):r=weather.model_weather(SELECTED,NOW)
    assert r['city']=='芜湖' and r['station_id']=='58333'
    assert r['condition_kind']=='model' and r['source']=='Open-Meteo · 模型估算'
    assert r['temperature']==8.2 and r['wind_direction']=='西北风' and r['condition']=='晴'
    assert r['forecast'][0]['high']==13 and r['high']==13
    assert r['source_license']=='CC BY 4.0'

def test_model_rejects_stale_or_invalid_temperature():
    for time,temp in [('2026-11-18T20:15',8.2),('2026-11-19T20:15',99999)]:
        d=model();d['current']['time']=time;d['current']['temperature_2m']=temp
        with patch('weather.fallback_json',return_value=d),patch('weather.model_coordinates',return_value={'latitude':31.35,'longitude':118.43}):
            with pytest.raises(SourceError):weather.model_weather(SELECTED,NOW)

def test_geo_rejects_foreign_or_ambiguous_results():
    for rows in [[{'name':'测试城','country_code':'US'}],[dict(GEO['results'][0],name='测试城',admin1_id=1),dict(GEO['results'][0],name='测试城',admin1_id=2)]]:
        with patch('weather.fallback_json',return_value={'results':rows}):
            with pytest.raises(SourceError):weather.model_coordinates({'station_id':'99999','name':'测试城'})

def test_certificate_failure_uses_fallback_without_disabling_tls():
    from urllib.error import URLError
    put_cache('weather-primary-health',{'retry_after':0})
    with patch('weather.fetch_payload',side_effect=URLError('CERTIFICATE_VERIFY_FAILED')) as primary,patch('weather.model_weather',return_value={'temperature':8.2,'condition_kind':'model'}) as fallback:
        weather.weather({'weather_location':SELECTED});weather.weather({'weather_location':SELECTED})
    assert primary.call_count==1 and fallback.call_count==2
    assert cache('weather:58333')['error'] is None

def test_all_sources_failure_retains_previous_weather():
    put_cache('weather:58333',{'temperature':6})
    put_cache('weather-primary-health',{'retry_after':0})
    with patch('weather.fetch_payload',side_effect=SourceError('station failed')),patch('weather.model_weather',side_effect=SourceError('model failed')):
        with pytest.raises(SourceError):weather.weather({'weather_location':SELECTED})
    assert cache('weather:58333')['data']['temperature']==6 and cache('weather:58333')['error']
