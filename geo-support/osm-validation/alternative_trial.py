"""OSM bounded alternative endpoint trial for public cultural destinations.
No location queries for private residences, no persistent raw API response, no adoption.
Only named public-site candidates; keep ODbL derived research data separate."""
import datetime as dt, hashlib, json, math, os, pathlib, time, urllib.parse, urllib.request, re
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import polygonize, unary_union
OUT=pathlib.Path("geo-support/osm-validation")
OUT.mkdir(exist_ok=True)
ENDPOINT="https://overpass.private.coffee/api/interpreter"
UA="NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked; bounded public cultural site research)"
LICENSE="https://opendatacommons.org/licenses/odbl/1-0/"
SITES=[
{"key":"yoshinobu","name":"徳川慶喜の墓","anchor":[35.723588,139.771950],"radius":600,"pattern":"徳川慶喜|Tokugawa Yoshinobu|Yoshinobu Tokugawa","source":"https://t-navi.city.taito.lg.jp/spot/1282"},
{"key":"unshoji","name":"運正寺","anchor":[36.060102994,136.209263861],"radius":500,"pattern":"運正寺|Unshoji|Unshōji","source":"https://otera.jodo.or.jp/temple/27-010/"},
{"key":"sekigahara","name":"岐阜関ケ原古戦場記念館","anchor":[35.367093,136.465561],"radius":1000,"pattern":"関[ケヶ]原古戦場記念館|Sekigahara.*(Museum|Memorial)","source":"https://sekigahara.pref.gifu.lg.jp/guide/"}
]
def now():return dt.datetime.now(dt.timezone.utc).isoformat()
def valid(lat,lon):return all(isinstance(x,(float,int)) and not isinstance(x,bool) and math.isfinite(x) for x in (lat,lon)) and 20<=lat<=46 and 122<=lon<=154
def query(s):
 lat,lon=s["anchor"]
 return "[out:json][timeout:20][maxsize:16777216];("+''.join('nwr(around:%d,%s,%s)["%s"~"%s",i];'%(s["radius"],lat,lon,k,s["pattern"]) for k in ["name","name:ja","name:en","alt_name","official_name"])+");out geom 20;"
def distance(a,b):
 p,q=map(math.radians,a);r,s=map(math.radians,b);h=math.sin((p-r)/2)**2+math.cos(p)*math.cos(r)*math.sin((q-s)/2)**2
 return round(2*6371000*math.asin(min(1,math.sqrt(h))),1)
def line(g):
 return [(p["lon"],p["lat"]) for p in g] if isinstance(g,list) and len(g)>=2 and all(isinstance(p,dict) and valid(p.get("lat"),p.get("lon")) for p in g) else []
def point(e):
 if e["type"]=="node":
  lat,lon=e.get("lat"),e.get("lon")
  return (lat,lon,"mapped_node") if valid(lat,lon) else None
 if e["type"]=="way":
  g=line(e.get("geometry"))
  if len(g)>=4 and g[0]==g[-1]:
   p=Polygon(g)
   if not p.is_empty and p.is_valid and p.area>0:
    q=p.representative_point();return (q.y,q.x,"polygon_interior_representative")
  return None
 if e["type"]=="relation" and e.get("tags",{}).get("type")=="multipolygon":
  # Do not use bounding center or incomplete relation geometry.
  members=e.get("members",[]);outer=[];inner=[]
  for m in members:
   if m.get("type")!="way" or m.get("role") not in ("outer","inner",""):continue
   g=line(m.get("geometry"))
   if not g:return None
   (inner if m.get("role")=="inner" else outer).append(LineString(g))
  if not outer:return None
  o=unary_union(list(polygonize(unary_union(outer))))
  i=unary_union(list(polygonize(unary_union(inner)))) if inner else None
  if o.is_empty or not o.is_valid:return None
  p=o.difference(i) if i is not None else o
  if p.is_empty or not p.is_valid or p.geom_type not in ("Polygon","MultiPolygon"):return None
  q=p.representative_point()
  return q.y,q.x,"polygon_interior_representative"
 return None
def lookup(s):
 q=query(s);out={"key":s["key"],"site":s["name"],"official_context":s["source"],"endpoint":ENDPOINT,"query_sha256":hashlib.sha256(q.encode()).hexdigest(),"checked_at":now(),"approved":False,"candidates":[]}
 t=time.monotonic()
 try:
  req=urllib.request.Request(ENDPOINT,data=urllib.parse.urlencode({"data":q}).encode(),headers={"User-Agent":UA,"Content-Type":"application/x-www-form-urlencoded","Accept":"application/json"})
  with urllib.request.urlopen(req,timeout=35) as r:
   out["http"]=r.status;raw=r.read(2_000_001)
  if len(raw)>2_000_000:raise ValueError("bounded response limit")
  data=json.loads(raw);out["response_bytes"]=len(raw);out["sha256"]=hashlib.sha256(raw).hexdigest();out["timestamp_osm_base"]=data.get("osm3s",{}).get("timestamp_osm_base")
  if data.get("remark"):raise ValueError("server remark; incomplete response")
  es=data.get("elements")
  if not isinstance(es,list) or len(es)>=20:raise ValueError("missing or capped result")
  out["returned"]=len(es)
  for e in es:
   tags=e.get("tags",{});names=[str(tags.get(k,"")) for k in ["name","name:ja","name:en","alt_name","official_name"]]
   if not any(re.search(s["pattern"],n,re.I) for n in names):continue
   p=point(e)
   if not p or not valid(p[0],p[1]):continue
   # Record only evidence for named public destinations. No owner/address/editor tags.
   d=distance(s["anchor"],p[:2])
   if d>s["radius"]+100:continue
   out["candidates"].append({"osm_type":e["type"],"osm_id":e["id"],"name":next(n for n in names if n),"source_url":"https://www.openstreetmap.org/"+e["type"]+"/"+str(e["id"]),"point_kind":p[2],"latitude":p[0],"longitude":p[1],"distance_from_reference_m":d,"precision_candidate":"unreviewed" if p[2]=="mapped_node" else "approximate_only","approved":False,"license":"ODbL-1.0"})
  out["status"]="research_candidates" if out["candidates"] else "no_usable_named_geometry"
 except Exception as e:
  out["status"]="lookup_failure";out["error"]=type(e).__name__+": "+str(e)[:200]
  if hasattr(e,"code"):out["http"]=e.code
 out["seconds"]=round(time.monotonic()-t,2)
 return out
if __name__=="__main__":
 rows=[]
 for s in SITES:
  if rows:time.sleep(3)
  rows.append(lookup(s))
  print(s["key"],rows[-1]["status"],len(rows[-1]["candidates"]),flush=True)
 out={"trial":"OSM-ALTERNATIVE-20261205-v1","run_id":os.getenv("GITHUB_RUN_ID"),"scope":"three public destinations, single bounded request per destination; no nationwide query or repeated fallback","attribution":"© OpenStreetMap contributors","copyright_url":"https://www.openstreetmap.org/copyright","license":"ODbL-1.0","license_url":LICENSE,"source_terms":"https://overpass.private.coffee/","results":rows,"approved":False,"note":"Candidates not adopted. Query uses geometry, not bounding center. Relation polygon completeness needs independent validation. No full source records or unrelated locations stored."}
 (OUT/"alternative-results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
 print(json.dumps({"statuses":[[r["key"],r["status"],len(r["candidates"])] for r in rows]},ensure_ascii=False),flush=True)
