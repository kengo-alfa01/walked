"""Retry Iwate DBF decoding and verify the actual Kumamoto title; no coordinate export."""
import json,io,zipfile,pathlib,hashlib,urllib.request,unicodedata,re,datetime
import shapefile
from pyproj import CRS,Transformer
from shapely.geometry import shape
from shapely.ops import transform
P=pathlib.Path(__file__).parent
def get(url):
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked)'}),timeout=30) as r:
  b=r.read(60_000_001)
  if len(b)>60_000_000:raise ValueError('byte limit')
  return b,{'url':url,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
def norm(v):return re.sub(r'\s+','',unicodedata.normalize('NFKC',str(v or ''))).replace('城址','城跡')
def geo(g,crs):
 if not crs:return {'status':'unknown_crs'}
 try:
  p=transform(Transformer.from_crs(crs,4326,always_xy=True).transform,shape(g))
  x1,y1,x2,y2=p.bounds
  if p.is_empty or not p.is_valid or not(122<=x1<=x2<=154 and 20<=y1<=y2<=46):return {'status':'invalid'}
  pt=p.representative_point();x,y=pt.coords[0]
  q={'status':'representative_generated','geometry_type':p.geom_type,'inside':p.covers(pt)}
  if p.geom_type in ('Polygon','MultiPolygon'):
   q['area_m2']=round(transform(Transformer.from_crs(4326,32600+int((x+180)//6)+1,always_xy=True).transform,p).area,1)
  return q
 except Exception as e:return {'status':'failed','error':str(e)[:180]}
out={'trial':'GEO-METHOD-TRIAL-v11.1','start':datetime.datetime.now(datetime.timezone.utc).isoformat(),'iwate':{},'kumamoto':{},'approved':False}
try:
 b,m=get('https://www.pref.iwate.jp/_res/projects/default_project/_page_/001/006/815/20260331.zip');z=zipfile.ZipFile(io.BytesIO(b))
 out['iwate']={**m,'layers':[]}
 for n in z.namelist():
  if not n.lower().endswith('.shp'):continue
  idx={s.lower():s for s in z.namelist()};base=n[:-4]
  def mem(ext):
   n2=idx.get((base+ext).lower());return z.read(n2) if n2 else None
  if not mem('.dbf'):continue
  prj=mem('.prj');crs=CRS.from_wkt(prj.decode('ascii','replace')) if prj else None
  cpg=mem('.cpg');layer={'layer':n,'cpg':cpg.decode('ascii','replace') if cpg else None,'crs':crs.to_string() if crs else None,'attempts':[]};out['iwate']['layers'].append(layer)
  for enc in ['cp932','shift_jis','utf-8']:
   try:
    # Preserve bad-byte evidence instead of silently dropping the whole dataset.
    reader=shapefile.Reader(shp=io.BytesIO(mem('.shp')),shx=io.BytesIO(mem('.shx')) if mem('.shx') else None,dbf=io.BytesIO(mem('.dbf')),encoding=enc,encodingErrors='replace')
    fields=[f[0] for f in reader.fields[1:]]
    records=0;bad=0;hits=[]
    for rec in reader.iterShapeRecords():
     records+=1;vals=[norm(x) for x in rec.record];bad+=sum('\ufffd' in x for x in vals)
     for name,aliases,city in [('大名館跡',['大名館','大名館跡','大名館遺跡'],'九戸村'),('姉帯城跡',['姉帯城','姉帯城跡','姉帯城遺跡'],'一戸町')]:
      names=[x for x in vals if any(a==x or a in x for a in aliases)]
      if names:hits.append({'target':name,'matched_text':[x[:100] for x in names if '\ufffd' not in x][:3],'city_text_match':any(city in x for x in vals),'geometry':geo(rec.shape.__geo_interface__,crs)})
    layer['attempts'].append({'encoding':enc,'records':records,'replacement_cells':bad,'fields':fields,'hits':hits})
    if enc=='cp932' and hits and bad==0:break
   except Exception as e:layer['attempts'].append({'encoding':enc,'error':str(e)[:180]})
except Exception as e:out['iwate']['error']=str(e)[:200]
try:
 b,m=get('https://datacatalogportal.dlp-kumamoto.jp/ckan/dataset/33b90dcc-322f-4678-86b1-e14b48e7ac1b/resource/ba7d3a80-1f41-44b6-98f8-24c1cc5bc818/download/r80116.geojson')
 j=json.loads(b);out['kumamoto']={**m,'records':len(j['features']),'crs':j.get('crs'),'hits':[]}
 for f in j['features']:
  p=f.get('properties',{});title=str(p.get('title',''))
  text_fields=[k for k,v in p.items() if isinstance(v,str) and ('獺野原合戦' in norm(v) or '獺野原横穴群' in norm(v))]
  if not text_fields:continue
  out['kumamoto']['hits'].append({'title':title[:120],'content_id':p.get('content_id'),'match_fields':text_fields,'municipality_text_match':any('多良木町' in str(v) for v in p.values()),'geometry':geo(f.get('geometry'),CRS.from_user_input((j.get('crs') or {}).get('properties',{}).get('name','OGC:CRS84'))),'approved':False})
except Exception as e:out['kumamoto']['error']=str(e)[:200]
out['end']=datetime.datetime.now(datetime.timezone.utc).isoformat()
(P/'archaeology-v11-recheck-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out,ensure_ascii=False),flush=True)
