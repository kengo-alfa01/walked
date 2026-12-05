"""Official ABR public distribution reachability trial (not a production import).
Read only DCAT-published HTTPS links, bounded GET, no alternate host guessing,
authentication bypass, private addresses, bulk archive persistence, or retry storms.
"""
import csv,datetime,hashlib,io,json,os,pathlib,re,urllib.error,urllib.parse,urllib.request,zipfile
OUT=pathlib.Path(__file__).parent
FEED="https://dataset.address-br.digital.go.jp/api/feed/dcat-us/1.1.json"
UA="NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked; public ABR source verification)"
NAMES=["mt_pref_all.csv.zip","mt_city_pref13.csv.zip","mt_town_fullset_city131067.csv.zip","mt_town_pos_pref13.csv.zip","mt_rsdtdsp_blk_pos_pref13.csv.zip"]
# Town-level public control, not the person's grave or any private address.
CONTROL_CODE="131067"
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def get(url,cap):
 m={"url":url}
 try:
  if not url.startswith("https://"):raise ValueError("HTTPS required")
  with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA,"Accept-Encoding":"identity"}),timeout=20) as r:
   m.update(http=r.status,host=urllib.parse.urlsplit(r.url).hostname,content_type=r.headers.get("Content-Type"),last_modified=r.headers.get("Last-Modified"),content_length=r.headers.get("Content-Length"))
   b=r.read(cap+1)
   if len(b)>cap:raise ValueError("bounded byte cap exceeded")
   m.update(bytes=len(b),sha256=hashlib.sha256(b).hexdigest())
   return b,m
 except urllib.error.HTTPError as e:
  m.update(http=e.code,host=urllib.parse.urlsplit(e.url).hostname,error="HTTP "+str(e.code),server=e.headers.get("Server"),content_type=e.headers.get("Content-Type"))
  # Record public error class, not the potentially sensitive raw response.
  try:
   body=e.read(4096).decode("utf-8","replace")
   x=re.search(r"<Code>([A-Za-z0-9_]+)</Code>",body)
   if x:m["provider_error_code"]=x.group(1)
  except Exception:pass
 except Exception as e:m["error"]=str(e)[:200]
 return None,m
def inspect_zip(b,name):
 o={"csv_files":[],"status":"parsed"}
 with zipfile.ZipFile(io.BytesIO(b)) as z:
  members=[i for i in z.infolist() if i.filename.lower().endswith(".csv") and not i.is_dir()]
  if not members:raise ValueError("no CSV")
  if sum(i.file_size for i in members)>160_000_000:raise ValueError("uncompressed byte cap")
  for member in members:
   with z.open(member) as fp:
    f=io.TextIOWrapper(fp,encoding="utf-8-sig",newline="")
    rd=csv.DictReader(f);fields=rd.fieldnames or []
    n=0;control_count=0;valid_coords=0;srids=set();town_ids=set()
    if "lg_code" not in fields:raise ValueError("missing lg_code; format changed")
    for row in rd:
     n+=1
     if row.get("lg_code")==CONTROL_CODE:
      control_count+=1
      if row.get("rep_srid"):srids.add(row["rep_srid"])
      try:
       lat=float(row.get("rep_lat",""));lon=float(row.get("rep_lon",""))
       if 20<=lat<=47 and 122<=lon<=154:valid_coords+=1
      except (TypeError,ValueError):pass
      if name.startswith("mt_town_fullset") and row.get("oaza_cho")=="谷中" and row.get("chome") in ("七丁目","７丁目","7丁目"):town_ids.add(row.get("machiaza_id",""))
    o["csv_files"].append({"member":member.filename,"rows":n,"header":fields,"control_city_rows":control_count,"control_city_numeric_points":valid_coords,"control_city_rep_srid":sorted(srids),"public_control_town_match_count":len(town_ids)})
 return o
def main():
 out={"trial":"ABR-DIRECT-20261205-v1","run_id":os.getenv("GITHUB_RUN_ID"),"started_utc":now(),"scope":"five distinct official public ZIP links; no full prefecture import or local dictionary replacement","upstream_release":"3.0.52","upstream_commit":"8215e09e805713f97f65604a8acd9e6dbf5d0bf5","license_page":"https://www.digital.go.jp/policies/base_registry_address_tos","feed":{},"files":[],"approved":False}
 b,m=get(FEED,70_000_000);out["feed"]=m
 if b:
  try:
   d=json.loads(b);ds=d["dataset"];idx={}
   for item in ds:
    for r in item.get("distribution",[]):
     u=r.get("accessURL","")
     name=urllib.parse.urlsplit(u).path.rsplit("/",1)[-1]
     if name in NAMES and u.startswith("https://"):
      desc=item.get("description","")
      match=re.search(r"最終更新日: *([^\s]+)",desc)
      idx.setdefault(name,[]).append({"url":u,"modified":match.group(1) if match else None})
   out["feed"]["datasets"]=len(ds)
   for name in NAMES:
    matches=idx.get(name,[]);unique=list({r["url"]:r for r in matches}.values())
    rec={"name":name,"feed_link_count":len(unique)}
    out["files"].append(rec)
    if len(unique)!=1:rec["status"]="missing_or_ambiguous_feed_link";continue
    rec["feed_modified"]=unique[0]["modified"]
    data,meta=get(unique[0]["url"],24_000_000);rec["fetch"]=meta
    if data is None:rec["status"]="access_denied" if meta.get("http")==403 else "not_retrieved";continue
    try:rec.update(inspect_zip(data,name))
    except Exception as e:rec.update(status="parse_error",error=str(e)[:200])
  except Exception as e:out["feed"]["parse_error"]=str(e)[:200]
 out["summary"]={"requested":len(NAMES),"attempted":sum("fetch" in x for x in out["files"]),"http200":sum(x.get("fetch",{}).get("http")==200 for x in out["files"]),"http403":sum(x.get("fetch",{}).get("http")==403 for x in out["files"]),"parsed":sum(x.get("status")=="parsed" for x in out["files"]),"rows_parsed":sum(c["rows"] for x in out["files"] for c in x.get("csv_files",[]))}
 out["ended_utc"]=now();out["note"]="403 means retrieval failure, not absent records. No attempt to bypass access restrictions. ZIP metadata may be obtainable while contents are inaccessible. No individual coordinate records or private addresses exported. PDL1.0 general terms; parcel additional terms and source-specific requirements remain. No official engine full-data import tested."
 (OUT/"direct-results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
 print(json.dumps(out["summary"],ensure_ascii=False),flush=True)
if __name__=="__main__":main()
