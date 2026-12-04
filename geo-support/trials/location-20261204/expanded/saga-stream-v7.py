"""Stream exact public designated parcels. Research only; never persist whole data or precise candidate coordinates."""
import os, json, time, re, hashlib, pathlib, datetime, urllib.request, urllib.parse, unicodedata, resource
import ijson
from shapely.geometry import shape, Point
from shapely.ops import transform
from pyproj import Transformer
P=pathlib.Path(__file__).parent
UA='NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked; public designated parcel research)'
CAP=1_500_000_000
CASES=[
 {'row':418,'name':'鍋島直茂誕生地','town':['本庄町大字本庄','本庄町本庄','本庄'],'parcel':'836-5','comparison_only':['836-2'],'source':'https://www.city.saga.lg.jp/site_files/file/2024/202402/p1hn2niog71pbqqa011it9g81cdg5.pdf','scope':'public designated parcel; 2024 report identifies new parcel, final register correction not assumed'},
 {'row':493,'name':'高麗人の墓碑・逆修碑','town':['金立町大字金立','金立町金立','金立'],'parcel':'3101','comparison_only':[],'source':'https://www.city.saga.lg.jp/site_files/file/2025/202508/p1j2j5f6jm48g1fqi1q2ntfhc6d4.pdf','scope':'public designated cultural property; official list address'}
]
def norm(s):return re.sub(r'\s+','',unicodedata.normalize('NFKC',str(s or ''))).replace('−','-').replace('‐','-').replace('－','-')
def request(url,timeout=35):
 return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA,'Accept-Encoding':'identity'}),timeout=timeout)
def small(url):
 with request(url) as r:
  b=r.read(8_000_001)
  if len(b)>8_000_000:raise ValueError('small data too large')
  return json.loads(b),{'url':url,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'last_modified':r.headers.get('Last-Modified')}
class HashReader:
 def __init__(self,r):
  self.r=r;self.n=0;self.h=hashlib.sha256()
 def read(self,n=-1):
  if n==0:return b''
  if n<0:n=65536
  b=self.r.read(n);self.n+=len(b);self.h.update(b)
  if self.n>CAP:raise ValueError('stream byte cap exceeded')
  return b
def year(r):
 m=re.findall(r'20(?:2[2-6])',str(r.get('name',''))+' '+str(r.get('url','')))
 return max(m) if m else '0000'
def syskey(r):
 m=re.search(r'公共座標\s*(\d+)\s*系',str(r.get('name','')))
 if m:return m.group(1)
 m=re.search(r'__(\d+)_r_',str(r.get('url','')))
 return m.group(1) if m else 'unknown'
def public_polygon(r):
 u=str(r.get('url',''));n=str(r.get('name',''))
 return u.startswith('https://www.geospatial.jp/') and (r.get('format','').lower()=='geojson' or u.lower().endswith('.geojson')) and ('筆R' in n or re.search(r'_r_20\d\d\.geojson',u,re.I)) and ('公共座標' in n or re.search(r'__\d+_r_',u))
def pvalid(v):return isinstance(v,list) and len(v)>=2 and all(isinstance(x,(int,float)) for x in v[:2]) and 122<=v[0]<=154 and 20<=v[1]<=46
def compare(geom,points):
 lon,lat=geom.representative_point().coords[0]
 epsg=32600+int((lon+180)//6)+1
 tf=Transformer.from_crs(4326,epsg,always_xy=True)
 metric=transform(tf.transform,geom)
 rp=geom.representative_point()
 out={'valid':geom.is_valid,'type':geom.geom_type,'area_m2':round(metric.area,1),'representative_point_inside':geom.covers(rp),'centroid_inside':geom.covers(geom.centroid),'candidate_point_generated':True,'comparisons':{}}
 for k,v in points.items():
  if not pvalid(v):continue
  p=Point(v[0],v[1]);mp=transform(tf.transform,p)
  out['comparisons'][k]={'inside':geom.covers(p),'distance_to_boundary_or_polygon_m':round(metric.boundary.distance(mp) if geom.covers(p) else metric.distance(mp),1),'distance_to_representative_m':round(transform(tf.transform,rp).distance(mp),1)}
 return out
start=time.monotonic()
out={'trial':'GEO-METHOD-TRIAL-20261204-v7','start_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'run_id':os.getenv('GITHUB_RUN_ID'),'scope':'two public designated cultural properties, not all parcels or all versions; private/nonpublic sites excluded','cases':CASES,'datasets':[],'results':[],'approved':False}
try:
 coords=json.loads(pathlib.Path('/tmp/geo-v7-compare.json').read_text())
 out['geocoder_status']={k:{n:{a:v for a,v in item.items() if a!='point'} for n,item in d.items()} for k,d in coords.items()}
except Exception as e:coords={};out['geocoder_error']=str(e)[:200]
# JMH fixed release, same original points as previous trial.
try:
 j,m=small('https://raw.githubusercontent.com/kazuki-netizen/jp-municipal-heritage/2303e533b4bf96d6e26d0fed7d68849e12c4be7d/data/saga.geojson')
 out['jmh_source']=m
 for c,id in [(418,'JMH-412015-0006'),(493,'JMH-412015-0071')]:
  hit=[f for f in j['features'] if f.get('properties',{}).get('jmh_id')==id]
  if len(hit)==1:coords.setdefault(str(c),{})['jmh']={'point':hit[0].get('geometry',{}).get('coordinates')}
except Exception as e:out['jmh_error']=str(e)[:200]
matches={c['row']:{n:[] for n in [c['parcel']]+c['comparison_only']} for c in CASES}
try:
 j,m=small('https://www.geospatial.jp/ckan/api/3/action/package_show?id=aigid-moj-41201')
 if not j.get('success'):raise ValueError('catalog lookup failed')
 cat=j['result'];out['catalog']={**m,'title':cat.get('title'),'license':cat.get('license_title'),'license_url':cat.get('license_url'),'resources':[{'name':r.get('name'),'format':r.get('format'),'url':r.get('url'),'size':r.get('size'),'year':year(r),'public_polygon':bool(public_polygon(r))} for r in cat.get('resources',[]) if str(r.get('url','')).startswith('https://www.geospatial.jp/')]}
 selected={}
 for r in cat.get('resources',[]):
  if not public_polygon(r):continue
  k=syskey(r)
  if k not in selected or (year(r),r.get('last_modified') or '')>(year(selected[k]),selected[k].get('last_modified') or ''):selected[k]=r
 out['selected_count']=len(selected)
 if not selected:raise ValueError('no explicit public-coordinate polygon resource')
 for k,r in sorted(selected.items()):
  rec={'name':r.get('name'),'url':r['url'],'year':year(r),'system':k,'status':'started','features':0,'town_features':{str(c['row']):0 for c in CASES},'candidate_hits':0}
  out['datasets'].append(rec);t=time.monotonic();reader=None
  try:
   with request(r['url'],60) as resp:
    reader=HashReader(resp);rec['content_length_header']=resp.headers.get('Content-Length');rec['last_modified']=resp.headers.get('Last-Modified')
    for f in ijson.items(reader,'features.item',use_float=True):
     rec['features']+=1;p=f.get('properties',{})
     if rec['features']==1:rec['property_keys']=list(p)
     town=norm(p.get('大字名'));parcel=norm(p.get('地番'))
     for c in CASES:
      if town not in {norm(n) for n in c['town']}:continue
      rec['town_features'][str(c['row'])]+=1
      if parcel not in matches[c['row']]:continue
      # No non-target geometries, owner information, or residential records are retained.
      g=f.get('geometry')
      if not isinstance(g,dict):continue
      rec['candidate_hits']+=1
      matches[c['row']][parcel].append({'resource':r['url'],'year':year(r),'metadata':{n:p.get(n) for n in ['大字名','地番','精度区分','座標値種別','座標系','測地系判別','地図名']},'geometry':g})
    # Consume any remaining bytes to produce the complete source hash.
    while reader.read(65536):pass
    rec.update(status='complete',bytes=reader.n,sha256=reader.h.hexdigest())
  except Exception as e:
   rec.update(status='failed',error=str(e)[:300],bytes=reader.n if reader else None)
  rec['seconds']=round(time.monotonic()-t,2)
  print(json.dumps({k:v for k,v in rec.items() if k not in ['property_keys']},ensure_ascii=False),flush=True)
except Exception as e:out['catalog_error']=str(e)[:300]
all_complete=bool(out['datasets']) and all(d['status']=='complete' for d in out['datasets'])
out['selected_resources_complete']=all_complete
for c in CASES:
 rr={'row':c['row'],'name':c['name'],'parcel':c['parcel'],'approved':False,'all_selected_resources_complete':all_complete,'matches':{},'status':'unresolved'}
 for pn,items in matches[c['row']].items():
  m={'count':len(items),'items':[{'resource':i['resource'],'year':i['year'],'metadata':i['metadata'],'geometry_type':i['geometry'].get('type')} for i in items]};rr['matches'][pn]=m
  if pn!=c['parcel']:continue
  if len(items)!=1:continue
  try:
   g=shape(items[0]['geometry']);x1,y1,x2,y2=g.bounds
   if g.is_empty or not g.is_valid or g.geom_type not in ['Polygon','MultiPolygon'] or not(122<=x1<=x2<=154 and 20<=y1<=y2<=46):raise ValueError('invalid polygon or coordinates outside Japan')
   pts={k:v.get('point') for k,v in coords.get(str(c['row']),{}).items() if isinstance(v,dict)}
   rr['geometry_analysis']=compare(g,pts)
   rr['status']='unique_public_designated_parcel_candidate' if all_complete else 'provisional_hit_in_incomplete_scan'
  except Exception as e:rr['geometry_error']=str(e)[:200]
 out['results'].append(rr)
out.update(end_utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),seconds=round(time.monotonic()-start,2),peak_rss_mb=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,1),note='Distances are geometric comparisons, not observed true site accuracy. No precise geometry/point exported. Only explicit public-coordinate polygon resources, newest per system; arbitrary-coordinate blocks and all historical versions not examined. Parcel identity, final designation, rights, safety, independent B review remain separate.')
(P/'saga-stream-v7-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:out[k] for k in ['selected_resources_complete','results','peak_rss_mb','seconds']},ensure_ascii=False),flush=True)
