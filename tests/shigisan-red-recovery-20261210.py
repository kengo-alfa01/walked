"""Regression fixtures: real historical anchors, synthetic own records only."""
import base64, contextlib, copy, datetime as dt, hashlib, io, json, os, urllib.error

def run(m,rows,h,workflow_ref):
    count={"positive":0,"negative":0}; labels=[]
    def pos(label,fn):
        fn();count["positive"]+=1;labels.append("PASS "+label)
    def neg(label,fn):
        try:fn()
        except (RuntimeError,AssertionError,ValueError,KeyError,TypeError,IndexError):count["negative"]+=1;labels.append("REJECT "+label);return
        raise RuntimeError("negative case accepted: "+label)
    def changed(o,fn):
        x=copy.deepcopy(o);fn(x);return x
    anchor=copy.deepcopy(rows);rid=987654321;job=987654322
    t=m.timestamp("2026-12-10T11:12:00Z")
    ctx={"run":rid,"sha":h,"run_created":"2026-12-10T11:10:00Z","package_completed":"2026-12-10T11:11:00Z","deploy_started":"2026-12-10T11:11:05Z","deploy_job":job}
    snap=m.make_snapshot(anchor,rid,h,m.timestamp("2026-12-10T11:10:30Z"))
    url=m.job_url(rid,job)
    def stat(i,state,at,link=url,env=""):
        return {"id":i,"state":state,"created_at":at,"log_url":link,"target_url":link,"environment_url":env}
    own={"id":987654323,"sha":h,"ref":"main","environment":"github-pages","creator":m.g.OWNER,"created_at":"2026-12-10T11:11:01Z","statuses":[stat(987654326,"in_progress","2026-12-10T11:11:06Z"),stat(987654325,"queued","2026-12-10T11:11:03Z"),stat(987654324,"waiting","2026-12-10T11:11:02Z")]}
    dep=[own]+anchor
    done=changed(dep,lambda x:x[0]["statuses"].insert(0,stat(987654327,"success","2026-12-10T11:11:30Z",env=m.g.ORIGIN)))
    retired=changed(done,lambda x:x[-1]["statuses"].insert(0,stat(987654328,"inactive","2026-12-10T11:11:31Z",m.job_url(m.SUCCESS_RUN,m.SUCCESS_JOB))))
    def check(r,phase="deploy",s=snap,c=ctx):return m.history_state(r,phase,t,c,s)
    pos("package real old success and known failure",lambda:check(anchor,"package"))
    pos("deploy own record absent",lambda:check(anchor))
    pos("deploy exact own record waiting queued in_progress",lambda:check(dep))
    pos("deploy own pending only",lambda:check(changed(dep,lambda x:x[0].update(statuses=[stat(987654329,"pending","2026-12-10T11:11:02Z")]))))
    pos("postflight exact self success",lambda:check(done,"postflight"))
    pos("postflight prior success becomes inactive",lambda:check(retired,"postflight"))
    neg("package unexpected self",lambda:check(dep,"package"))
    neg("duplicate self record",lambda:check([own]+dep))
    neg("other deployment",lambda:check([dict(own,id=987654330)]+dep))
    for field,val in (("sha","0"*40),("creator","other"),("ref","qa"),("environment","other"),("created_at","2026-12-10T11:09:00Z"),("created_at","2026-12-10T11:11:40Z")):
        neg("self wrong "+field+" "+val[:10],lambda f=field,v=val:check(changed(dep,lambda x:x[0].update({f:v}))))
    for field,val in (("log_url",m.job_url(rid+1,job)),("target_url",m.job_url(rid,job+1)),("state","success"),("state","failure"),("state","inactive"),("state","unknown"),("environment_url",m.g.ORIGIN),("created_at","2026-12-10T11:10:59Z"),("created_at","2026-12-10T11:13:00Z")):
        neg("self status "+field+" "+val[:24],lambda f=field,v=val:check(changed(dep,lambda x:x[0]["statuses"][0].update({f:v}))))
    neg("state regression",lambda:check(changed(dep,lambda x:x[0]["statuses"][0].update(state="waiting"))))
    neg("duplicate status id",lambda:check(changed(dep,lambda x:x[0]["statuses"][0].update(id=x[0]["statuses"][1]["id"]))))
    neg("empty status history",lambda:check(changed(dep,lambda x:x[0].update(statuses=[]))))
    neg("missing old successful record",lambda:check(dep[:-1]))
    neg("missing known failed record",lambda:check([own,anchor[-1]]))
    neg("old success SHA drift",lambda:check(changed(dep,lambda x:x[-1].update(sha=h))))
    neg("old success no longer success",lambda:check(changed(dep,lambda x:x[-1]["statuses"][0].update(state="failure"))))
    neg("old success URL drift",lambda:check(changed(dep,lambda x:x[-1]["statuses"][0].update(environment_url="https://example.invalid/"))))
    neg("known failed SHA drift",lambda:check(changed(dep,lambda x:x[-2].update(sha=h))))
    neg("known failure status changed",lambda:check(changed(dep,lambda x:x[-2]["statuses"][0].update(state="success"))))
    neg("historical status ID drift after snapshot",lambda:check(changed(dep,lambda x:x[-2]["statuses"][0].update(id=987654331))))
    neg("snapshot anchors altered",lambda:check(dep,s=changed(snap,lambda x:x["anchors"][0]["statuses"][0].update(id=987654331))))
    neg("postflight self absent",lambda:check(anchor,"postflight"))
    neg("postflight only pending",lambda:check(dep,"postflight"))
    neg("postflight success wrong URL",lambda:check(changed(done,lambda x:x[0]["statuses"][0].update(environment_url="https://example.invalid/")),"postflight"))
    neg("postflight premature old inactivity",lambda:check(changed(retired,lambda x:x[-1]["statuses"][0].update(created_at="2026-12-10T11:11:20Z")),"postflight"))
    neg("deploy old inactivity",lambda:check(changed(dep,lambda x:x[-1]["statuses"].insert(0,stat(987654332,"inactive","2026-12-10T11:11:20Z",m.job_url(m.SUCCESS_RUN,m.SUCCESS_JOB))))))
    enc,sha=m.pack_snapshot(m.make_snapshot(anchor,rid,h,m.now()))
    pos("same-run snapshot digest",lambda:m.unpack_snapshot(enc,sha,rid,h))
    neg("snapshot tampered digest",lambda:m.unpack_snapshot(enc,"0"*64,rid,h))
    neg("snapshot other run",lambda:m.unpack_snapshot(enc,sha,rid+1,h))
    neg("snapshot other commit",lambda:m.unpack_snapshot(enc,sha,rid,"0"*40))
    # Explicit history paging test: anchor after a full first page.
    page1=[{"id":i} for i in range(200,100,-1)]
    page2=[{"id":m.SUCCESS_ID}]
    pos("history next page",lambda:m.need(len(m.full_list(lambda p:page1 if p.endswith("page=1") else page2,"/x",m.SUCCESS_ID))==101,"pagination"))
    neg("history anchor missing",lambda:m.full_list(lambda p:[],"/x",m.SUCCESS_ID))
    neg("history duplicate page",lambda:m.full_list(lambda p:page1,"/x",m.SUCCESS_ID))
    gid="SHIGISAN-RECOVERY-SYNTHETIC-TESTONLY";e={"GITHUB_REPOSITORY":m.g.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_ACTOR":m.g.OWNER,"GITHUB_TRIGGERING_ACTOR":m.g.OWNER,"GITHUB_RUN_ATTEMPT":"1","GITHUB_SHA":h,"REQUESTED_GRANT_ID":gid}
    gr={"grant_id":gid,"supersedes_consumed_grant":m.OLD_GID,"lot_id":m.g.LOT,"decision":"OWNER_APPROVED_SINGLE_SITE_RECOVERY_CONDITIONAL","state":"ACTIVE","execution_enabled":True,"consumed":False,"max_attempts":1,"repository":m.g.REPO,"origin":m.g.ORIGIN,"baseline_main":m.PAYLOAD,"baseline_live_commit":m.LIVE,"baseline_live_deployment_id":m.SUCCESS_ID,"baseline_live_success_run_id":m.SUCCESS_RUN,"baseline_live_success_job_id":m.SUCCESS_JOB,"baseline_live_blob":"d57b7573771b4692abfc0f60bb13c5bb8e8c5110","baseline_live_release":"v2-approved-c-20261207-rights-recovery-95","known_failed_deployment_id":m.FAILED_ID,"known_failed_run_id":m.FAILED_RUN,"known_failed_job_id":m.FAILED_JOB,"known_failed_sha":m.PAYLOAD,"payload_commit":m.PAYLOAD,"approval_row":4925,"source_id":m.SRC,"version":"v5","safety_color":"red","input_sha256":"f158eaa2314d8858819c45d4a35d1f9a631acab4a6ec5c62e23d1fc23338fdab","manifest_sha256":"16d2ac2d68f5229eb823726b08b785f384a65b20b68b029c2ca96833811d7c92","catalog_sha256":"7a06535ad036e5c5e2648a9ce34e9fbeba31190252637c723c2bc953e93a5552","catalog_blob":"ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c","release":"v2-approved-c-20261209-shigisan-red-95","qa_decision":"MGMT-SHIGISAN-INDEPENDENT-QA-20261210-v1","deployment_commit":h,"deployment_allowlist_sha256":m.g.LOCK_SHA,"workflow_ref":workflow_ref,"run_id":None,"allowed_paths_count":99,"unchanged_paths_count":93,"excluded_paths_count":22,"changed_paths":sorted(m.g.CHANGED),"expires_at":m.EXPIRY.isoformat(),"activation_decision":"MGMT-SHIGISAN-SYNTHETIC-TESTONLY","preflight_run_id":123}
    tick=m.EXPIRY-dt.timedelta(hours=1)
    def auth(a=gr,b=e,n=tick,i=gid):return m.validate_grant(a,b,n,h,workflow_ref,i)
    pos("synthetic grant only",lambda:auth())
    for key,val in (("grant_id",m.OLD_GID),("state","ISSUED_PENDING_RECOVERY_BINDING"),("state","CONSUMED"),("execution_enabled",False),("consumed",True),("max_attempts",2),("baseline_main",m.LIVE),("baseline_live_commit",m.PAYLOAD),("baseline_live_deployment_id",m.FAILED_ID),("known_failed_deployment_id",m.SUCCESS_ID),("known_failed_run_id",1),("known_failed_job_id",1),("approval_row",4810),("version","v4"),("safety_color","yellow"),("deployment_commit","0"*40),("deployment_allowlist_sha256","0"*64),("workflow_ref","old"),("run_id",rid),("changed_paths",[]),("expires_at","2026-12-12T11:07:08Z"),("activation_decision",""),("preflight_run_id",None)):
        neg("grant "+key+" "+str(val)[:24],lambda k=key,v=val:auth({**gr,k:v}))
    for key,val in (("GITHUB_ACTOR","other"),("GITHUB_TRIGGERING_ACTOR","other"),("GITHUB_RUN_ATTEMPT","2"),("GITHUB_REF","refs/heads/qa"),("GITHUB_EVENT_NAME","push"),("GITHUB_SHA","0"*40),("REQUESTED_GRANT_ID",m.OLD_GID)):
        neg("dispatch "+key,lambda k=key,v=val:auth(b={**e,k:v}))
    neg("old grant even if requested",lambda:auth({**gr,"grant_id":m.OLD_GID}, {**e,"REQUESTED_GRANT_ID":m.OLD_GID},i=m.OLD_GID))
    neg("expired grant",lambda:auth(n=m.EXPIRY))
    neg("empty grant",lambda:auth({}))
    run={"id":rid,"head_sha":h,"display_title":m.PREFIX+gid,"event":"workflow_dispatch","run_attempt":1}
    hist={"total_count":1,"workflow_runs":[run]}
    pos("one current dispatch",lambda:m.check_dispatch_history(hist,rid,h,gid))
    neg("second dispatch same grant",lambda:m.check_dispatch_history({"total_count":2,"workflow_runs":[run,{**run,"id":rid+1}]},rid,h,gid))
    neg("history incomplete",lambda:m.check_dispatch_history({"total_count":2,"workflow_runs":[run]},rid,h,gid))
    neg("rerun",lambda:m.check_dispatch_history({"total_count":1,"workflow_runs":[{**run,"run_attempt":2}]},rid,h,gid))
    pos("exclusive current run",lambda:m.exclusive(rid,lambda p:{"total_count":1,"workflow_runs":[{"id":rid}]}))
    neg("other active run",lambda:m.exclusive(rid,lambda p:{"total_count":2,"workflow_runs":[{"id":rid},{"id":rid+1}]}))
    neg("incomplete active list",lambda:m.exclusive(rid,lambda p:{"total_count":2,"workflow_runs":[{"id":rid}]}))
    # Exercise current-run/job API identity using the same shape verified against the failed attempt.
    package_job={"id":987654340,"name":"package","run_id":rid,"run_attempt":1,"head_sha":h,"status":"completed","conclusion":"success","completed_at":ctx["package_completed"]}
    deploy_job={"id":job,"name":"deploy","run_id":rid,"run_attempt":1,"head_sha":h,"status":"in_progress","conclusion":None,"started_at":ctx["deploy_started"]}
    current={"id":rid,"head_sha":h,"head_branch":"main","event":"workflow_dispatch","run_attempt":1,"path":m.WORKFLOW,"actor":{"login":m.g.OWNER},"triggering_actor":{"login":m.g.OWNER},"display_title":m.PREFIX+m.GID,"created_at":ctx["run_created"]}
    def context(run=current,jobs=None):
        if jobs is None:jobs=[package_job,deploy_job]
        oldhead=m.head;oldenv={k:os.environ.get(k) for k in ("GITHUB_RUN_ID","GITHUB_JOB")}
        try:
            m.head=lambda:h;os.environ.update(GITHUB_RUN_ID=str(rid),GITHUB_JOB="deploy")
            return m.context("deploy",lambda p:{"total_count":len(jobs),"jobs":jobs} if "/jobs?" in p else run)
        finally:
            m.head=oldhead
            for k,v in oldenv.items():
                if v is None:os.environ.pop(k,None)
                else:os.environ[k]=v
    pos("same-run API context and actual deploy job ID",lambda:m.need(context()==ctx,"context"))
    neg("API context wrong run attempt",lambda:context({**current,"run_attempt":2}))
    neg("API context wrong workflow",lambda:context({**current,"path":m.g.WORKFLOW}))
    neg("API context ambiguous deploy job",lambda:context(jobs=[package_job,deploy_job,{**deploy_job,"id":job+1}]))
    neg("API context wrong deploy job run",lambda:context(jobs=[package_job,{**deploy_job,"run_id":rid+1}]))
    neg("API context wrong job attempt",lambda:context(jobs=[package_job,{**deploy_job,"run_attempt":2}]))
    neg("API context package not successful",lambda:context(jobs=[{**package_job,"conclusion":"failure"},deploy_job]))
    artifact={"id":987654341,"name":"github-pages","expired":False,"size_in_bytes":100}
    pos("same-run artifact only",lambda:m.check_artifact(rid,lambda p:{"total_count":1,"artifacts":[artifact]}))
    neg("old or additional artifact",lambda:m.check_artifact(rid,lambda p:{"total_count":2,"artifacts":[artifact,{**artifact,"id":987654342}]}))
    neg("expired artifact",lambda:m.check_artifact(rid,lambda p:{"total_count":1,"artifacts":[{**artifact,"expired":True}]}))
    # Exercise the actual HTTP digest/exclusion implementation with a tiny synthetic lock;
    # suppress its generic live PASS log to avoid treating a fixture as real evidence.
    raw=b"TEST-ONLY"; lock={"files":[{"path":"index.html","bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest()}],"excluded":["excluded.json"]}
    orig=m.g.urllib.request.build_opener
    class Response:
        status=200
        def __init__(self,b):self.b=b
        def __enter__(self):return self
        def __exit__(self,*a):return False
        def read(self):return self.b
    class Opener:
        def __init__(self,drift=False,exposed=False):self.drift=drift;self.exposed=exposed
        def open(self,req,timeout):
            if req.get_method()=="HEAD":
                if self.exposed and req.full_url.endswith("excluded.json"):return Response(b"")
                raise urllib.error.HTTPError(req.full_url,404,"not found",{},None)
            return Response(b"ALTERED" if self.drift else raw)
    def http(drift=False,exposed=False):
        m.g.urllib.request.build_opener=lambda *a:Opener(drift,exposed)
        try:
            with contextlib.redirect_stdout(io.StringIO()):m.live_check(lock)
        finally:m.g.urllib.request.build_opener=orig
    pos("HTTP synthetic correct bytes and excludes",lambda:http())
    neg("HTTP actual digest guard refuses altered bytes",lambda:http(True))
    neg("HTTP exclusion guard refuses exposed file",lambda:http(False,True))
    for label in labels:print("RECOVERY_REGRESSION "+label)
    print("RECOVERY_REGRESSION_PASS "+json.dumps(count,sort_keys=True)+" synthetic only; historical anchors from live API; no deployment")
