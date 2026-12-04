"""Compare all publicly catalogued converted parcel years for the public Ema grave.
Research only; no raw private parcels, no owner info, no coordinate/shape export."""
import json, pathlib, os, datetime, time, re, hashlib, unicodedata, resource, urllib.request, urllib.parse, collections, io
from html.parser import HTMLParser
import ijson
from shapely.geometry import shape
from shapely.ops import transform
from pyproj import Transformer
from PIL import Image, ExifTags
P=pathlib.Path(__file__).parent
UA='NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked; public cultural site verification)'
def norm(x):
 return re.sub(r'\s+','',unicodedata.normalize('NFKC',str(x or ''))).replace('−','-').replace('‐','-').replace('－','-')
def req(u,timeout=40):
 return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA,'Accept-Encoding':'identity'}),timeout=timeout)
def small(u,cap=12_000_000):
 with req(u) as r:
  b=r.read(cap+1)
  if len(b)>cap:raise ValueError('size cap exceeded')
  return b,{'url':u,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'last_modified':r.headers.get('Last-Modified'),'type':r.headers.get('Content-Type')}
class Reader:
 def __init__(self,r):self.r=r;self.n=0;self.h=hashlib.sha256()
 def read(self,n=-1):
  if n==0:return b''
  if n<0:n=65536
  b=self.r.read(n);self.n+=len(b);self.h.update(b)
  if self.n>1_500_000_000:raise ValueError('byte cap')
  return b
def year(r):
 m=re.findall(r'20(?:2[2-6])',r.get('name','')+' '+r.get('url',''))
 return max(m) if m else 'unknown'
def accepted(r):
 u=r.get('url','');n=r.get('name','')
 return u.startswith('https://www.geospatial.jp/') and (r.get('format','').lower()=='geojson' or u.lower().endswith('.geojson')) and '公共座標' in n and '筆R' in n
def target_town(v):return '八日町' in norm(v)
def exact_parcel(v):return norm(v).removesuffix('番地')=='660'
def related_number(v):return bool(re.fullmatch(r'660[-の][0-9]+',norm(v)))
controls=[{'name':'飛騨国分寺塔跡','town':re.compile(r'総和町.*(?:1丁目|一丁目)$'),'parcel':'83'},{'name':'高山陣屋跡','town':re.compile(r'八軒町.*(?:1丁目|一丁目)$'),'parcel':'5'},{'name':'縄文式住居跡','town':re.compile(r'(?:国府町)?(?:大字)?村山$'),'parcel':'626-1'}]
catalog='https://www.geospatial.jp/ckan/api/3/action/package_show?id=aigid-moj-21203'
official='https://www.city.takayama.lg.jp/kurashi/1000021/1000119/1000847/1000954/1004126.html'
archive='https://hida-center.jp/dia/database/'+urllib.parse.quote('江馬輝盛の墓　高山市指定文化財')+'/'
out={'trial':'GEO-METHOD-TRIAL-20261204-v8','run_id':os.getenv('GITHUB_RUN_ID'),'start_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'public city-designated grave row595; publicly available converted public-coordinate GeoJSON all catalogued years; photo GPS metadata presence only','official_source':official,'datasets':[],'archive':{},'approved':False}
t0=time.monotonic()
try:
 b,m=small(catalog);cat=json.loads(b)['result']
 res=sorted([r for r in cat.get('resources',[]) if accepted(r)],key=lambda r:(year(r),r.get('name','')))
 out['catalog']={**m,'license':cat.get('license_title'),'license_url':cat.get('license_url'),'selected':[{'name':r.get('name'),'url':r.get('url'),'size':r.get('size'),'year':year(r)} for r in res],'selected_count':len(res)}
 for r in res:
  row={'name':r.get('name'),'url':r['url'],'year':year(r),'status':'started','features':0,'target_town_features':0,'koku_fu_town_features':0,'same_number_elsewhere':0,'target_exact_matches':[],'target_branch_count':0,'controls':{x['name']:0 for x in controls},'target_town_labels':[]}
  out['datasets'].append(row);start=time.monotonic();reader=None;labels=set()
  try:
   with req(r['url'],60) as resp:
    reader=Reader(resp);row['content_length_header']=resp.headers.get('Content-Length');row['last_modified']=resp.headers.get('Last-Modified')
    for f in ijson.items(reader,'features.item',use_float=True):
     row['features']+=1;p=f.get('properties',{});town=norm(p.get('大字名'));num=norm(p.get('地番'))
     if row['features']==1:row['property_keys']=list(p)
     if '国府町' in town:row['koku_fu_town_features']+=1
     if target_town(town):
      row['target_town_features']+=1;labels.add(town)
      if related_number(num):row['target_branch_count']+=1
      if exact_parcel(num):
       h={'metadata':{k:p.get(k) for k in ['大字名','地番','精度区分','座標値種別','座標系','測地系判別']},'geometry_type':(f.get('geometry') or {}).get('type'),'approved':False}
       try:
        g=shape(f['geometry'])
        x1,y1,x2,y2=g.bounds
        if g.is_empty or not g.is_valid or g.geom_type not in ['Polygon','MultiPolygon'] or not(122<=x1<=x2<=154 and 20<=y1<=y2<=46):raise ValueError('invalid or non-geographic polygon')
        pt=g.representative_point();lon,lat=pt.coords[0];proj=Transformer.from_crs(4326,32600+int((lon+180)//6)+1,always_xy=True)
        h.update(area_m2=round(transform(proj.transform,g).area,1),point_generated=True,point_inside=g.covers(pt))
       except Exception as e:h['error']=str(e)[:150]
       row['target_exact_matches'].append(h)
     elif exact_parcel(num):row['same_number_elsewhere']+=1
     for c in controls:
      if c['town'].search(town) and num==c['parcel']:row['controls'][c['name']]+=1
    while reader.read(65536):pass
    row.update(status='complete',bytes=reader.n,sha256=reader.h.hexdigest(),target_town_labels=sorted(labels))
  except Exception as e:row.update(status='failed',error=str(e)[:250],bytes=reader.n if reader else None)
  row['seconds']=round(time.monotonic()-start,2);print(json.dumps(row,ensure_ascii=False),flush=True)
except Exception as e:out['catalog_error']=str(e)[:250]
# Public archive images: only check GPS EXIF presence; do not persist media, GPS values, or embedded map coordinates.
class Links(HTMLParser):
 def __init__(self):super().__init__();self.items=[];self.iframes=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='a' and a.get('href'):self.items.append(a['href'])
  if tag=='img' and a.get('src'):self.items.append(a['src'])
  if tag=='iframe' and a.get('src'):self.iframes.append(a['src'])
try:
 b,m=small(archive);parser=Links();parser.feed(b.decode('utf-8','replace'))
 urls=[]
 for u in parser.items:
  u=urllib.parse.urljoin(archive,u);p=urllib.parse.urlparse(u)
  # Only archive-page linked photos from 2020/07, no logos or third-party map providers.
  if p.netloc=='hida-center.jp' and '/dia/wp-content/uploads/2020/07/' in p.path and re.search(r'\.(jpe?g)$',p.path,re.I) and not re.search(r'-\d+x\d+\.jpe?g$',p.path,re.I) and u not in urls:urls.append(u)
 out['archive']={'page':m,'public_photo_links_found':len(urls),'photo_test_limit':20,'iframe_hosts':sorted({urllib.parse.urlparse(urllib.parse.urljoin(archive,u)).netloc for u in parser.iframes}),'photos':[],'note':'metadata inspection only; photographs copyrighted; no coordinates/bytes retained; no third-party map iframe opened'}
 for u in urls[:20]:
  row={'url':u};out['archive']['photos'].append(row)
  try:
   b,m=small(u,8_000_000);im=Image.open(io.BytesIO(b));ex=im.getexif()
   gps=ex.get_ifd(ExifTags.IFD.GPSInfo) if ex else {}
   row.update(status='checked',bytes=len(b),sha256=m['sha256'],width=im.width,height=im.height,exif_present=bool(ex),gps_ifd_present=bool(gps),lat_lon_fields_present=all(k in gps for k in (1,2,3,4)),gps_field_ids=sorted(int(k) for k in gps))
   im.close()
  except Exception as e:row.update(status='failed',error=str(e)[:160])
except Exception as e:out['archive']['error']=str(e)[:250]
out['summary']={'selected':len(out['datasets']),'completed':sum(x['status']=='complete' for x in out['datasets']),'exact_matches_by_year':{x['year']:len(x['target_exact_matches']) for x in out['datasets']},'bytes_completed':sum(x.get('bytes',0) or 0 for x in out['datasets'] if x['status']=='complete'),'features_completed':sum(x['features'] for x in out['datasets'] if x['status']=='complete'),'photos_checked':sum(x.get('status')=='checked' for x in out['archive'].get('photos',[])),'photos_gps':sum(x.get('lat_lon_fields_present',False) for x in out['archive'].get('photos',[]))}
out.update(end_utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),seconds=round(time.monotonic()-t0,2),peak_rss_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,1),note='Year snapshots overlap; feature total is processing volume, not unique parcels. No match in converted public coordinates is not absence of the parcel in original XML or current register. No precise geometry, coordinates or unrelated records exported.')
(P/'takayama-v8-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out['summary'],ensure_ascii=False),flush=True)
