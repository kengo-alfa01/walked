"""Usui release regressions: real baseline anchors, synthetic future deployment only."""
import contextlib,copy,datetime as dt,hashlib,io,json,os,urllib.error
def run(m,rows,h,workflow_ref):
    count={"positive":0,"negative":0};labels=[]
    def pos(label,fn):
        fn();count["positive"]+=1;labels.append("PASS "+label)
    def neg(label,fn):
        try:fn()
        except (RuntimeError,AssertionError,ValueError,KeyError,TypeError,IndexError):count["negative"]+=1;labels.append("REJECT "+label);return
        raise RuntimeError("negative case accepted: "+label)
    def changed(o,fn):
        x=copy.deepcopy(o);fn(x);return x
    anchor=copy.deepcopy(rows);rid=987654321;job=987654322;t=m.now()
    when=lambda n:(t-dt.timedelta(seconds=n)).isoformat()
    ctx={"run":rid,"sha":h,"run_created":when(90),"package_completed":when(60),"deploy_started":when(54),"deploy_job":job}
    gid="USUI-RELEASE-20261211-FIXTURE-v1"
    gr={**m.grant_fields(h,workflow_ref),"grant_id":gid,"changed_paths":sorted(m.CHANGED),"issued_at":when(180),"activated_at":when(120),"expires_at":(t+dt.timedelta(hours=1)).isoformat(),"activation_decision":"MGMT-USUI-SYNTHETIC-TESTONLY","preflight_run_id":123}
    snap=m.make_snapshot(anchor,rid,h,t-dt.timedelta(seconds=70),gr)
    url=m.job_url(rid,job)
    def stat(i,state,at,link=url,env=""):
        return {"id":i,"state":state,"created_at":at,"log_url":link,"target_url":link,"environment_url":env}
    own={"id":987654323,"sha":h,"ref":"main","environment":"github-pages","creator":m.g.OWNER,"created_at":when(59),"statuses":[stat(987654326,"in_progress",when(53)),stat(987654325,"queued",when(56)),stat(987654324,"waiting",when(58))]}
    dep=[own]+anchor
    done=changed(dep,lambda x:x[0]["statuses"].insert(0,stat(987654327,"success",when(20),env=m.g.ORIGIN)))
    retired=changed(done,lambda x:x[1]["statuses"].insert(0,stat(987654328,"inactive",when(19),m.job_url(m.SUCCESS_RUN,m.SUCCESS_JOB))))
    def check(r,phase="deploy",s=snap,c=ctx):return m.history_state(r,phase,t,c,s)
    pos("package current success plus known historical failure and retired success",lambda:check(anchor,"package"))
    pos("deploy own record absent",lambda:check(anchor))
    pos("deploy exact self waiting queued in_progress",lambda:check(dep))
    pos("deploy own pending only",lambda:check(changed(dep,lambda x:x[0].update(statuses=[stat(987654329,"pending",when(58))]))))
    pos("postflight exact current success",lambda:check(done,"postflight"))
    pos("postflight previous baseline becomes inactive after success",lambda:check(retired,"postflight"))
    neg("package unexpected self",lambda:check(dep,"package"))
    neg("duplicate self",lambda:check([own]+dep))
    neg("other deployment",lambda:check([dict(own,id=987654330)]+dep))
    for field,value in (("sha","0"*40),("creator","other"),("ref","qa"),("environment","other"),("created_at",when(91)),("created_at",when(10))):
        neg("self wrong "+field+" "+value[:15],lambda f=field,v=value:check(changed(dep,lambda x:x[0].update({f:v}))))
    for field,value in (("log_url",m.job_url(rid+1,job)),("target_url",m.job_url(rid,job+1)),("state","success"),("state","failure"),("state","inactive"),("state","unknown"),("environment_url",m.g.ORIGIN),("created_at",when(95)),("created_at",(t+dt.timedelta(minutes=1)).isoformat())):
        neg("self status "+field+" "+value[:25],lambda f=field,v=value:check(changed(dep,lambda x:x[0]["statuses"][0].update({f:v}))))
    neg("state regression",lambda:check(changed(dep,lambda x:x[0]["statuses"][0].update(state="waiting"))))
    neg("duplicate status ID",lambda:check(changed(dep,lambda x:x[0]["statuses"][0].update(id=x[0]["statuses"][1]["id"]))))
    neg("empty status history",lambda:check(changed(dep,lambda x:x[0].update(statuses=[]))))
    neg("missing current baseline",lambda:check([own]+anchor[1:]))
    neg("missing known failure",lambda:check([own,anchor[0],anchor[2]]))
    neg("missing retired baseline",lambda:check(dep[:-1]))
    neg("current baseline SHA changed",lambda:check(changed(dep,lambda x:x[1].update(sha=h))))
    neg("current baseline no longer successful",lambda:check(changed(dep,lambda x:x[1]["statuses"][0].update(state="failure"))))
    neg("current baseline URL changed",lambda:check(changed(dep,lambda x:x[1]["statuses"][0].update(environment_url="https://example.invalid/"))))
    neg("known failure SHA changed",lambda:check(changed(dep,lambda x:x[2].update(sha=h))))
    neg("known failure terminal state changed",lambda:check(changed(dep,lambda x:x[2]["statuses"][0].update(state="success"))))
    neg("retired record changed",lambda:check(changed(dep,lambda x:x[3].update(sha=h))))
    neg("historical status ID drift",lambda:check(changed(dep,lambda x:x[2]["statuses"][0].update(id=987654331))))
    neg("snapshot history altered",lambda:check(dep,s=changed(snap,lambda x:x["anchors"][0]["statuses"][0].update(id=987654331))))
    neg("postflight self absent",lambda:check(anchor,"postflight"))
    neg("postflight self pending",lambda:check(dep,"postflight"))
    neg("postflight wrong URL",lambda:check(changed(done,lambda x:x[0]["statuses"][0].update(environment_url="https://example.invalid/")),"postflight"))
    neg("postflight old baseline inactive too soon",lambda:check(changed(retired,lambda x:x[1]["statuses"][0].update(created_at=when(30))),"postflight"))
    neg("deploy old baseline inactive",lambda:check(changed(dep,lambda x:x[1]["statuses"].insert(0,stat(987654332,"inactive",when(30),m.job_url(m.SUCCESS_RUN,m.SUCCESS_JOB))))))
    enc,sha=m.pack_snapshot(snap)
    pos("same-run snapshot checksum and grant binding",lambda:m.need(m.unpack_snapshot(enc,sha,rid,h,gid)["grant_sha256"]==m.digest(m.canonical(gr)),"grant hash"))
    neg("snapshot tampered checksum",lambda:m.unpack_snapshot(enc,"0"*64,rid,h,gid))
    neg("snapshot other run",lambda:m.unpack_snapshot(enc,sha,rid+1,h,gid))
    neg("snapshot other commit",lambda:m.unpack_snapshot(enc,sha,rid,"0"*40,gid))
    neg("snapshot other grant",lambda:m.unpack_snapshot(enc,sha,rid,h,gid+"-other"))
    page1=[{"id":i} for i in range(200,100,-1)];page2=[{"id":m.RETIRED_ID}]
    pos("history next page",lambda:m.need(len(m.full_list(lambda p:page1 if p.endswith("page=1") else page2,"/x",m.RETIRED_ID))==101,"pagination"))
    neg("history anchor missing",lambda:m.full_list(lambda p:[],"/x",m.RETIRED_ID))
    neg("history duplicate page",lambda:m.full_list(lambda p:page1,"/x",m.RETIRED_ID))
    e={"GITHUB_REPOSITORY":m.g.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_ACTOR":m.g.OWNER,"GITHUB_TRIGGERING_ACTOR":m.g.OWNER,"GITHUB_RUN_ATTEMPT":"1","GITHUB_SHA":h,"REQUESTED_GRANT_ID":gid}
    def auth(a=gr,b=e,n=t):return m.validate_grant(a,b,n,h,workflow_ref)
    pos("synthetic active grant only",lambda:auth())
    for key,val in (("state","ISSUED_PENDING_ROUTE_BINDING"),("state","CONSUMED"),("execution_enabled",False),("consumed",True),("max_attempts",2),("baseline_main","0"*40),("baseline_live_commit","0"*40),("baseline_live_deployment_id",m.FAILED_ID),("baseline_live_success_run_id",1),("baseline_live_success_job_id",1),("approval_row",4513),("version","v1"),("safety_color","red"),("precision","legacy"),("owner_approval_record",""),("qa_decision","old"),("resume_decision","old"),("deployment_commit","0"*40),("deployment_allowlist_sha256","0"*64),("workflow_ref","old"),("run_id",rid),("changed_paths",[]),("expires_at",(t+dt.timedelta(hours=25)).isoformat()),("activated_at",(t+dt.timedelta(hours=1)).isoformat()),("activation_decision",""),("preflight_run_id",None)):
        neg("grant "+key+" "+str(val)[:24],lambda k=key,v=val:auth({**gr,k:v}))
    for key,val in (("GITHUB_ACTOR","other"),("GITHUB_TRIGGERING_ACTOR","other"),("GITHUB_RUN_ATTEMPT","2"),("GITHUB_REF","refs/heads/qa"),("GITHUB_EVENT_NAME","push"),("GITHUB_SHA","0"*40),("REQUESTED_GRANT_ID","old")):
        neg("dispatch "+key,lambda k=key,v=val:auth(b={**e,k:v}))
    for old in m.FORBIDDEN_IDS:
        neg("old grant even if requested "+old,lambda v=old:auth({**gr,"grant_id":v},{**e,"REQUESTED_GRANT_ID":v}))
    neg("expired grant",lambda:auth(n=t+dt.timedelta(hours=2)))
    neg("empty grant",lambda:auth({}))
    run={"id":rid,"head_sha":h,"display_title":m.PREFIX+gid,"event":"workflow_dispatch","run_attempt":1}
    hist={"total_count":1,"workflow_runs":[run]}
    pos("one current dispatch",lambda:m.check_dispatch_history(hist,rid,h,gid))
    neg("second dispatch",lambda:m.check_dispatch_history({"total_count":2,"workflow_runs":[run,{**run,"id":rid+1}]},rid,h,gid))
    neg("dispatch history incomplete",lambda:m.check_dispatch_history({"total_count":2,"workflow_runs":[run]},rid,h,gid))
    neg("rerun",lambda:m.check_dispatch_history({"total_count":1,"workflow_runs":[{**run,"run_attempt":2}]},rid,h,gid))
    pos("exclusive current run",lambda:m.exclusive(rid,lambda p:{"total_count":1,"workflow_runs":[{"id":rid}]}))
    neg("other active run",lambda:m.exclusive(rid,lambda p:{"total_count":2,"workflow_runs":[{"id":rid},{"id":rid+1}]}))
    neg("incomplete active list",lambda:m.exclusive(rid,lambda p:{"total_count":2,"workflow_runs":[{"id":rid}]}))
    package_job={"id":987654340,"name":"package","run_id":rid,"run_attempt":1,"head_sha":h,"status":"completed","conclusion":"success","completed_at":ctx["package_completed"]}
    deploy_job={"id":job,"name":"deploy","run_id":rid,"run_attempt":1,"head_sha":h,"status":"in_progress","conclusion":None,"started_at":ctx["deploy_started"]}
    current={"id":rid,"head_sha":h,"head_branch":"main","event":"workflow_dispatch","run_attempt":1,"path":m.WORKFLOW,"actor":{"login":m.g.OWNER},"triggering_actor":{"login":m.g.OWNER},"display_title":m.PREFIX+gid,"created_at":ctx["run_created"]}
    def context(run=current,jobs=None):
        if jobs is None:jobs=[package_job,deploy_job]
        oldhead=m.head;oldenv={k:os.environ.get(k) for k in ("GITHUB_RUN_ID","GITHUB_JOB")}
        try:
            m.head=lambda:h;os.environ.update(GITHUB_RUN_ID=str(rid),GITHUB_JOB="deploy")
            return m.context("deploy",gid,lambda p:{"total_count":len(jobs),"jobs":jobs} if "/jobs?" in p else run)
        finally:
            m.head=oldhead
            for k,v in oldenv.items():
                if v is None:os.environ.pop(k,None)
                else:os.environ[k]=v
    pos("same-run API context actual deploy job ID",lambda:m.need(context()==ctx,"context"))
    neg("API context wrong attempt",lambda:context({**current,"run_attempt":2}))
    neg("API context wrong workflow",lambda:context({**current,"path":m.recovery.WORKFLOW}))
    neg("ambiguous deploy job",lambda:context(jobs=[package_job,deploy_job,{**deploy_job,"id":job+1}]))
    neg("wrong deploy job run",lambda:context(jobs=[package_job,{**deploy_job,"run_id":rid+1}]))
    neg("wrong job attempt",lambda:context(jobs=[package_job,{**deploy_job,"run_attempt":2}]))
    neg("package not successful",lambda:context(jobs=[{**package_job,"conclusion":"failure"},deploy_job]))
    artifact={"id":987654341,"name":"github-pages","expired":False,"size_in_bytes":100}
    pos("same-run artifact only",lambda:m.check_artifact(rid,lambda p:{"total_count":1,"artifacts":[artifact]}))
    neg("additional artifact",lambda:m.check_artifact(rid,lambda p:{"total_count":2,"artifacts":[artifact,{**artifact,"id":987654342}]}))
    neg("expired artifact",lambda:m.check_artifact(rid,lambda p:{"total_count":1,"artifacts":[{**artifact,"expired":True}]}))
    raw=b"TEST-ONLY";lock={"files":[{"path":"index.html","bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest()}],"excluded":["excluded.json"]}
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
    pos("HTTP synthetic correct bytes and exclusion",lambda:http())
    neg("HTTP digest guard refuses changed bytes",lambda:http(True))
    neg("HTTP exclusion guard refuses exposed file",lambda:http(False,True))
    for label in labels:print("USUI_REGRESSION "+label)
    print("USUI_REGRESSION_PASS "+json.dumps(count,sort_keys=True)+" actual historical anchors; synthetic future record; no grant or deployment")
