"""Verified dictionary acquisition and cache budget checks. Never publish archive."""
import datetime as dt, hashlib, json, os, pathlib, shutil, stat, sys, time, urllib.request, zipfile
ROOT=pathlib.Path("geo-support")
CACHE=pathlib.Path("/tmp/nk-geo-cache")
ZIP=CACHE/"jukyo_all_v22.20260417.zip"
README=CACHE/"README.md"
DB=pathlib.Path("/tmp/nk-geo-db")
URL="https://www.info-proto.com/static/jageocoder/latest/jukyo_all_v22.20260417.zip"
SIZE=5599646978
SHA="752685a1c7e59abedab77ee33043eef4ef2f396d4d1f4191f8d7ce573521ed82"
SHA1="3f100270c487764a249f3c9b456f77f3c20c4229"
README_SHA="5f8d70c4f3806c3a4ea09567aab300494254f49cd6d5a256ffba6b0f50c1ed28"
EXPANDED=16674367468
KEY="nk-geo-jukyo-20260417-752685a1-v1"
TERMS="https://jageocoder.info-proto.com/license"
def now():return dt.datetime.now(dt.timezone.utc).isoformat()
def run_id():return os.getenv("GITHUB_RUN_ID","local")+"-"+os.getenv("GITHUB_RUN_ATTEMPT","1")
def save(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2,sort_keys=True)+"\n",encoding="utf-8")
    tmp.replace(path)
def metric(name,obj):
    save(ROOT/"runs"/(run_id()+"-"+name+".json"),obj)
def output(k,v):
    if os.getenv("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"],"a",encoding="utf-8") as f:f.write(k+"="+str(v)+"\n")
def hashfile(p):
    h=hashlib.sha256();h1=hashlib.sha1()
    with p.open("rb") as f:
        for chunk in iter(lambda:f.read(4*1024*1024),b""):
            h.update(chunk);h1.update(chunk)
    return h.hexdigest(),h1.hexdigest()
def verify():
    if ZIP.stat().st_size!=SIZE:raise ValueError("archive size mismatch")
    h,h1=hashfile(ZIP)
    if h!=SHA or h1!=SHA1:raise ValueError("archive hash mismatch")
    with zipfile.ZipFile(ZIP) as z:
        files=z.infolist()
        if any(pathlib.PurePosixPath(x.filename).is_absolute() or ".." in pathlib.PurePosixPath(x.filename).parts or stat.S_ISLNK(x.external_attr>>16) for x in files):
            raise ValueError("unsafe archive path")
        total=sum(x.file_size for x in files)
        if total!=EXPANDED:raise ValueError("uncompressed size mismatch")
        raw=z.read("README.md")
        if hashlib.sha256(raw).hexdigest()!=README_SHA:raise ValueError("license README changed")
        README.write_bytes(raw)
    return total
def download():
    if shutil.disk_usage("/tmp").free<SIZE+EXPANDED+4*1024**3:raise ValueError("insufficient temporary disk")
    CACHE.mkdir(exist_ok=True)
    tmp=ZIP.with_suffix(".partial")
    start=time.monotonic();n=0
    try:
        with urllib.request.urlopen(URL,timeout=60) as r,tmp.open("wb") as f:
            if r.headers.get("Content-Length") and int(r.headers["Content-Length"])!=SIZE:raise ValueError("unexpected content length")
            while True:
                if time.monotonic()-start>720:raise TimeoutError("download time limit")
                b=r.read(4*1024*1024)
                if not b:break
                n+=len(b)
                if n>SIZE:raise ValueError("oversize archive")
                f.write(b)
        tmp.replace(ZIP)
    finally:
        tmp.unlink(missing_ok=True)
    return round(time.monotonic()-start,3)
def prepare():
    m={"checked_at":now(),"url":URL,"dictionary_date":"2026-04-17","cache_key":KEY,"expected_bytes":SIZE,"expected_sha256":SHA,"terms_url":TERMS,"cache_hit":os.getenv("CACHE_HIT")=="true","disk_free_before":shutil.disk_usage("/tmp").free,"status":"started"}
    try:
        if m["cache_hit"]:
            if not ZIP.exists():raise ValueError("cache reported hit but ZIP missing")
            m["download_seconds"]=0
        else:
            m["download_seconds"]=download()
        t=time.monotonic()
        m["uncompressed_bytes"]=verify()
        m["verify_seconds"]=round(time.monotonic()-t,3)
        m["zip_bytes"]=ZIP.stat().st_size
        m["sha256_verified"]=SHA
        m["readme_sha256_verified"]=README_SHA
        if shutil.disk_usage("/tmp").free<EXPANDED+4*1024**3:raise ValueError("insufficient extraction space")
        m["status"]="verified"
    except Exception as e:
        m.update(status="failed",reason=type(e).__name__+": "+str(e))
    metric("archive",m)
    print(json.dumps(m,ensure_ascii=False))
    if m["status"]!="verified":raise SystemExit(2)
def api(path):
    url=os.environ["GITHUB_API_URL"]+"/repos/"+os.environ["GITHUB_REPOSITORY"]+path
    headers={"Accept":"application/vnd.github+json","Authorization":"Bearer "+os.environ["GH_TOKEN"],"X-GitHub-Api-Version":"2022-11-28"}
    with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=25) as r:return json.load(r)
def inventory():
    rows=[];page=1
    while True:
        data=api("/actions/caches?per_page=100&page="+str(page))
        page_rows=data["actions_caches"]
        rows.extend(page_rows)
        if len(page_rows)<100:break
        page+=1
        if page>50:raise ValueError("cache list exceeds safe pagination")
    if len({x["id"] for x in rows})!=len(rows):raise ValueError("cache listing changed during pagination")
    usage=api("/actions/cache/usage")
    listed=sum(x["size_in_bytes"] for x in rows)
    # usage endpoint can lag; take conservative maximum.
    current=max(listed,int(usage["active_caches_size_in_bytes"]))
    return {"count":len(rows),"listed_bytes":listed,"reported_bytes":usage["active_caches_size_in_bytes"],"conservative_bytes":current,"this_key":[{"id":x["id"],"key":x["key"],"ref":x["ref"],"size_in_bytes":x["size_in_bytes"]} for x in rows if x.get("key")==KEY]}
def budget():
    m={"checked_at":now(),"free_cap_bytes":10_000_000_000,"reserve_bytes":900_000_000,"estimated_additional_bytes":5_600_000_000,"allow_save":False}
    try:
        m.update(inventory())
        # No overwrite, no deletion of other caches, no increased quota.
        m["allow_save"]=not m["this_key"] and m["conservative_bytes"]+m["estimated_additional_bytes"]+m["reserve_bytes"]<=m["free_cap_bytes"]
        m["reason"]="room within conservative free budget" if m["allow_save"] else "existing cache or insufficient free budget"
    except Exception as e:m["reason"]=type(e).__name__+": "+str(e)
    metric("cache-budget",m)
    output("ok","true" if m["allow_save"] else "false")
    print(json.dumps(m,ensure_ascii=False))
def restorecheck():
    m={"checked_at":now(),"cache_hit":os.getenv("CACHE_HIT")=="true","cache_key":KEY,"status":"failed"}
    try:
        if not m["cache_hit"]:raise ValueError("exact cache not restored on fresh runner")
        t=time.monotonic()
        m["uncompressed_bytes"]=verify()
        m["verify_seconds"]=round(time.monotonic()-t,3)
        m["sha256_verified"]=SHA
        m["zip_bytes"]=ZIP.stat().st_size
        m["readme_sha256_verified"]=README_SHA
        m["status"]="restored_verified"
        try:m["repository_cache_inventory"]=inventory()
        except Exception as e:m["inventory_error"]=str(e)
    except Exception as e:m["reason"]=type(e).__name__+": "+str(e)
    metric("cache-restore",m)
    print(json.dumps(m,ensure_ascii=False))
    if m["status"]!="restored_verified":raise SystemExit(2)
if __name__=="__main__":
    {"prepare":prepare,"budget":budget,"restorecheck":restorecheck}[sys.argv[1]]()
