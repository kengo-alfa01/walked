"""Public archaeology GIS research. Match only fixed cohort and fixed-lot controls.
No precise geometries/coordinates or unrelated records are saved."""
import json,io,csv,re,zipfile,pathlib,datetime,hashlib,unicodedata,urllib.request,urllib.parse,concurrent.futures,os
from html.parser import HTMLParser
import shapefile
from shapely.geometry import shape
from shapely.ops import transform
from pyproj import CRS,Transformer
P=pathlib.Path(__file__).parent
UA='NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked)'
def get(u,cap=90_000_000):
 m={'url':u}
 try:
  with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=25) as r:
   b=r.read(cap+1)
   if len(b)>cap:raise ValueError('byte cap exceeded')
   m.update(http=r.status,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),final_url=r.url,modified=r.headers.get('Last-Modified'))
   return b,m
 except Exception as e:m['error']=str(e)[:200];return None,m
def norm(x):return re.sub(r'[\s　・･（）()]','',unicodedata.normalize('NFKC',str(x or ''))).replace('城址','城跡')
def decoding(b):
 for enc in ('utf-8-sig','cp932'):
  try:return b.decode(enc),enc
  except UnicodeDecodeError:pass
 return b.decode('utf-8','replace'),'utf-8-replace'
class Links(HTMLParser):
 def __init__(self):super().__init__();self.links=[];self.a=None
 def handle_starttag(self,t,a):
  if t=='a':self.a=[dict(a).get('href',''),'']
 def handle_data(self,d):
  if self.a:self.a[1]+=d
 def handle_endtag(self,t):
  if t=='a' and self.a:self.links.append(self.a);self.a=None
configs=[
 {'pref':'岩手県','portal':'https://www.pref.iwate.jp/kyouikubunka/bunka/bunkazai/1006815.html','kind':'zip','license':'CC BY 4.0','targets':[{'row':398,'name':'大名館跡','city':'九戸村','aliases':['大名館跡','大名館','大名館遺跡'],'control':True},{'row':399,'name':'姉帯城跡','city':'一戸町','aliases':['姉帯城跡','姉帯城','姉帯城遺跡'],'control':True}]},
 {'pref':'宮城県','portal':'https://www.pref.miyagi.jp/site/maizou/bunkazaimap.html','kind':'zip','license':'CC BY 4.0','targets':[{'row':363,'name':'大雄寺・伊達成実霊屋','city':'亘理町','aliases':['大雄寺','伊達成実霊屋','亘理伊達家墓所','伊達成実公霊屋'],'control':True}]},
 {'pref':'熊本県','portal':'https://datacatalogportal.dlp-kumamoto.jp/ckan/dataset/430005_ruins','api':'https://datacatalogportal.dlp-kumamoto.jp/ckan/api/3/action/package_show?id=430005_ruins','kind':'geojson','license':'CC BY (catalog)','targets':[{'row':547,'name':'獺野原古戦場','city':'多良木町','aliases':['獺野原古戦場','獺野原合戦跡','獺野原合戦'],'related':['獺野原横穴群','獺野原横穴','獺野原遺跡','獺野原'],'control':False}]},
 {'pref':'岐阜県','portal':'https://gifu-opendata.pref.gifu.lg.jp/dataset/c11148-005','api':'https://gifu-opendata.pref.gifu.lg.jp/api/3/action/package_show?id=c11148-005','kind':'csv','license':'CC BY 2.0','targets':[{'row':594,'name':'八日町合戦伝承地','city':'高山市','aliases':['八日町古戦場','八日町合戦跡','八日町合戦'],'related':['八日町遺跡','八日町城跡','梨打城跡'],'control':False},{'row':595,'name':'江馬輝盛の墓','city':'高山市','aliases':['江馬輝盛の墓','江馬輝盛墓','江馬輝盛墓碑'],'control':False}]}
]
def matches(p,targets):
 # Only scalar values; same-name matches must be checked against municipal identity.
 vals=[norm(v) for v in p.values() if isinstance(v,(str,int))]
 result=[]
 for t in targets:
  ex=[a for a in t['aliases'] if norm(a) in vals]
  rel=[a for a in t.get('related',[]) if norm(a) in vals]
  broad=[a for a in t['aliases'] if any(norm(a) in v for v in vals)]
  if not(ex or rel or broad):continue
  city=any(norm(t['city']) in v for v in vals)
  result.append({'row':t['row'],'name':t['name'],'kind':'exact' if ex else 'related' if rel else 'substring','matched_aliases':ex or rel or broad,'municipality_text_match':city,'control':t['control'],'attributes':{str(k):str(v)[:100] for k,v in p.items() if isinstance(v,(str,int)) and re.search(r'遺跡名|文化財名|名称|市町村|自治体|時代|種別|遺跡番号|文化財番号|^name$|^city$|^type$|^period$|^id$',str(k),re.I) and not re.search('所有|管理|住所|所在地',str(k))},'approved':False})
 return result
def geom_test(g,crs):
 try:
  if not crs:return {'status':'missing_crs'}
  gg=shape(g)
  if gg.is_empty or not gg.is_valid:return {'status':'invalid_geometry'}
  g2=transform(Transformer.from_crs(crs,4326,always_xy=True).transform,gg)
  x1,y1,x2,y2=g2.bounds
  if not(122<=x1<=x2<=154 and 20<=y1<=y2<=46):return {'status':'outside_japan'}
  pt=g2.representative_point();lon,lat=pt.coords[0]
  info={'status':'representative_generated','type':g2.geom_type,'inside':g2.covers(pt)}
  if g2.geom_type in ('Polygon','MultiPolygon'):
   utm=32600+int((lon+180)//6)+1;metric=transform(Transformer.from_crs(4326,utm,always_xy=True).transform,g2)
   info.update(area_m2=round(metric.area,1),centroid_inside=g2.covers(g2.centroid))
  return info
 except Exception as e:return {'status':'error','reason':str(e)[:180]}
def zip_read(b,targets):
 z=zipfile.ZipFile(io.BytesIO(b));names=z.namelist();out=[]
 for fn in names:
  if not fn.lower().endswith('.shp'):continue
  base=fn[:-4];idx={n.lower():n for n in names}
  def member(s):
   n=idx.get((base+s).lower());return z.read(n) if n else None
  if not member('.dbf'):continue
  prj=member('.prj');crs=None
  try:crs=CRS.from_wkt(decoding(prj)[0]) if prj else None
  except Exception:pass
  cpg=member('.cpg')
  encs=[]
  if cpg:
   e=cpg.decode('ascii','ignore').strip();encs.append({'932':'cp932','65001':'utf-8'}.get(e,e))
  encs+=['cp932','utf-8']
  info={'layer':fn,'crs':crs.to_string() if crs else None,'matches':[]}
  for enc in dict.fromkeys(encs):
   try:
    shx=member('.shx');r=shapefile.Reader(shp=io.BytesIO(member('.shp')),dbf=io.BytesIO(member('.dbf')),shx=io.BytesIO(shx) if shx else None,encoding=enc)
    hit=[];n=0;cols=[f[0] for f in r.fields[1:]]
    for sr in r.iterShapeRecords():
     n+=1;p=dict(zip(cols,sr.record))
     for m in matches(p,targets):
      m['geometry']=geom_test(sr.shape.__geo_interface__,crs);hit.append(m)
    info.update(status='parsed',encoding=enc,records=n,fields=cols,matches=hit);break
   except Exception as e:info['error']=str(e)[:180]
  out.append(info)
 return out
def geo_read(b,targets):
 j=json.loads(b);fs=j['features'];crs=CRS.from_epsg(4326);declared=j.get('crs')
 if declared:
  try:crs=CRS.from_user_input(declared['properties']['name'])
  except Exception:crs=None
 out={'status':'parsed','records':len(fs),'crs':crs.to_string() if crs else None,'declared_crs':declared,'fields':list(fs[0]['properties']) if fs else [],'matches':[]}
 for f in fs:
  for m in matches(f.get('properties',{}),targets):
   m['geometry']=geom_test(f.get('geometry'),crs);out['matches'].append(m)
 return [out]
def csv_read(b,targets):
 t,enc=decoding(b);rr=csv.DictReader(io.StringIO(t));cols=rr.fieldnames or [];n=0;hits=[]
 for row in rr:
  n+=1
  for m in matches(row,targets):
   lat=[v for k,v in row.items() if k and re.search(r'緯度|^lat',k,re.I)]
   lon=[v for k,v in row.items() if k and re.search(r'経度|^lon|^lng',k,re.I)]
   try:ok=20<=float(lat[0])<=46 and 122<=float(lon[0])<=154
   except Exception:ok=False
   m['numeric_coordinate_present']=ok;hits.append(m)
 return [{'status':'parsed','records':n,'encoding':enc,'fields':cols,'matches':hits}]
def one(c):
 o={**c,'files':[]};b,m=get(c['portal'],4_000_000);o['portal_fetch']=m;resources=[]
 if c.get('api'):
  a,am=get(c['api'],4_000_000);o['api_fetch']=am
  if a:
   try:
    j=json.loads(a)['result'];o['catalog_license']=j.get('license_title');o['catalog_modified']=j.get('metadata_modified')
    for r in j.get('resources',[]):
     u=r.get('url','');f=str(r.get('format','')).lower()
     if u.startswith('https://') and (f==c['kind'] or u.lower().endswith('.'+c['kind'])):resources.append({'url':u,'name':r.get('name'),'modified':r.get('last_modified')})
   except Exception as e:o['api_error']=str(e)[:160]
 elif b:
  l=Links();l.feed(decoding(b)[0])
  for href,label in l.links:
   if not href.lower().split('?')[0].endswith('.zip'):continue
   if 'シェープ' not in label and 'shapefile' not in label.lower() and '遺跡地図' not in label:continue
   u=urllib.parse.urljoin(m.get('final_url',c['portal']),href)
   if u.startswith('https://') and u not in [r['url'] for r in resources]:resources.append({'url':u,'name':label.strip()[:150]})
 o['discovered_resources']=resources
 for r in resources[:5]:
  b,m=get(r['url']);f={**r,'fetch':m,'layers':[]};o['files'].append(f)
  if not b:continue
  try:f['layers']={'zip':zip_read,'geojson':geo_read,'csv':csv_read}[c['kind']](b,c['targets'])
  except Exception as e:f['error']=str(e)[:200]
 return o
start=datetime.datetime.now(datetime.timezone.utc).isoformat()
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:results=list(ex.map(one,configs))
out={'trial':'GEO-METHOD-TRIAL-20261204-v11','run_id':os.getenv('GITHUB_RUN_ID'),'start_utc':start,'end_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'3 formerly unset fixed-32 targets and 3 supplementary fixed-lot controls; no production or source-sheet writes','prefectures':results,'approved':False,'note':'No matching is not absence of all archaeological records. A polygon is archaeological coverage, not a historical event point or safe public access. No precise coordinates saved; related or substring matches not treated as exact.'}
(P/'archaeology-v11-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps([{'pref':r['pref'],'files':len(r['files']),'layers':sum(len(f['layers']) for f in r['files']),'records':sum(l.get('records',0) for f in r['files'] for l in f['layers']),'hits':sum(len(l.get('matches',[])) for f in r['files'] for l in f['layers'])} for r in results],ensure_ascii=False),flush=True)
