"""Bounded public guide/source comparison: published open GeoJSON, PDF georeference metadata.
Research only; no third-party basemap extraction, photo reuse or publication."""
import json, pathlib, urllib.request, urllib.parse, datetime, hashlib, re, io, concurrent.futures, time, unicodedata
from pypdf import PdfReader
from html.parser import HTMLParser
P=pathlib.Path(__file__).parent
UA='NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked; public data verification)'
def get(u,cap=24_000_000):
 m={'url':u}
 try:
  with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=14) as r:
   b=r.read(cap+1)
   if len(b)>cap:raise ValueError('byte cap')
   m.update(http=r.status,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),final_url=r.url,content_type=r.headers.get('Content-Type'),modified=r.headers.get('Last-Modified'))
   return b,m
 except Exception as e:m['error']=str(e)[:180];return None,m
def norm(x):return re.sub(r'\s+','',unicodedata.normalize('NFKC',str(x or '')))
def valid_point(g):
 if not isinstance(g,dict) or g.get('type')!='Point':return False
 c=g.get('coordinates',[])
 return len(c)>=2 and isinstance(c[0],(int,float)) and isinstance(c[1],(int,float)) and 122<=c[0]<=154 and 20<=c[1]<=46
def inspect_geo(kind):
 u='https://opendata.takamatsu-fact.com/'+kind+'/data.geojson'
 b,m=get(u);o={'dataset':kind,'fetch':m,'matches':[]}
 if not b:return o
 try:
  j=json.loads(b);fs=j['features'];o.update(status='parsed',features=len(fs),numeric_point_features=sum(valid_point(f.get('geometry')) for f in fs),keys=list(fs[0].get('properties',{})) if fs else [])
  for f in fs:
   p=f.get('properties',{});names=[str(v) for k,v in p.items() if re.search('名称|名前|施設名|文化財名|name|title',str(k),re.I) and isinstance(v,str) and not re.search('カナ|英語|所有|管理者|担当',str(k))]
   if not names:continue
   for n in names:
    s=norm(n)
    if ('十河' in s or '十川' in s) and re.search('墓|城|館|史跡|碑',s):
     cls='target_name' if re.search('十河(?:氏|家|一存|存保)|千松丸',s) and '墓' in s else 'other_related_or_same_name'
     o['matches'].append({'name':n,'class':cls,'coordinate_present':valid_point(f.get('geometry')),'geometry_type':(f.get('geometry') or {}).get('type'),'approved':False})
  o['exact_target_candidates']=sum(x['class']=='target_name' for x in o['matches'])
 except Exception as e:o['error']=str(e)[:200]
 return o
pdfs=[
 {'row':484,'label':'山梨城マップ韮崎','url':'https://www.pref.yamanashi.jp/documents/99115/yamanashishiromapura1-5.pdf','aliases':['大坪古戦場','大坪古戦場跡']},
 {'row':326,'label':'埼玉県本庄宿散策ガイド','url':'https://www.pref.saitama.lg.jp/documents/80043/honjojuku2.pdf','aliases':['神流川合戦古戦場','神流川古戦場']},
 {'row':351,'label':'大川市歴史文化資料','url':'https://www.city.okawa.lg.jp/s065/010/010/020/zenbun.pdf','aliases':['三太夫地蔵','八院合戦']},
 {'row':556,'label':'大仙市文化財マップ','url':'https://www.city.daisen.lg.jp/uploads/contents/archive_0000001724_00/r3_bunkazaimap.pdf','aliases':['唐松城跡','唐松城']},
 {'row':558,'label':'勝瑞周辺の史跡・みどころ','url':'https://aizumi-shouzui.sakura.ne.jp/iseki/pdf/aizumi-shuuhen.pdf','aliases':['中富川合戦場','犬伏左近']},
 {'row':574,'label':'高松市十河城跡探訪資料','url':'https://www.city.takamatsu.kagawa.jp/kurashi/kosodate/bunka/bunkazai/furusato/kako.files/h2605furutan.pdf','aliases':['十河氏の墓所','十河氏墓所','十河家の墓所','千松丸']}
]
def inspect_pdf(c):
 o={**c};b,m=get(c['url'],35_000_000);o['fetch']=m
 if not b:return o
 try:
  if not b.startswith(b'%PDF'):raise ValueError('not PDF')
  r=PdfReader(io.BytesIO(b),strict=False)
  o.update(status='parsed',pages=len(r.pages),geo_metadata_pages=[],target_text_pages=[],page_text_errors=0)
  # GeoPDF may use ISO 32000 viewport /Measure /GEO or OGC /LGIDict.
  for i,p in enumerate(r.pages):
   geo=[]
   if p.get('/LGIDict') is not None:geo.append('LGIDict')
   vp=p.get('/VP')
   if vp is not None:
    try:
     v=vp.get_object()
     for x in (v if isinstance(v,list) else [v]):
      a=x.get_object();measure=a.get('/Measure')
      if measure is not None:
       d=measure.get_object()
       if str(d.get('/Subtype'))=='/GEO' or any(k in d for k in ['/GPTS','/GCS','/LPTS']):geo.append('geospatial_viewport')
    except Exception:geo.append('viewport_parse_error')
   if geo:o['geo_metadata_pages'].append({'page':i+1,'types':geo})
   try:
    t=norm(p.extract_text() or '')
    matches=[x for x in c['aliases'] if norm(x) in t]
    if matches:o['target_text_pages'].append({'page':i+1,'aliases':matches})
   except Exception:o['page_text_errors']+=1
  # No coordinates extracted even if georeference found; source rights & map symbol semantics first.
 except Exception as e:o['error']=str(e)[:200]
 return o
out={'trial':'GEO-METHOD-TRIAL-20261204-v10','start_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'seven fixed public-information-point sites; 6 public PDF source metadata tests plus four Takamatsu city open GeoJSON categories; Hida tourism HTML used as source only','approved':False}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
 out['takamatsu_geojson']=list(ex.map(inspect_geo,['cemetery','tourist_facilities','folklore_facility','cultural_property']))
 out['pdf_metadata']=list(ex.map(inspect_pdf,pdfs))
out['summary']={'geojson_attempted':4,'geojson_parsed':sum(x.get('status')=='parsed' for x in out['takamatsu_geojson']),'geojson_features':sum(x.get('features',0) for x in out['takamatsu_geojson']),'geojson_target_name_hits':sum(x.get('exact_target_candidates',0) for x in out['takamatsu_geojson']),'pdf_attempted':len(pdfs),'pdf_parsed':sum(x.get('status')=='parsed' for x in out['pdf_metadata']),'pdf_pages_parsed':sum(x.get('pages',0) for x in out['pdf_metadata']),'pdf_geospatial_metadata_files':sum(bool(x.get('geo_metadata_pages')) for x in out['pdf_metadata']),'pdf_target_text_files':sum(bool(x.get('target_text_pages')) for x in out['pdf_metadata'])}
out.update(end_utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),note='PDF geospatial metadata absence is not absence of mapped information; some PDFs have outline/raster-only text or third-party maps. Do not derive coordinates from restricted maps. Akita KML guide links identified but public service suspended Nov 20, 2026, no additional bulk requests. No coordinate or unrelated personal record exported.')
(P/'public-guide-v10-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out['summary'],ensure_ascii=False),flush=True)
