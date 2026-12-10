"""Usui single-site normal release, preserving the tested self-deployment state machine."""
import base64, copy, csv, datetime as dt, hashlib, importlib.util, io, json, os, pathlib, re, subprocess, sys, time, tempfile, tarfile
ROOT=pathlib.Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location("original",ROOT/"scripts/shigisan-red-release-20261210.py")
g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
rspec=importlib.util.spec_from_file_location("recovery",ROOT/"scripts/shigisan-red-recovery-20261210.py")
recovery=importlib.util.module_from_spec(rspec);rspec.loader.exec_module(recovery)
need=g.need
BASE="31e16eb8c3e17cc9d053dade770dcb958292bb34"
SUCCESS_ID=8440971281; SUCCESS_RUN=48548172703; SUCCESS_JOB=149158097313
RETIRED_ID=8376679883; FAILED_ID=8438603911
OLD="sengoku/v2/approved-c-20261209-shigisan-red-95.json"
NEW="sengoku/v2/approved-c-20261210-usui-geo-95.json"
OLD_VERSION="v2-approved-c-20261209-shigisan-red-95"
VERSION="v2-approved-c-20261210-usui-geo-95"
OLD_BLOB="ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c"
NEW_BLOB="fa73ac6957af4751356ff27dc7eecdb0bd3c149a"
OLD_LOCK="docs/release-prep/20261210-shigisan-red-allowlist.json"
OLD_LOCK_SHA="3f79e067dff5ff6dbf84c72c6efaf495fab04512d0dac6eb25959bbbdc4c37c0"
LOCK="docs/release-prep/20261211-usui-allowlist.json"
LOCK_SHA="45da7b67d230ba0caf1d7d597112d8720c4cb8edf3a68e690e9d40f77d9ab2b7"
WORKFLOW=".github/workflows/usui-release-20261211.yml"
PREFLIGHT=".github/workflows/usui-release-preflight-20261211.yml"
SCRIPT="scripts/usui-release-20261211.py"
TESTS="tests/usui-release-20261211.py"
BRANCH="qa/usui-release-20261211-v1"
CODE={WORKFLOW,PREFLIGHT,SCRIPT,TESTS,LOCK}
CHANGED={"data/c-release/records.csv","data/c-release/status.csv","data/municipal-representative-release.json","index.html","sengoku-v2-core.js",NEW}
PREFIX="usui-release:"
ENV="USUI_RELEASE_GRANT_JSON"
SRC="sg2site-a-yoshihiro-usui-20261125"
LOT="SENGOKU-USUI-20261209-v1"
PENDING={"waiting":0,"pending":1,"queued":2,"in_progress":3}
RECORD_KEYS=("id","sha","ref","environment","created_at")
STATUS_KEYS=("id","state","created_at","log_url","target_url","environment_url")
FORBIDDEN_IDS={"SHIGISAN-RELEASE-20261210-074156-v1","SHIGISAN-RECOVERY-20261210-200708-v1"}

def now(): return dt.datetime.now(dt.timezone.utc)
def timestamp(s):
    t=dt.datetime.fromisoformat(s.replace("Z","+00:00"))
    need(t.tzinfo is not None,"timezone missing")
    return t
def canonical(x):return json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=False).encode()
def digest(x):return hashlib.sha256(x).hexdigest()
def head():return g.head()
def ref():return WORKFLOW+"@"+g.git("rev-parse","HEAD:"+WORKFLOW).decode().strip()
def job_url(run,job):return "https://github.com/"+g.REPO+"/actions/runs/"+str(run)+"/job/"+str(job)
def full_list(get,path,stop_id=None):
    out=[];seen=set()
    for page in range(1,21):
        chunk=get(path+("&" if "?" in path else "?")+"per_page=100&page="+str(page))
        need(isinstance(chunk,list) and len(chunk)<=100,"incomplete history")
        for x in chunk:
            i=x.get("id")
            need(type(i) is int and i>0 and i not in seen,"missing or duplicate history ID")
            seen.add(i);out.append(x)
            if stop_id is not None and i==stop_id:
                return out
        if len(chunk)<100:
            need(stop_id is None,"success anchor missing")
            return out
    raise RuntimeError("history page bound exceeded")
def read_history(get=g.api):
    rows=full_list(get,"/deployments?environment=github-pages",RETIRED_ID)
    need(all(timestamp(a["created_at"])>=timestamp(b["created_at"]) for a,b in zip(rows,rows[1:])),"history ordering changed")
    out=[]
    for d in rows:
        r={k:d[k] for k in RECORD_KEYS}
        r["creator"]=d.get("creator",{}).get("login")
        r["statuses"]=[{k:s.get(k) for k in STATUS_KEYS} for s in full_list(get,"/deployments/"+str(d["id"])+"/statuses")]
        out.append(r)
    return out
def status_chain(record,url,limit):
    ss=record["statuses"];need(bool(ss),"empty status history")
    ids=[s["id"] for s in ss];need(all(type(i) is int and i>0 for i in ids) and len(set(ids))==len(ids),"status IDs missing/duplicate")
    ordered=list(reversed(ss));times=[timestamp(s["created_at"]) for s in ordered]
    need(timestamp(record["created_at"])<=times[0] and all(a<=b for a,b in zip(times,times[1:])) and times[-1]<=limit+dt.timedelta(seconds=5),"status timestamps")
    need(all(s["log_url"]==url and s["target_url"]==url for s in ss),"status job identity mismatch")
    return ordered
def pending_chain(ss):
    states=[s["state"] for s in ss]
    need(all(s in PENDING for s in states),"unexpected or terminal pending state")
    need(all(PENDING[a]<=PENDING[b] for a,b in zip(states,states[1:])),"state regression")
    need(all(s["environment_url"] in ("",None) for s in ss),"unexpected pending URL")
def record_identity(r,sha):
    need(r["sha"]==sha and r["ref"]=="main" and r["environment"]=="github-pages" and r["creator"]==g.OWNER,"deployment identity mismatch")
def check_anchors(rows,limit,post=False):
    need(len(rows)>=3 and [r["id"] for r in rows[-3:]]==[SUCCESS_ID,FAILED_ID,RETIRED_ID],"known deployment anchors changed")
    success,failed,retired=rows[-3:]
    # Historic failed and retired deployments are pinned evidence, not current deployments.
    recovery.check_anchors([failed,retired],limit,True)
    record_identity(success,BASE)
    created=timestamp(success["created_at"])
    need(timestamp("2026-12-10T12:41:52Z")<=created<=timestamp("2026-12-10T12:42:02Z"),"baseline deployment creation changed")
    ss=status_chain(success,job_url(SUCCESS_RUN,SUCCESS_JOB),limit)
    inactive=None
    if post and ss[-1]["state"]=="inactive":
        inactive=ss.pop();need(inactive["environment_url"] in ("",None),"inactive URL changed")
    need(ss and ss[-1]["state"]=="success" and ss[-1]["environment_url"]==g.ORIGIN,"current baseline success changed")
    need(timestamp("2026-12-10T12:41:57Z")<=timestamp(ss[-1]["created_at"])<=timestamp("2026-12-10T12:42:30Z"),"baseline success timestamp changed")
    need(len(ss)>=2,"baseline status history missing")
    pending_chain(ss[:-1])
    anchors=copy.deepcopy(rows[-3:])
    if inactive:anchors[0]["statuses"]=anchors[0]["statuses"][1:]
    return anchors,inactive
def history_state(rows,phase,limit,ctx=None,snapshot=None):
    need(phase in ("package","deploy","postflight"),"invalid phase")
    need(len(rows) in ((3,) if phase=="package" else (3,4) if phase=="deploy" else (4,)),"unexpected new or missing deployment records")
    need(len({x["id"] for x in rows})==len(rows),"duplicate deployment")
    need(all(timestamp(a["created_at"])>=timestamp(b["created_at"]) for a,b in zip(rows,rows[1:])),"deployment order")
    anchors,inactive=check_anchors(rows,limit,phase=="postflight")
    if phase=="package":return anchors,None
    need(ctx is not None and snapshot is not None and snapshot["anchors"]==anchors,"package history snapshot changed")
    if len(rows)==3:
        need(phase=="deploy" and inactive is None,"self deployment absent")
        return anchors,None
    own=rows[0];record_identity(own,ctx["sha"])
    created=timestamp(own["created_at"])
    need(timestamp(ctx["run_created"])<=timestamp(ctx["package_completed"])<=created<=timestamp(ctx["deploy_started"])+dt.timedelta(seconds=5) and created<=limit+dt.timedelta(seconds=5),"self deployment creation not bound to current job")
    ss=status_chain(own,job_url(ctx["run"],ctx["deploy_job"]),limit)
    if phase=="deploy":
        pending_chain(ss);need(inactive is None,"old success deactivated before publication")
    else:
        need(ss[-1]["state"]=="success" and ss[-1]["environment_url"]==g.ORIGIN and len(ss)>=2,"current deployment not successful")
        pending_chain(ss[:-1])
        if inactive:need(timestamp(inactive["created_at"])>=timestamp(ss[-1]["created_at"]),"old success inactive too early")
    return anchors,own
def make_snapshot(anchors,rid,sha,limit,grant):
    return {"schema":"USUI-RELEASE-SNAPSHOT-v1","run":rid,"attempt":1,"sha":sha,"at":limit.isoformat(),"anchors":anchors,"grant_id":grant["grant_id"],"grant_sha256":digest(canonical(grant))}
def pack_snapshot(s):
    b=canonical(s);return base64.b64encode(b).decode(),digest(b)
def unpack_snapshot(encoded,checksum,rid,sha,gid):
    b=base64.b64decode(encoded,validate=True)
    need(digest(b)==checksum,"snapshot digest mismatch")
    s=json.loads(b);need(canonical(s)==b and s["schema"]=="USUI-RELEASE-SNAPSHOT-v1" and s["run"]==rid and s["attempt"]==1 and s["sha"]==sha and s["grant_id"]==gid,"snapshot run/commit/grant mismatch")
    need(timestamp(s["at"])<=now()+dt.timedelta(seconds=5),"snapshot time mismatch")
    return s
def read_locks():
    raw=g.git("show",BASE+":"+OLD_LOCK);need(digest(raw)==OLD_LOCK_SHA,"baseline lock")
    old=json.loads(raw);raw=(ROOT/LOCK).read_bytes()
    need(digest(raw)==LOCK_SHA and raw==g.git("show","HEAD:"+LOCK),"new lock")
    new=json.loads(raw);a,b=g.entries(old),g.entries(new)
    need(new["schema"]=="USUI-PAGES-ALLOWLIST-20261211-v1" and new["lot"]==LOT and new["origin"]==g.ORIGIN and new["baseMain"]==BASE,"allowlist identity")
    need(len(a)==len(b)==len(old["files"])==len(new["files"])==99,"allowlist count")
    need(set(a)-set(b)=={OLD} and set(b)-set(a)=={NEW},"catalog path delta")
    need({p for p in a.keys()&b.keys() if a[p]!=b[p]}==CHANGED-{NEW},"asset delta")
    need(len(set(old["excluded"]))==len(old["excluded"])==22 and len(set(new["excluded"]))==len(new["excluded"])==23 and set(new["excluded"])==set(old["excluded"])|{OLD},"excluded delta")
    need(not set(a)&set(old["excluded"]) and not set(b)&set(new["excluded"]) and new["required"]==old["required"] and set(new["required"])<=set(b),"inventory mismatch")
    need(sum(v[0] for v in b.values())==29733964 and all(g.safe(p) and n>0 and re.fullmatch("[0-9a-f]{64}",h) for p,(n,h) in b.items()),"unsafe asset")
    return old,new
def fixed_tree(new):
    need(g.git("rev-parse","HEAD^").decode().strip()==BASE,"normal release parent mismatch")
    need(set(g.git("diff","--no-renames","--name-only",BASE,"HEAD").decode().splitlines())==CHANGED|CODE|{OLD},"release-only delta violated")
    need(g.git("status","--porcelain","--untracked-files=no").strip()==b"","tracked tree changed")
    tree=set(g.git("ls-tree","-r","--name-only","HEAD").decode().splitlines());need(not tree&set(new["excluded"]),"excluded tracked")
    for p,(n,h) in g.entries(new).items():
        q=ROOT/p;need(p in tree and q.is_file() and not q.is_symlink() and q.stat().st_nlink==1,"unsafe source")
        raw=q.read_bytes();need(len(raw)==n and digest(raw)==h and raw==g.git("show","HEAD:"+p),"payload drift: "+p)
    need(g.git("rev-parse","HEAD:"+NEW).decode().strip()==NEW_BLOB and g.git("rev-parse",BASE+":"+OLD).decode().strip()==OLD_BLOB,"catalog blob changed")
    print("USUI_FIXED_TREE_PASS 99 exact bytes; 6 changed/93 unchanged; 23 excluded; five route-only files")
def build(new):
    stage=pathlib.Path(os.environ["RUNNER_TEMP"])/"usui-stage"
    need(not stage.exists(),"stage must be new")
    stage.mkdir(mode=0o700)
    for p in g.entries(new):
        dst=stage/p;dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes((ROOT/p).read_bytes())
    g.validate_stage(stage,new)
    with tempfile.TemporaryDirectory() as tmp:
        path=pathlib.Path(tmp)/"stage.tar"
        with tarfile.open(path,"w") as t:
            for p in g.entries(new):t.add(stage/p,arcname=p,recursive=False)
        with tarfile.open(path,"r") as t:
            got={}
            for x in t:
                need(x.isfile() and x.name not in got,"unsafe archive entry")
                got[x.name]=(x.size,digest(t.extractfile(x).read()))
            need(got==g.entries(new),"archive mismatch")
    print("USUI_STAGE_ARCHIVE_PASS 99 regular files; no extras")
def ledger():
    def read(commit,path):return list(csv.DictReader(io.StringIO(g.git("show",commit+":"+path).decode())))
    path="data/c-release/records.csv";old,new=read(BASE,path),read("HEAD",path)
    need(len(old)==len(new)==2495,"ledger counts")
    key=lambda r:(r["kind"],r["content_id"]);a={key(r):r for r in old};b={key(r):r for r in new}
    need(len(a)==len(b)==2495 and a.keys()==b.keys(),"ledger IDs")
    need(all(r["release_version"]==OLD_VERSION for r in old) and all(r["release_version"]==VERSION for r in new),"ledger version")
    norm=lambda r:{k:v for k,v in r.items() if k!="release_version"};k=("史跡",SRC)
    need({x for x in a if norm(a[x])!=norm(b[x])}=={k},"unexpected ledger delta")
    need(a[k]["approval_row"]=="4513" and a[k]["approval_version"]=="v1" and b[k]["approval_row"]=="4937" and b[k]["approval_version"]=="v3","ledger approval delta")
    need({x for x in norm(a[k]) if a[k][x]!=b[k][x]}=={"approval_row","approval_version"},"ledger content drift")
    x,y=read(BASE,"data/c-release/status.csv"),read("HEAD","data/c-release/status.csv")
    need(len(x)==len(y)==1 and x[0]["source_blob_sha"]==OLD_BLOB and y[0]["source_blob_sha"]==NEW_BLOB,"status blob drift")
    need(all(x[0][f]==y[0][f]==v for f,v in {"people":"95","histories":"1699","sites":"606","published_pins":"554","ledger_rows":"2495"}.items()),"status counts")
    p,q=json.loads(g.git("show",BASE+":"+OLD)),json.loads(g.git("show","HEAD:"+NEW))
    need(p["version"]==OLD_VERSION and q["version"]==VERSION,"catalog version")
    need(set(p)==set(q) and all(p[k]==q[k] for k in p if k not in ("version","sites")),"other catalog data changed")
    need(len(p["sites"])==len(q["sites"])==606,"site count")
    changed=[(a,b) for a,b in zip(p["sites"],q["sites"]) if a!=b]
    need(len(changed)==1 and changed[0][0]["siteId"]==changed[0][1]["siteId"]==SRC,"unexpected site delta")
    a,b=changed[0]
    need(all(a[k]==b[k] for k in ("point","personIds","approvedPersonIds","pinPersonIds","municipalityCodes","description","publicPin")) and a["pinReview"]["accessStatus"]==b["pinReview"]["accessStatus"]=="yellow" and b["pinReview"]["locationKind"]=="歴史地名参照点","site scope changed")
    print("USUI_LEDGER_PASS 2495/2495; one approval version only; Shigisan and all other content preserved")
def route(expected_main,get=g.api):
    r,p=get(""),get("/pages")
    need(r["full_name"]==g.REPO and r["default_branch"]=="main" and r["visibility"]=="public","repository changed")
    need(p["html_url"].rstrip("/")+"/"==g.ORIGIN and p.get("build_type")=="workflow","Pages route changed")
    need(get("/branches/main")["commit"]["sha"]==expected_main,"main changed")
def verify_history_runs(get=g.api):
    recovery.verify_failed(get);recovery.verify_success(get)
    r=get("/actions/runs/"+str(SUCCESS_RUN))
    need(r["id"]==SUCCESS_RUN and r["head_sha"]==BASE and r["status"]=="completed" and r["conclusion"]=="success" and r["event"]=="workflow_dispatch" and r["run_attempt"]==1 and r["actor"]["login"]==g.OWNER and r["path"]==recovery.WORKFLOW,"baseline successful run changed")
    j=get("/actions/runs/"+str(SUCCESS_RUN)+"/attempts/1/jobs?per_page=100")
    need(j["total_count"]==len(j["jobs"])==3 and {x["name"] for x in j["jobs"]}=={"package","deploy","postflight"} and all(x["conclusion"]=="success" and x["run_id"]==SUCCESS_RUN and x["head_sha"]==BASE and x["run_attempt"]==1 for x in j["jobs"]),"baseline jobs changed")
    d=next(x for x in j["jobs"] if x["name"]=="deploy")
    need(d["id"]==SUCCESS_JOB and d["started_at"]=="2026-12-10T12:41:57Z" and any(x["name"]=="Run actions/deploy-pages@v4" and x["conclusion"]=="success" for x in d["steps"]),"baseline deploy job changed")
def live_check(lock,extra=()):
    g.live(lock,list(extra)+list(CODE|recovery.CODE|g.CODE))
def validate_dispatch(e,expected_head,gid):
    need(e.get("GITHUB_REPOSITORY")==g.REPO and e.get("GITHUB_REF")=="refs/heads/main" and e.get("GITHUB_EVENT_NAME")=="workflow_dispatch" and e.get("GITHUB_SHA")==expected_head,"manual main-only gate")
    need(e.get("GITHUB_ACTOR")==g.OWNER and e.get("GITHUB_TRIGGERING_ACTOR")==g.OWNER and e.get("GITHUB_RUN_ATTEMPT")=="1","owner attempt gate")
    need(isinstance(gid,str) and re.fullmatch("USUI-RELEASE-[A-Za-z0-9_-]{8,80}",gid) and gid not in FORBIDDEN_IDS and gid==e.get("REQUESTED_GRANT_ID"),"requested grant mismatch")
def grant_fields(expected_head,expected_ref):
    return {"lot_id":LOT,"decision":"OWNER_APPROVED_SINGLE_SITE_CONDITIONAL","owner_approval_record":"C-USUI-OWNER-PUBLICATION-APPROVAL-20261211-v1","qa_decision":"MGMT-USUI-INDEPENDENT-QA-20261210-v1","resume_decision":"NORMAL-RELEASE-RESUME-SHIGISAN-20261210-v1","state":"ACTIVE","execution_enabled":True,"consumed":False,"max_attempts":1,"repository":g.REPO,"origin":g.ORIGIN,"baseline_main":BASE,"baseline_live_commit":BASE,"baseline_live_deployment_id":SUCCESS_ID,"baseline_live_success_run_id":SUCCESS_RUN,"baseline_live_success_job_id":SUCCESS_JOB,"baseline_live_blob":OLD_BLOB,"baseline_live_release":OLD_VERSION,"approval_row":4937,"source_id":SRC,"version":"v3","safety_color":"yellow","precision":"approximate","input_sha256":"39e2ff2a5b301372bac9e5af705324ae3f8b97c05211a1b2fd771ae6779e9652","manifest_sha256":"0b5bd57cc88cda0958c34eccf17387e88931981b02dec11c81f5dfb6b3a27a67","catalog_sha256":"b599ca8b387f08037e0d2f696870899d7b32166893a6fa4de22bf3b0c317e374","catalog_blob":NEW_BLOB,"release":VERSION,"deployment_commit":expected_head,"deployment_allowlist_sha256":LOCK_SHA,"workflow_ref":expected_ref,"run_id":None,"allowed_paths_count":99,"unchanged_paths_count":93,"excluded_paths_count":23}
def validate_grant(gr,e,limit,expected_head,expected_ref):
    gid=gr.get("grant_id","");validate_dispatch(e,expected_head,gid)
    fixed=grant_fields(expected_head,expected_ref)
    need(all(gr.get(k)==v and type(gr.get(k))==type(v) for k,v in fixed.items()),"inactive, consumed or mismatched grant")
    need(set(gr.get("changed_paths",[]))==CHANGED and len(gr["changed_paths"])==6,"grant scope")
    issued,activated,expires=[timestamp(gr[k]) for k in ("issued_at","activated_at","expires_at")]
    need(issued<=activated<=limit<expires<=issued+dt.timedelta(hours=24),"invalid or expired grant time")
    need(type(gr.get("preflight_run_id")) is int and gr["preflight_run_id"]>0,"preflight ID missing")
    need(isinstance(gr.get("activation_decision"),str) and re.fullmatch("MGMT-USUI-[A-Za-z0-9_-]+",gr["activation_decision"]),"independent activation missing")
    return gr["preflight_run_id"]
def check_dispatch_history(data,rid,h,gid):
    runs=data.get("workflow_runs",[])
    need(data.get("total_count")==len(runs)==1,"lot already dispatched or incomplete history")
    r=runs[0]
    need(r["id"]==rid and r["head_sha"]==h and r["display_title"]==PREFIX+gid and r["event"]=="workflow_dispatch" and r["run_attempt"]==1,"dispatch identity mismatch")
def context(phase,gid,get=g.api):
    h=head();rid=int(os.environ["GITHUB_RUN_ID"]);r=get("/actions/runs/"+str(rid))
    need(r["id"]==rid and r["head_sha"]==h and r["head_branch"]=="main" and r["event"]=="workflow_dispatch" and r["run_attempt"]==1 and r["path"]==WORKFLOW and r["actor"]["login"]==g.OWNER and r["triggering_actor"]["login"]==g.OWNER and r["display_title"]==PREFIX+gid,"run identity mismatch")
    need(os.environ.get("GITHUB_JOB")==phase,"job context mismatch")
    data=get("/actions/runs/"+str(rid)+"/attempts/1/jobs?per_page=100")
    jobs=data["jobs"];need(data["total_count"]==len(jobs)<=3 and len({j["name"] for j in jobs})==len(jobs) and set(j["name"] for j in jobs)<={"package","deploy","postflight"},"incomplete or ambiguous same-run jobs")
    by={j["name"]:j for j in jobs}
    need(phase in by and by[phase]["run_id"]==rid and by[phase]["run_attempt"]==1 and by[phase]["head_sha"]==h,"current job identity")
    ctx={"run":rid,"sha":h,"run_created":r["created_at"]}
    if phase!="package":
        p,d=by["package"],by["deploy"]
        need(p["run_id"]==d["run_id"]==rid and p["run_attempt"]==d["run_attempt"]==1 and p["head_sha"]==d["head_sha"]==h and p["status"]=="completed" and p["conclusion"]=="success","same-run package/deploy mismatch")
        need(p.get("completed_at") and d.get("started_at"),"job timestamps unavailable")
        ctx.update(package_completed=p["completed_at"],deploy_started=d["started_at"],deploy_job=d["id"])
        if phase=="postflight":need(d["status"]=="completed" and d["conclusion"]=="success","deploy job not successful")
    return ctx
def exclusive(rid,get=g.api):
    for state in ("in_progress","queued","waiting","requested","pending"):
        jobs=get("/actions/runs?status="+state+"&per_page=100")
        need(jobs["total_count"]==len(jobs["workflow_runs"]) and all(x["id"]==rid for x in jobs["workflow_runs"]),"another active run or incomplete list")
def preflight_proof(pid,h,get=g.api):
    checks=get("/actions/workflows/"+PREFLIGHT.split("/")[-1]+"/runs?event=push&per_page=100&head_sha="+h)
    need(any(x["id"]==pid and x["head_sha"]==h and x["head_branch"]==BRANCH and x["event"]=="push" and x["run_attempt"]==1 and x["status"]=="completed" and x["conclusion"]=="success" for x in checks["workflow_runs"]),"fixed Usui preflight absent")
def check_artifact(rid,get=g.api):
    a=get("/actions/runs/"+str(rid)+"/artifacts?per_page=100")
    need(a["total_count"]==len(a["artifacts"])==1,"artifact inventory mismatch")
    x=a["artifacts"][0];need(x["name"]=="github-pages" and x["expired"] is False and x["size_in_bytes"]>0,"same-run Pages artifact invalid")
def authorize(phase,old,new):
    h=head();grant=json.loads(os.environ.get(ENV,"{}"));gid=grant.get("grant_id","");pid=validate_grant(grant,os.environ,now(),h,ref())
    fixed_tree(new);route(h);verify_history_runs();preflight_proof(pid,h)
    ctx=context(phase,gid);rid=ctx["run"]
    check_dispatch_history(g.api("/actions/workflows/"+WORKFLOW.split("/")[-1]+"/runs?event=workflow_dispatch&per_page=100"),rid,h,gid)
    exclusive(rid);snap=None
    if phase=="deploy":
        snap=unpack_snapshot(os.environ["PACKAGE_SNAPSHOT"],os.environ["PACKAGE_SNAPSHOT_SHA"],rid,h,gid)
        need(snap["grant_sha256"]==digest(canonical(grant)),"grant changed between jobs")
        need(timestamp(ctx["run_created"])<=timestamp(snap["at"])<=timestamp(ctx["package_completed"]),"snapshot not produced by package job")
        check_artifact(rid)
    anchors,own=history_state(read_history(),phase,now(),ctx,snap)
    live_check(old,[NEW]);route(h);exclusive(rid)
    aa,oo=history_state(read_history(),phase,now(),ctx,snap)
    need(aa==anchors,"anchors changed during HTTP")
    if own:
        need(oo is not None and own["id"]==oo["id"] and oo["statuses"][-len(own["statuses"]):]==own["statuses"],"self history changed")
    validate_grant(grant,os.environ,now(),h,ref())
    if phase=="package":
        encoded,checksum=pack_snapshot(make_snapshot(aa,rid,h,now(),grant))
        with open(os.environ["GITHUB_OUTPUT"],"a") as f:f.write("snapshot="+encoded+"\nsnapshot_sha="+checksum+"\n")
        print("USUI_PACKAGE_GATE_PASS current baseline success, known historic failure/retired record; live 99/22; same-run grant snapshot")
    else:print("USUI_DEPLOY_GATE_PASS exact self record="+str(oo["id"] if oo else "absent")+"; snapshot, live 99/22 and exclusive gate")
def postflight(old,new):
    h=head();gid=os.environ["REQUESTED_GRANT_ID"];validate_dispatch(os.environ,h,gid);fixed_tree(new);ctx=context("postflight",gid)
    snap=unpack_snapshot(os.environ["PACKAGE_SNAPSHOT"],os.environ["PACKAGE_SNAPSHOT_SHA"],ctx["run"],h,gid)
    for i in range(3):
        try:
            route(h);verify_history_runs();_,own=history_state(read_history(),"postflight",now(),ctx,snap)
            live_check(new)
            print("USUI_POSTFLIGHT_PASS current successful deployment="+str(own["id"])+"; 99 SHA/23 exclusions; URL/root");return
        except Exception:
            if i==2:raise
            time.sleep(20)
def preflight(old,new):
    need(os.environ.get("GITHUB_REF")=="refs/heads/"+BRANCH and os.environ.get("GITHUB_EVENT_NAME")=="push","isolated preflight only")
    fixed_tree(new);ledger();build(new)
    subprocess.check_call(["node","scripts/export-c-release-ledger.cjs","--check"],cwd=ROOT)
    route(BASE);verify_history_runs();rows=read_history();history_state(rows,"package",now())
    live_check(old,[NEW]);route(BASE);need(read_history()==rows,"history changed during preflight")
    testspec=importlib.util.spec_from_file_location("regression",ROOT/TESTS)
    t=importlib.util.module_from_spec(testspec);testspec.loader.exec_module(t)
    t.run(sys.modules[__name__],rows,head(),ref())
    print("USUI_PREFLIGHT_PASS fixed 99 bytes; actual old live; state-machine regression; no upload/deploy/grant")
def main():
    old,new=read_locks();cmd=sys.argv[1]
    if cmd=="preflight":preflight(old,new)
    elif cmd in ("package","deploy"):authorize(cmd,old,new)
    elif cmd=="stage":fixed_tree(new);build(new)
    elif cmd=="postflight":postflight(old,new)
    else:raise RuntimeError("unknown mode")
if __name__=="__main__":
    try:main()
    except Exception as e:
        print("USUI_RELEASE_BLOCKED "+str(e)[:250],file=sys.stderr);sys.exit(1)
