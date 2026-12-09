"""Single-site red v5 release. No grant issuance or repository mutation."""
import concurrent.futures, datetime as dt, hashlib, json, os, pathlib, re, stat, subprocess, sys, tarfile, tempfile, time, urllib.error, urllib.parse, urllib.request

ROOT=pathlib.Path(__file__).resolve().parent.parent
REPO="kengo-alfa01/walked"
OWNER="kengo-alfa01"
BASE="afc67fa68a3dbd41c5438ada7c17b25856bfe323"
ORIGIN="https://kengo-alfa01.github.io/walked/"
LOT="SENGOKU-SHIGISAN-20261209-v1"
NEW="sengoku/v2/approved-c-20261209-shigisan-red-95.json"
OLD="sengoku/v2/approved-c-20261207-rights-recovery-95.json"
LOCK="docs/release-prep/20261210-shigisan-red-allowlist.json"
LOCK_SHA="3f79e067dff5ff6dbf84c72c6efaf495fab04512d0dac6eb25959bbbdc4c37c0"
BASE_LOCK="docs/release-prep/20261208-ui-pin-priority-allowlist-lock.json"
BASE_LOCK_SHA="48cc55162625c8ba2b5c81b31dc84ac0952353051304705950203f6f4328b901"
WORKFLOW=".github/workflows/shigisan-red-release-20261210.yml"
PREFLIGHT=".github/workflows/shigisan-red-preflight-20261210.yml"
SCRIPT="scripts/shigisan-red-release-20261210.py"
BRANCH="qa/shigisan-red-release-20261210-v1"
PREFIX="shigisan-red-release:"
CHANGED={"data/c-release/records.csv","data/c-release/status.csv","data/municipal-representative-release.json","index.html","sengoku-v2-core.js",NEW}
CODE={LOCK,WORKFLOW,PREFLIGHT,SCRIPT}
EXPIRY=dt.datetime.fromisoformat("2026-12-10T22:41:56+00:00")
ENV="SHIGISAN_RED_RELEASE_GRANT_JSON"

def need(ok,why):
    if not ok: raise RuntimeError(why)
def sha(raw): return hashlib.sha256(raw).hexdigest()
def git(*args): return subprocess.check_output(["git",*args],cwd=ROOT)
def head(): return git("rev-parse","HEAD").decode().strip()
def ref(): return WORKFLOW+"@"+git("rev-parse","HEAD:"+WORKFLOW).decode().strip()
def api(path):
    r=urllib.request.Request("https://api.github.com/repos/"+REPO+path,headers={"Authorization":"Bearer "+os.environ["GH_TOKEN"],"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"})
    with urllib.request.urlopen(r,timeout=30) as f: return json.load(f)
def entries(lock): return {f["path"]:(f["bytes"],f["sha256"]) for f in lock["files"]}
def safe(p):
    q=pathlib.PurePosixPath(p)
    return not q.is_absolute() and q.as_posix()==p and all(x not in (".","..") and not x.startswith(".") for x in q.parts) and not p.startswith(("docs/","scripts/","tests/","research/"))
def locks():
    raw=git("show",BASE+":"+BASE_LOCK);need(sha(raw)==BASE_LOCK_SHA,"baseline lock drift")
    old=json.loads(raw)
    raw=(ROOT/LOCK).read_bytes();need(sha(raw)==LOCK_SHA and raw==git("show","HEAD:"+LOCK),"candidate lock drift")
    new=json.loads(raw)
    need(new["schema"]=="SHIGISAN-PAGES-ALLOWLIST-20261210-v1" and new["lot"]==LOT and new["origin"]==ORIGIN and new["baseMain"]==BASE,"lock identity")
    a,b=entries(old),entries(new)
    need(len(a)==len(b)==len(old["files"])==len(new["files"])==99,"inventory size/duplicates")
    need(set(a)-set(b)=={OLD} and set(b)-set(a)=={NEW},"catalog path drift")
    need({p for p in a.keys()&b.keys() if a[p]!=b[p]}==CHANGED-{NEW},"unexpected changed assets")
    need(len(old["excluded"])==21 and len(set(old["excluded"]))==21 and len(new["excluded"])==22 and set(new["excluded"])==set(old["excluded"])|{OLD},"exclusion drift")
    need(not set(a)&set(old["excluded"]) and not set(b)&set(new["excluded"]),"excluded overlap")
    need(new["required"]==old["required"] and set(new["required"])<=set(b),"required paths")
    need(sum(v[0] for v in b.values())==29741466 and all(safe(p) and n>0 and re.fullmatch("[0-9a-f]{64}",h) for p,(n,h) in b.items()),"unsafe asset")
    return old,new
def fixed_tree(new):
    need(git("rev-parse","HEAD^").decode().strip()==BASE,"must be a single direct child of the fixed main")
    need(set(git("diff","--no-renames","--name-only",BASE,"HEAD").decode().splitlines())==CHANGED|CODE|{OLD},"unexpected repository delta")
    need(git("status","--porcelain","--untracked-files=no").strip()==b"","tracked tree changed")
    tree=set(git("ls-tree","-r","--name-only","HEAD").decode().splitlines())
    need(not tree&set(new["excluded"]),"excluded path tracked")
    for p,(n,h) in entries(new).items():
        q=ROOT/p
        need(p in tree and q.is_file() and not q.is_symlink() and q.stat().st_nlink==1,"unsafe source")
        raw=q.read_bytes()
        need(len(raw)==n and sha(raw)==h and raw==git("show","HEAD:"+p),"candidate byte mismatch: "+p)
    need(git("rev-parse","HEAD:"+NEW).decode().strip()=="ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c","catalog blob differs")
    print("FIXED_TREE_PASS 99 SHA/size; 93 unchanged; 6 approved outputs; 22 excluded; route files only")
def validate_stage(stage,new):
    got={}
    for q in stage.rglob("*"):
        need(not q.is_symlink(),"symlink")
        if q.is_dir():continue
        need(stat.S_ISREG(q.lstat().st_mode) and q.stat().st_nlink==1,"unsafe stage entry")
        got[q.relative_to(stage).as_posix()]=(q.stat().st_size,sha(q.read_bytes()))
    need(got==entries(new),"stage mismatch")
def build(new):
    stage=pathlib.Path(os.environ["RUNNER_TEMP"])/"shigisan-stage"
    need(not stage.exists(),"stage must be new")
    stage.mkdir(mode=0o700)
    for p in entries(new):
        dst=stage/p;dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes((ROOT/p).read_bytes())
    validate_stage(stage,new)
    with tempfile.TemporaryDirectory() as tmp:
        tpath=pathlib.Path(tmp)/"stage.tar"
        with tarfile.open(tpath,"w") as t:
            for p in entries(new):t.add(stage/p,arcname=p,recursive=False)
        with tarfile.open(tpath,"r") as t:
            got={}
            for x in t:
                need(x.isfile() and x.name not in got,"unsafe archive entry")
                got[x.name]=(x.size,sha(t.extractfile(x).read()))
            need(got==entries(new),"archive mismatch")
    print("STAGE_ARCHIVE_PASS 99 regular files; no extras; no excluded assets")
    return stage
def route(expected_main,expected_live):
    r,p=api(""),api("/pages")
    need(r["full_name"]==REPO and r["default_branch"]=="main" and r["visibility"]=="public","repo changed")
    need(p["html_url"].rstrip("/")+"/"==ORIGIN and p.get("build_type")=="workflow","Pages source/origin changed")
    need(api("/branches/main")["commit"]["sha"]==expected_main,"main moved")
    ds=api("/deployments?environment=github-pages&per_page=1")
    need(len(ds)==1 and ds[0]["sha"]==expected_live and ds[0]["environment"]=="github-pages","deployment baseline changed")
    ss=api("/deployments/"+str(ds[0]["id"])+"/statuses?per_page=1")
    need(ss and ss[0]["state"]=="success","deployment not successful")
    print("PAGES_ROUTE_PASS Actions source; fixed origin; expected main and successful live SHA")
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
def live(lock,extra=()):
    def request(p,method):
        r=urllib.request.Request(ORIGIN+urllib.parse.quote(p,safe="/"),method=method,headers={"Cache-Control":"no-cache","Accept-Encoding":"identity","User-Agent":"walked-shigisan-release-audit"})
        try:
            with urllib.request.build_opener(NoRedirect).open(r,timeout=35) as f:return f.status,f.read() if method=="GET" else b""
        except urllib.error.HTTPError as e:return e.code,b""
    def check(item):
        p,expected=item;code,raw=request(p,"GET")
        return p,code==200 and (len(raw),sha(raw))==expected
    def exclude(p):return p,request(p,"HEAD")[0] in (404,410)
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        results=list(pool.map(check,entries(lock).items()))
        neg=list(pool.map(exclude,sorted(set(lock["excluded"])|set(extra)|CODE)))
    root_ok=check(("",entries(lock)["index.html"]))[1]
    bad=[p for p,ok in results+neg if not ok]
    need(not bad and root_ok,"live SHA/exclusion mismatch: "+str(bad[:5]))
    print("HTTP_PASS 99/99; exclusions "+str(len(lock["excluded"]))+"; extra probes; root index")
def validate_grant(g,e,now,expected_head,expected_ref):
    need(e.get("GITHUB_REPOSITORY")==REPO and e.get("GITHUB_REF")=="refs/heads/main" and e.get("GITHUB_EVENT_NAME")=="workflow_dispatch","manual main-only gate")
    need(e.get("GITHUB_ACTOR")==OWNER and e.get("GITHUB_TRIGGERING_ACTOR")==OWNER and e.get("GITHUB_RUN_ATTEMPT")=="1","owner/attempt gate")
    gid=g.get("grant_id","")
    need(re.fullmatch("SHIGISAN-RELEASE-[A-Za-z0-9_-]{8,80}",gid or "") and gid==e.get("REQUESTED_GRANT_ID"),"grant ID")
    fixed={"lot_id":LOT,"decision":"OWNER_APPROVED_SINGLE_SITE_CONDITIONAL","state":"ACTIVE","execution_enabled":True,"consumed":False,"max_attempts":1,"repository":REPO,"origin":ORIGIN,"baseline_main":BASE,"approval_row":4925,"source_id":"sg2site-a-junkei-shigisan-20261112","version":"v5","safety_color":"red","catalog_blob":"ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c","catalog_sha256":"7a06535ad036e5c5e2648a9ce34e9fbeba31190252637c723c2bc953e93a5552","manifest_sha256":"16d2ac2d68f5229eb823726b08b785f384a65b20b68b029c2ca96833811d7c92","qa_decision":"MGMT-SHIGISAN-INDEPENDENT-QA-20261210-v1","deployment_commit":expected_head,"deployment_allowlist_sha256":LOCK_SHA,"workflow_ref":expected_ref,"allowed_paths_count":99,"unchanged_paths_count":93,"excluded_paths_count":22}
    need(all(g.get(k)==v and type(g.get(k))==type(v) for k,v in fixed.items()),"inactive or mismatched grant")
    need(set(g.get("changed_paths",[]))==CHANGED and len(g["changed_paths"])==6,"grant changed paths")
    expires=dt.datetime.fromisoformat(g["expires_at"].replace("Z","+00:00"))
    need(expires==EXPIRY and now<expires<=now+dt.timedelta(hours=24),"expired or altered grant")
    need(e.get("GITHUB_SHA")==expected_head,"commit mismatch")
    return gid
def authorize(old,new):
    g=json.loads(os.environ.get(ENV,"{}"))
    h=head();gid=validate_grant(g,os.environ,dt.datetime.now(dt.timezone.utc),h,ref())
    fixed_tree(new);route(h,BASE)
    checks=api("/actions/workflows/"+PREFLIGHT.split("/")[-1]+"/runs?event=push&per_page=100&head_sha="+h)
    need(any(x["head_sha"]==h and x["head_branch"]==BRANCH and x["event"]=="push" and x["status"]=="completed" and x["conclusion"]=="success" for x in checks.get("workflow_runs",[])),"exact commit preflight absent")
    runs=api("/actions/workflows/"+WORKFLOW.split("/")[-1]+"/runs?event=workflow_dispatch&per_page=100")
    history=runs.get("workflow_runs",[])
    need(runs.get("total_count")==len(history)==1,"this lot has already been dispatched or history incomplete")
    current=history[0]
    need(str(current["id"])==os.environ["GITHUB_RUN_ID"] and current["display_title"]==PREFIX+gid and current["head_sha"]==h,"dispatch identity mismatch")
    for state in ("in_progress","queued","waiting","requested","pending"):
        jobs=api("/actions/runs?status="+state+"&per_page=100")
        need(jobs["total_count"]==len(jobs["workflow_runs"]) and all(str(x["id"])==os.environ["GITHUB_RUN_ID"] for x in jobs["workflow_runs"]),"exclusive execution not available")
    live(old,[NEW])
    need(dt.datetime.now(dt.timezone.utc)<EXPIRY,"grant expired during checks")
    print("OWNER_GRANT_GATE_PASS one attempt; exact preflight; shared exclusion; current baseline")
def selftest():
    h=head();w=ref();gid="SHIGISAN-RELEASE-SYNTHETIC-TESTONLY"
    e={"GITHUB_REPOSITORY":REPO,"GITHUB_REF":"refs/heads/main","GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_ACTOR":OWNER,"GITHUB_TRIGGERING_ACTOR":OWNER,"GITHUB_RUN_ATTEMPT":"1","GITHUB_SHA":h,"REQUESTED_GRANT_ID":gid}
    g={"grant_id":gid,"lot_id":LOT,"decision":"OWNER_APPROVED_SINGLE_SITE_CONDITIONAL","state":"ACTIVE","execution_enabled":True,"consumed":False,"max_attempts":1,"repository":REPO,"origin":ORIGIN,"baseline_main":BASE,"approval_row":4925,"source_id":"sg2site-a-junkei-shigisan-20261112","version":"v5","safety_color":"red","catalog_blob":"ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c","catalog_sha256":"7a06535ad036e5c5e2648a9ce34e9fbeba31190252637c723c2bc953e93a5552","manifest_sha256":"16d2ac2d68f5229eb823726b08b785f384a65b20b68b029c2ca96833811d7c92","qa_decision":"MGMT-SHIGISAN-INDEPENDENT-QA-20261210-v1","deployment_commit":h,"deployment_allowlist_sha256":LOCK_SHA,"workflow_ref":w,"allowed_paths_count":99,"unchanged_paths_count":93,"excluded_paths_count":22,"changed_paths":sorted(CHANGED),"expires_at":"2026-12-10T22:41:56Z"}
    now=EXPIRY-dt.timedelta(hours=1)
    need(validate_grant(g,e,now,h,w)==gid,"synthetic positive")
    cases=[({**g,**x},e,now) for x in ({"state":"ISSUED_PENDING_ROUTE_BINDING"},{"execution_enabled":False},{"consumed":True},{"max_attempts":2},{"approval_row":4810},{"safety_color":"yellow"},{"version":"v4"},{"lot_id":"other"},{"deployment_commit":"0"*40},{"deployment_allowlist_sha256":"0"*64},{"workflow_ref":"old"},{"manifest_sha256":"0"*64},{"changed_paths":[]},{"expires_at":"2026-12-11T22:41:56Z"})]
    cases += [(g,{**e,**x},now) for x in ({"GITHUB_ACTOR":"other"},{"GITHUB_TRIGGERING_ACTOR":"other"},{"GITHUB_RUN_ATTEMPT":"2"},{"GITHUB_REF":"refs/heads/qa"},{"GITHUB_EVENT_NAME":"push"},{"REQUESTED_GRANT_ID":"old"},{"GITHUB_SHA":"0"*40})]
    cases += [({},e,now),(g,e,EXPIRY)]
    for gg,ee,t in cases:
        try:validate_grant(gg,ee,t,h,w)
        except Exception:continue
        raise RuntimeError("negative case permitted")
    print("SYNTHETIC_GRANT_PASS 1 positive; "+str(len(cases))+" rejected; no real grant")
def main():
    old,new=locks();cmd=sys.argv[1]
    if cmd=="preflight":
        need(os.environ.get("GITHUB_REF")=="refs/heads/"+BRANCH and os.environ.get("GITHUB_EVENT_NAME")=="push","isolated preflight only")
        fixed_tree(new);selftest();build(new)
        # Existing exporter performs full ledger equality against the approved catalog.
        subprocess.check_call(["node","scripts/export-c-release-ledger.cjs","--check"],cwd=ROOT)
        route(BASE,BASE);live(old,[NEW])
        print("SHIGISAN_PREFLIGHT_PASS exact deployment commit; read-only; no artifact uploaded")
    elif cmd=="authorize":
        authorize(old,new)
    elif cmd=="stage":
        fixed_tree(new);build(new)
    elif cmd=="postflight":
        for attempt in range(3):
            try:live(new);route(head(),head());return
            except Exception:
                if attempt==2:raise
                time.sleep(20)
    else:raise RuntimeError("unknown mode")
if __name__=="__main__":
    try:main()
    except Exception as e:
        print("SHIGISAN_RELEASE_BLOCKED "+str(e)[:250],file=sys.stderr);sys.exit(1)
