import datetime as dt, hashlib, json, os, pathlib, re, subprocess, sys, time, urllib.parse, urllib.request
ROOT=pathlib.Path("abr-lab")
REQ=ROOT/"requests"
OUT=ROOT/"results"
MET=ROOT/"metrics"
OUT.mkdir(parents=True, exist_ok=True)
MET.mkdir(parents=True, exist_ok=True)
RUN=os.environ.get("GITHUB_RUN_ID","local")
ATTEMPT=os.environ.get("GITHUB_RUN_ATTEMPT","1")
UPSTREAM=os.environ.get("ABR_UPSTREAM","unknown")
PREF=os.environ.get("ABR_PREF","13")
CAT=os.environ.get("ABR_CATEGORY","rsdtdsp")
def now(): return dt.datetime.now(dt.timezone.utc).isoformat()
def write(path,doc):
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(path)
def load():
    items=[]
    for path in sorted(REQ.glob("*.json")):
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,80}\.json",path.name): raise ValueError("invalid filename")
        d=json.loads(path.read_text(encoding="utf-8"))
        if d.get("id")!=path.stem or d.get("public_address_confirmed") is not True: raise ValueError("public address attestation or id missing")
        if d.get("pref")!=PREF or d.get("category")!=CAT: raise ValueError("pilot scope is Tokyo/rsdtdsp only")
        if not isinstance(d.get("address"),str) or not d["address"].strip() or len(d["address"])>160 or "\n" in d["address"]: raise ValueError("invalid address")
        if not isinstance(d.get("source_url"),str) or not d["source_url"].startswith("https://"): raise ValueError("public source required")
        sha=hashlib.sha256(json.dumps(d,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
        dst=OUT/(d["id"]+".json")
        if dst.exists():
            prior=json.loads(dst.read_text())
            if prior["request_sha256"]!=sha: raise ValueError("request ID modified: create a new request instead")
            if prior["status"]!="infrastructure_failure": continue
        items.append((d,sha,dst))
    if len(items)>100: raise ValueError("pilot batch limit 100 pending requests")
    return items
def command(args):
    try: return subprocess.check_output(args,text=True,timeout=60,stderr=subprocess.STDOUT).strip()
    except Exception as e: return str(e)
def base(d,sha):
    return {"schema_version":1,"request":d,"request_sha256":sha,"run_id":RUN,"attempt":ATTEMPT,"processed_at_utc":now(),"engine":"ABR Geocoder v3.0.52","upstream_commit":UPSTREAM,"data_source":"デジタル庁 アドレス・ベース・レジストリ","data_url":"https://www.digital.go.jp/policies/base_registry_address","terms_url":"https://www.digital.go.jp/policies/base_registry_address_tos","license":"PDL1.0 subject to dataset-specific terms; rsdtdsp pilot excludes parcel","dataset_scope":{"pref":PREF,"category":CAT},"data_import_date_utc":now()[:10],"dataset_release_date":None,"datum":"GeoJSON lon/lat; geodetic datum requires source metadata confirmation","usage":"research candidate only; never an approved site coordinate","latitude":None,"longitude":None,"match_level":None,"coordinates_level":None,"unmatched_address":None,"failure_reason":None}
def run():
    pending=load()
    memo={}
    for d,sha,dst in pending:
        out=base(d,sha)
        key=(d["address"],d["pref"],d["category"])
        try:
            if key not in memo:
                query=urllib.parse.urlencode({"address":d["address"],"pref":PREF,"category":CAT,"limit":5})
                start=time.monotonic()
                with urllib.request.urlopen("http://127.0.0.1:3000/geocode?"+query,timeout=60) as res:
                    raw=json.load(res)
                memo[key]=(raw,round(time.monotonic()-start,4))
                out["reused_in_run"]=False
            else:
                out["reused_in_run"]=True
            raw,elapsed=memo[key]
            out["raw_response"]=raw
            out["elapsed_seconds"]=elapsed
            f=raw.get("features") or []
            if not f:
                out.update(status="no_match",failure_reason="no_features")
            else:
                p=f[0].get("properties") or {}
                co=(f[0].get("geometry") or {}).get("coordinates")
                out.update(matched_address=p.get("matched_address"),unmatched_address=p.get("unmatched_address"),match_level=p.get("match_level"),coordinates_level=p.get("coordinates_level"),candidate_count=len(f))
                if not co or len(co)!=2 or co[0] is None or co[1] is None:
                    out.update(status="no_coordinate",failure_reason="no_geometry")
                elif not (122<=float(co[0])<=154 and 20<=float(co[1])<=46):
                    out.update(status="no_coordinate",failure_reason="coordinate_outside_expected_japan_bounds")
                elif p.get("match_level") in ("unknown","pref","city",None):
                    out.update(status="insufficient_match",failure_reason="city_or_coarser_not_site_coordinate")
                else:
                    out.update(status="address_reference_only",longitude=co[0],latitude=co[1])
                    if len(f)>1: out["failure_reason"]="multiple_candidates_require_review"
                    elif p.get("unmatched_address"): out["failure_reason"]="unmatched_address_requires_review"
                    elif p.get("coordinates_level")!=p.get("match_level"): out["failure_reason"]="coordinate_level_differs_from_match"
        except Exception as e:
            out.update(status="infrastructure_failure",failure_reason=type(e).__name__+": "+str(e)[:300])
        write(dst,out)
    print("processed",len(pending),"unique API queries",len(memo))
def metrics():
    start=pathlib.Path("/tmp/abr-start")
    vols={}
    for name in ["abr_postgres_data","abr_abrdb_data","abr_abrg_cache"]:
        vols[name]=command(["docker","run","--rm","-v",name+":/v:ro","busybox","du","-sb","/v"])
    file_manifest=command(["docker","run","--rm","-v","abr_abrdb_data:/v:ro","busybox","find","/v","-type","f","-exec","ls","-l","{}",";"])
    write(MET/(RUN+"-"+ATTEMPT+".json"),{"started_at":start.read_text().strip() if start.exists() else None,"recorded_at":now(),"upstream_commit":UPSTREAM,"scope":{"pref":PREF,"category":CAT},"volume_bytes_raw":vols,"download_manifest_raw":file_manifest[:50000],"docker_system_df":command(["docker","system","df"]),"disk":command(["df","-h","/"]),"memory":command(["free","-m"]),"persistent_cache":False})
def failure():
    for d,sha,dst in load():
        doc=base(d,sha)
        doc.update(status="infrastructure_failure",failure_reason="workflow stage failed; inspect Actions job logs")
        write(dst,doc)
if __name__=="__main__":
    mode=sys.argv[1]
    if mode=="check": print("pending",len(load()))
    elif mode=="run": run()
    elif mode=="metrics": metrics()
    elif mode=="failure": failure()
    else: raise ValueError("unknown mode")
