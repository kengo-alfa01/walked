"""Single-site recovery: verified state transitions, read-only gate, no grant issuance."""
import base64, copy, csv, datetime as dt, hashlib, importlib.util, io, json, os, pathlib, re, subprocess, sys, time

ROOT=pathlib.Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location("original",ROOT/"scripts/shigisan-red-release-20261210.py")
g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
need=g.need
PAYLOAD="5e069e49db001803a26c8f678f13d068ae2a126c"
LIVE="afc67fa68a3dbd41c5438ada7c17b25856bfe323"
SUCCESS_ID=8376679883; SUCCESS_RUN=48048649094; SUCCESS_JOB=147416538643
FAILED_ID=8438603911; FAILED_RUN=48530557741; FAILED_JOB=149096862519
FAILED_WORKFLOW=g.WORKFLOW
GID="SHIGISAN-RECOVERY-20261210-200708-v1"
OLD_GID="SHIGISAN-RELEASE-20261210-074156-v1"
EXPIRY=dt.datetime.fromisoformat("2026-12-11T11:07:08+00:00")
WORKFLOW=".github/workflows/shigisan-red-recovery-20261210.yml"
PREFLIGHT=".github/workflows/shigisan-red-recovery-preflight-20261210.yml"
SCRIPT="scripts/shigisan-red-recovery-20261210.py"
TESTS="tests/shigisan-red-recovery-20261210.py"
BRANCH="qa/shigisan-red-recovery-20261210-v1"
CODE={WORKFLOW,PREFLIGHT,SCRIPT,TESTS}
PREFIX="shigisan-red-recovery:"
ENV="SHIGISAN_RED_RECOVERY_GRANT_JSON"
SRC="sg2site-a-junkei-shigisan-20261112"
PENDING={"waiting":0,"pending":1,"queued":2,"in_progress":3}
RECORD_KEYS=("id","sha","ref","environment","created_at")
STATUS_KEYS=("id","state","created_at","log_url","target_url","environment_url")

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
    rows=full_list(get,"/deployments?environment=github-pages",SUCCESS_ID)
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
    need(len(rows)>=2 and [r["id"] for r in rows[-2:]]==[FAILED_ID,SUCCESS_ID],"known anchors changed")
    failed,success=rows[-2:]
    record_identity(failed,PAYLOAD);record_identity(success,LIVE)
    need(failed["created_at"]=="2026-12-10T10:58:59Z" and success["created_at"]=="2026-12-08T11:20:04Z","anchor creation changed")
    f=status_chain(failed,job_url(FAILED_RUN,FAILED_JOB),limit)
    need([x["state"] for x in f]==["waiting","queued","in_progress","failure"] and f[-1]["created_at"]=="2026-12-10T10:59:13Z","known failed history changed")
    pending_chain(f[:-1]);need(f[-1]["environment_url"] in ("",None),"known failure URL changed")
    s=status_chain(success,job_url(SUCCESS_RUN,SUCCESS_JOB),limit)
    inactive=None
    if post and s[-1]["state"]=="inactive":
        inactive=s.pop();need(inactive["environment_url"] in ("",None),"inactive URL changed")
    need([x["state"] for x in s]==["waiting","queued","in_progress","success"] and s[-1]["created_at"]=="2026-12-08T11:20:46Z" and s[-1]["environment_url"]==g.ORIGIN,"old successful history changed")
    pending_chain(s[:-1])
    anchors=copy.deepcopy(rows[-2:])
    if inactive:anchors[1]["statuses"]=anchors[1]["statuses"][1:]
    return anchors,inactive
def history_state(rows,phase,limit,ctx=None,snapshot=None):
    need(phase in ("package","deploy","postflight"),"invalid phase")
    need(len(rows) in ((2,) if phase=="package" else (2,3) if phase=="deploy" else (3,)),"unexpected new or missing deployment records")
    need(len({x["id"] for x in rows})==len(rows),"duplicate deployment")
    need(all(timestamp(a["created_at"])>=timestamp(b["created_at"]) for a,b in zip(rows,rows[1:])),"deployment order")
    anchors,inactive=check_anchors(rows,limit,phase=="postflight")
    if phase=="package":
        return anchors,None
    need(ctx is not None and snapshot is not None,"missing same-run snapshot")
    need(snapshot["anchors"]==anchors,"package history snapshot changed")
    if len(rows)==2:
        need(phase=="deploy" and inactive is None,"self deployment absent")
        return anchors,None
    own=rows[0];record_identity(own,ctx["sha"])
    created=timestamp(own["created_at"])
    need(timestamp(ctx["run_created"])<=timestamp(ctx["package_completed"])<=created<=timestamp(ctx["deploy_started"])+dt.timedelta(seconds=5) and created<=limit+dt.timedelta(seconds=5),"self deployment creation not bound to current job")
    ss=status_chain(own,job_url(ctx["run"],ctx["deploy_job"]),limit)
    if phase=="deploy":
        pending_chain(ss)
        need(inactive is None,"old success deactivated before publication")
    else:
        need(ss[-1]["state"]=="success" and ss[-1]["environment_url"]==g.ORIGIN,"current deployment not successful")
        pending_chain(ss[:-1])
        if inactive:need(timestamp(inactive["created_at"])>=timestamp(ss[-1]["created_at"]),"old success inactive too early")
    return anchors,own
def make_snapshot(anchors,rid,sha,limit):
    return {"schema":"SHIGISAN-RECOVERY-SNAPSHOT-v1","run":rid,"attempt":1,"sha":sha,"at":limit.isoformat(),"anchors":anchors}
def pack_snapshot(s):
    b=canonical(s);return base64.b64encode(b).decode(),digest(b)
def unpack_snapshot(encoded,checksum,rid,sha):
    b=base64.b64decode(encoded,validate=True)
    need(digest(b)==checksum,"snapshot digest mismatch")
    s=json.loads(b);need(canonical(s)==b and s["schema"]=="SHIGISAN-RECOVERY-SNAPSHOT-v1" and s["run"]==rid and s["attempt"]==1 and s["sha"]==sha,"snapshot run/commit mismatch")
    need(timestamp(s["at"])<=now()+dt.timedelta(seconds=5),"snapshot time mismatch")
    return s
def read_locks():
    old,new=g.locks()
    # All four new route paths and the original route files must never be served.
    return old,new
def fixed_tree(new):
    need(g.git("rev-parse","HEAD^").decode().strip()==PAYLOAD,"recovery parent mismatch")
    need(set(g.git("diff","--no-renames","--name-only",PAYLOAD,"HEAD").decode().splitlines())==CODE,"route-only delta violated")
    need(set(g.git("diff","--no-renames","--name-only",LIVE,PAYLOAD).decode().splitlines())==g.CHANGED|g.CODE|{g.OLD},"original payload delta changed")
    need(g.git("status","--porcelain","--untracked-files=no").strip()==b"","tracked tree changed")
    tree=set(g.git("ls-tree","-r","--name-only","HEAD").decode().splitlines());need(not tree&set(new["excluded"]),"excluded tracked")
    for p,(n,h) in g.entries(new).items():
        q=ROOT/p;need(p in tree and q.is_file() and not q.is_symlink() and q.stat().st_nlink==1,"unsafe source")
        raw=q.read_bytes()
        need(len(raw)==n and digest(raw)==h and raw==g.git("show","HEAD:"+p)==g.git("show",PAYLOAD+":"+p),"payload drift: "+p)
    need(g.git("rev-parse","HEAD:"+g.NEW).decode().strip()=="ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c","catalog changed")
    print("RECOVERY_FIXED_TREE_PASS 99 identical payload bytes; 22 exclusions; four route-only files")
def ledger():
    def read(commit,path):return list(csv.DictReader(io.StringIO(g.git("show",commit+":"+path).decode())))
    path="data/c-release/records.csv"
    old,new=read(LIVE,path),read(PAYLOAD,path)
    need(len(old)==len(new)==2495,"ledger counts")
    key=lambda r:(r["kind"],r["content_id"])
    a={key(r):r for r in old};b={key(r):r for r in new}
    need(len(a)==len(b)==2495 and a.keys()==b.keys(),"ledger IDs")
    need(all(r["release_version"]=="v2-approved-c-20261207-rights-recovery-95" for r in old) and all(r["release_version"]=="v2-approved-c-20261209-shigisan-red-95" for r in new),"ledger version")
    norm=lambda r:{k:v for k,v in r.items() if k!="release_version"}
    k=("史跡",SRC)
    need({x for x in a if norm(a[x])!=norm(b[x])}=={k},"unexpected ledger delta")
    need(a[k]["approval_row"]=="3575" and a[k]["approval_version"]=="v3" and b[k]["approval_row"]=="4925" and b[k]["approval_version"]=="v5","ledger approval delta")
    need({x for x in norm(a[k]) if a[k][x]!=b[k][x]}=={"approval_row","approval_version"},"ledger content/owner/earn drift")
    p="data/c-release/status.csv";x,y=read(LIVE,p),read(PAYLOAD,p)
    need(len(x)==len(y)==1 and x[0]["source_blob_sha"]=="d57b7573771b4692abfc0f60bb13c5bb8e8c5110" and y[0]["source_blob_sha"]=="ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c","status blob drift")
    need(all(x[0][f]==y[0][f]==v for f,v in {"people":"95","histories":"1699","sites":"606","published_pins":"554","ledger_rows":"2495"}.items()),"status counts")
    print("RECOVERY_LEDGER_PASS 2495/2495; one row approval version only; source CSVs distinct")
def route(expected_main,get=g.api):
    r,p=get(""),get("/pages")
    need(r["full_name"]==g.REPO and r["default_branch"]=="main" and r["visibility"]=="public","repository changed")
    need(p["html_url"].rstrip("/")+"/"==g.ORIGIN and p.get("build_type")=="workflow","Pages route changed")
    need(get("/branches/main")["commit"]["sha"]==expected_main,"main changed")
def verify_failed(get=g.api):
    r=get("/actions/runs/"+str(FAILED_RUN))
    need(r["id"]==FAILED_RUN and r["head_sha"]==PAYLOAD and r["event"]=="workflow_dispatch" and r["run_attempt"]==1 and r["status"]=="completed" and r["conclusion"]=="failure" and r["actor"]["login"]==g.OWNER and r["path"]==FAILED_WORKFLOW,"old failed run changed")
    need(r.get("display_title")=="shigisan-red-release:"+OLD_GID and r["triggering_actor"]["login"]==g.OWNER and r["head_branch"]=="main","old run identity")
    j=get("/actions/runs/"+str(FAILED_RUN)+"/attempts/1/jobs?per_page=100")
    matches=[x for x in j["jobs"] if x["name"]=="deploy"]
    need(j["total_count"]==len(j["jobs"]) and len(matches)==1,"known failed job missing/ambiguous")
    d=matches[0];need(d["id"]==FAILED_JOB and d["run_id"]==FAILED_RUN and d["run_attempt"]==1 and d["head_sha"]==PAYLOAD and d["status"]=="completed" and d["conclusion"]=="failure","known failed job changed")
    steps=[x for x in d["steps"] if x["name"]=="Run actions/deploy-pages@v4"]
    need(len(steps)==1 and steps[0]["conclusion"]=="skipped","known failed deploy action was not skipped")
def verify_success(get=g.api):
    r=get("/actions/runs/"+str(SUCCESS_RUN))
    need(r["id"]==SUCCESS_RUN and r["head_sha"]==LIVE and r["status"]=="completed" and r["conclusion"]=="success","old successful run changed")
    d=get("/actions/jobs/"+str(SUCCESS_JOB))
    need(d["id"]==SUCCESS_JOB and d["run_id"]==SUCCESS_RUN and d["head_sha"]==LIVE and d["status"]=="completed" and d["conclusion"]=="success","old successful job changed")
def live_check(lock,extra=()):
    g.live(lock,list(extra)+list(CODE))
def validate_dispatch(e,expected_head,gid=GID):
    need(e.get("GITHUB_REPOSITORY")==g.REPO and e.get("GITHUB_REF")=="refs/heads/main" and e.get("GITHUB_EVENT_NAME")=="workflow_dispatch" and e.get("GITHUB_SHA")==expected_head,"manual main-only gate")
    need(e.get("GITHUB_ACTOR")==g.OWNER and e.get("GITHUB_TRIGGERING_ACTOR")==g.OWNER and e.get("GITHUB_RUN_ATTEMPT")=="1","owner attempt gate")
    need(e.get("REQUESTED_GRANT_ID")==gid,"requested grant mismatch")
def validate_grant(gr,e,limit,expected_head,expected_ref,gid=GID):
    validate_dispatch(e,expected_head,gid)
    fixed={"grant_id":gid,"supersedes_consumed_grant":OLD_GID,"lot_id":g.LOT,"decision":"OWNER_APPROVED_SINGLE_SITE_RECOVERY_CONDITIONAL","state":"ACTIVE","execution_enabled":True,"consumed":False,"max_attempts":1,"repository":g.REPO,"origin":g.ORIGIN,"baseline_main":PAYLOAD,"baseline_live_commit":LIVE,"baseline_live_deployment_id":SUCCESS_ID,"baseline_live_success_run_id":SUCCESS_RUN,"baseline_live_success_job_id":SUCCESS_JOB,"baseline_live_blob":"d57b7573771b4692abfc0f60bb13c5bb8e8c5110","baseline_live_release":"v2-approved-c-20261207-rights-recovery-95","known_failed_deployment_id":FAILED_ID,"known_failed_run_id":FAILED_RUN,"known_failed_job_id":FAILED_JOB,"known_failed_sha":PAYLOAD,"payload_commit":PAYLOAD,"approval_row":4925,"source_id":SRC,"version":"v5","safety_color":"red","input_sha256":"f158eaa2314d8858819c45d4a35d1f9a631acab4a6ec5c62e23d1fc23338fdab","manifest_sha256":"16d2ac2d68f5229eb823726b08b785f384a65b20b68b029c2ca96833811d7c92","catalog_sha256":"7a06535ad036e5c5e2648a9ce34e9fbeba31190252637c723c2bc953e93a5552","catalog_blob":"ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c","release":"v2-approved-c-20261209-shigisan-red-95","qa_decision":"MGMT-SHIGISAN-INDEPENDENT-QA-20261210-v1","deployment_commit":expected_head,"deployment_allowlist_sha256":g.LOCK_SHA,"workflow_ref":expected_ref,"run_id":None,"allowed_paths_count":99,"unchanged_paths_count":93,"excluded_paths_count":22}
    need(all(gr.get(k)==v and type(gr.get(k))==type(v) for k,v in fixed.items()),"inactive, consumed or mismatched recovery grant")
    need(gid!=OLD_GID and set(gr.get("changed_paths",[]))==g.CHANGED and len(gr["changed_paths"])==6,"grant scope")
    need(timestamp(gr["expires_at"])==EXPIRY and limit<EXPIRY and EXPIRY<=limit+dt.timedelta(hours=24),"expired or altered grant")
    need(type(gr.get("preflight_run_id")) is int and gr["preflight_run_id"]>0,"preflight ID missing")
    need(isinstance(gr.get("activation_decision"),str) and gr["activation_decision"].startswith("MGMT-SHIGISAN-"),"independent activation missing")
    return gr["preflight_run_id"]
def check_dispatch_history(data,rid,h,gid=GID):
    runs=data.get("workflow_runs",[])
    need(data.get("total_count")==len(runs)==1,"recovery already dispatched or incomplete history")
    r=runs[0]
    need(r["id"]==rid and r["head_sha"]==h and r["display_title"]==PREFIX+gid and r["event"]=="workflow_dispatch" and r["run_attempt"]==1,"dispatch identity mismatch")
def context(phase,get=g.api):
    h=head();rid=int(os.environ["GITHUB_RUN_ID"]);r=get("/actions/runs/"+str(rid))
    need(r["id"]==rid and r["head_sha"]==h and r["head_branch"]=="main" and r["event"]=="workflow_dispatch" and r["run_attempt"]==1 and r["path"]==WORKFLOW and r["actor"]["login"]==g.OWNER and r["triggering_actor"]["login"]==g.OWNER and r["display_title"]==PREFIX+GID,"run identity mismatch")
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
    need(any(x["id"]==pid and x["head_sha"]==h and x["head_branch"]==BRANCH and x["event"]=="push" and x["run_attempt"]==1 and x["status"]=="completed" and x["conclusion"]=="success" for x in checks["workflow_runs"]),"fixed recovery preflight absent")
def check_artifact(rid,get=g.api):
    a=get("/actions/runs/"+str(rid)+"/artifacts?per_page=100")
    need(a["total_count"]==len(a["artifacts"])==1,"artifact inventory mismatch")
    x=a["artifacts"][0];need(x["name"]=="github-pages" and x["expired"] is False and x["size_in_bytes"]>0,"same-run Pages artifact invalid")
def authorize(phase,old,new):
    h=head();pid=validate_grant(json.loads(os.environ.get(ENV,"{}")),os.environ,now(),h,ref())
    fixed_tree(new);route(h);verify_failed();verify_success();preflight_proof(pid,h)
    ctx=context(phase);rid=ctx["run"]
    check_dispatch_history(g.api("/actions/workflows/"+WORKFLOW.split("/")[-1]+"/runs?event=workflow_dispatch&per_page=100"),rid,h)
    exclusive(rid)
    snap=None
    if phase=="deploy":
        snap=unpack_snapshot(os.environ["PACKAGE_SNAPSHOT"],os.environ["PACKAGE_SNAPSHOT_SHA"],rid,h)
        need(timestamp(ctx["run_created"])<=timestamp(snap["at"])<=timestamp(ctx["package_completed"]),"snapshot not produced by package job")
        check_artifact(rid)
    anchors,own=history_state(read_history(),phase,now(),ctx,snap)
    live_check(old,[g.NEW])
    route(h);exclusive(rid)
    aa,oo=history_state(read_history(),phase,now(),ctx,snap)
    need(aa==anchors,"anchors changed during HTTP")
    if own:
        need(oo is not None and own["id"]==oo["id"],"self record replaced")
        need(oo["statuses"][-len(own["statuses"]):]==own["statuses"],"self history changed")
    need(now()<EXPIRY,"grant expired during checks")
    if phase=="package":
        encoded,checksum=pack_snapshot(make_snapshot(aa,rid,h,now()))
        with open(os.environ["GITHUB_OUTPUT"],"a") as f:f.write("snapshot="+encoded+"\nsnapshot_sha="+checksum+"\n")
        print("RECOVERY_PACKAGE_GATE_PASS fixed old success and failed record; live 99/21; snapshot bound to current run")
    else:
        print("RECOVERY_DEPLOY_GATE_PASS exact self record="+str(oo["id"] if oo else "absent")+"; snapshot, old 99/21 and exclusive gate")
def postflight(old,new):
    h=head();validate_dispatch(os.environ,h);fixed_tree(new);ctx=context("postflight")
    snap=unpack_snapshot(os.environ["PACKAGE_SNAPSHOT"],os.environ["PACKAGE_SNAPSHOT_SHA"],ctx["run"],h)
    for i in range(3):
        try:
            route(h);verify_failed();verify_success();_,own=history_state(read_history(),"postflight",now(),ctx,snap)
            live_check(new)
            print("RECOVERY_POSTFLIGHT_PASS current successful deployment="+str(own["id"])+"; 99 SHA/22 exclusions; URL/root")
            return
        except Exception:
            if i==2:raise
            time.sleep(20)
def preflight(old,new):
    need(os.environ.get("GITHUB_REF")=="refs/heads/"+BRANCH and os.environ.get("GITHUB_EVENT_NAME")=="push","isolated preflight only")
    fixed_tree(new);ledger();g.build(new)
    subprocess.check_call(["node","scripts/export-c-release-ledger.cjs","--check"],cwd=ROOT)
    route(PAYLOAD);verify_failed();verify_success()
    rows=read_history();history_state(rows,"package",now());live_check(old,[g.NEW])
    route(PAYLOAD);need(read_history()==rows,"history changed during preflight")
    # Regression uses actual fixed historical records but never an active grant or deployment.
    testspec=importlib.util.spec_from_file_location("regression",ROOT/TESTS)
    t=importlib.util.module_from_spec(testspec);testspec.loader.exec_module(t)
    t.run(sys.modules[__name__],rows,head(),ref())
    print("SHIGISAN_RECOVERY_PREFLIGHT_PASS fixed 99 bytes; real old live; state-machine regression; no upload/deploy/grant")
def main():
    old,new=read_locks();cmd=sys.argv[1]
    if cmd=="preflight":preflight(old,new)
    elif cmd in ("package","deploy"):authorize(cmd,old,new)
    elif cmd=="stage":fixed_tree(new);g.build(new)
    elif cmd=="postflight":postflight(old,new)
    else:raise RuntimeError("unknown mode")
if __name__=="__main__":
    try:main()
    except Exception as e:
        print("SHIGISAN_RECOVERY_BLOCKED "+str(e)[:250],file=sys.stderr);sys.exit(1)
