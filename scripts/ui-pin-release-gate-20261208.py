"""UI-PIN-PRIORITY-20261208-v1: fail closed; reads only, cannot issue a grant."""
import argparse, datetime as dt, json, os, pathlib, re, sys, urllib.error, urllib.request

REPO="kengo-alfa01/walked"
OWNER="kengo-alfa01"
BASE="da7bf11f49c3bf1a938794c7c2b102d1fb2d6a08"
CONTENT="ff270d9b96e08d3ab523de878ee2af46e50924fb"
LOCK="48cc55162625c8ba2b5c81b31dc84ac0952353051304705950203f6f4328b901"
ORIGIN="https://kengo-alfa01.github.io/walked/"
LOT="UI-PIN-PRIORITY-20261208-v1"
RESUME="NORMAL-RELEASE-RESUME-20261208-v1"
WORKFLOW="ui-pin-release-20261208.yml"
PREFIX="ui-pin-release:"
PREFLIGHT="/actions/workflows/ui-pin-release-preflight-20261208.yml/runs?event=push&per_page=100&head_sha="
PREP_BRANCH="qa/ui-pin-priority-20261208-release-prep"
GRANT_ENV="UI_PIN_PRIORITY_RELEASE_GRANT_JSON"
RUNS="/actions/workflows/"+WORKFLOW+"/runs?event=workflow_dispatch&per_page=100"
PROOF=pathlib.Path(".ui-pin-release-proof")

def need(ok, why):
    if not ok:
        raise RuntimeError(why)

def api(path):
    need(path=="" or path.startswith("/"),"invalid read endpoint")
    request=urllib.request.Request("https://api.github.com/repos/"+REPO+path,headers={
        "Authorization":"Bearer "+os.environ["GH_TOKEN"],
        "Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"})
    try:
        with urllib.request.urlopen(request,timeout=30) as f:
            return json.load(f)
    except urllib.error.HTTPError as e:
        raise RuntimeError("read-only metadata HTTP "+str(e.code)+" "+path) from None

def repo_and_route(get):
    repo=get("")
    pages=get("/pages")
    need(repo.get("full_name")==REPO and repo.get("default_branch")=="main" and repo.get("visibility")=="public","repository identity changed")
    need(str(pages.get("html_url","")).rstrip("/")+"/"==ORIGIN and pages.get("build_type")=="workflow","Pages origin or Actions route differs")
    return pages

def baseline_metadata(get):
    repo_and_route(get)
    need(get("/branches/main")["commit"]["sha"]==BASE,"baseline main moved")
    latest=get("/deployments?environment=github-pages&per_page=1")
    need(isinstance(latest,list) and len(latest)==1 and latest[0].get("environment")=="github-pages","latest Pages deployment unavailable")
    d=latest[0]
    need(d.get("sha")==BASE,"latest deployed SHA differs from baseline")
    statuses=get("/deployments/"+str(d["id"])+"/statuses?per_page=1")
    need(isinstance(statuses,list) and statuses and statuses[0].get("state")=="success","latest deployment not successful")
    report={"main":BASE,"origin":ORIGIN,"buildType":"workflow","deploymentId":d["id"],"deploymentSHA":d["sha"],"state":"success","permissionToPublish":False}
    PROOF.mkdir(exist_ok=True)
    (PROOF/"baseline-route.json").write_text(json.dumps(report,indent=2)+"\n")
    print("UI_PIN_BASELINE_ROUTE_PASS: fixed main and successful Pages deployment; read only")

def validate(env,get,now):
    need(env.get("GITHUB_REPOSITORY")==REPO and env.get("GITHUB_REF")=="refs/heads/main" and env.get("GITHUB_EVENT_NAME")=="workflow_dispatch","manual main-only gate")
    need(env.get("GITHUB_ACTOR")==OWNER and env.get("GITHUB_TRIGGERING_ACTOR")==OWNER,"owner-only dispatch")
    need(env.get("GITHUB_RUN_ATTEMPT")=="1","reruns forbidden")
    raw=env.get(GRANT_ENV,"")
    need(bool(raw),"no new lot grant")
    g=json.loads(raw)
    gid=g.get("grant_id","")
    need(isinstance(gid,str) and re.fullmatch(r"UI-PIN-RELEASE-[A-Za-z0-9_-]{8,80}",gid) and gid==env.get("REQUESTED_GRANT_ID"),"grant identity mismatch")
    required={"decision":"OWNER_PUBLICATION_APPROVED","lot":LOT,"resume_decision":RESUME,"repository":REPO,"origin":ORIGIN,"baseline_main":BASE,"content_commit":CONTENT,"allowlist_sha256":LOCK}
    need(all(g.get(k)==v for k,v in required.items()),"lot or grant scope mismatch")
    approval=g.get("approval_record","")
    need(isinstance(approval,str) and bool(approval.strip()) and len(approval)<=256,"explicit owner approval record missing")
    sha=g.get("deployment_commit","")
    need(isinstance(sha,str) and re.fullmatch(r"[0-9a-f]{40}",sha) and sha==env.get("GITHUB_SHA"),"deployment commit mismatch")
    need(g.get("preflight_commit")==sha,"preflight must cover exact deployment commit")
    preflight_id=g.get("preflight_run_id")
    need(type(preflight_id) is int and preflight_id>0,"preflight run ID missing")
    expires=dt.datetime.fromisoformat(g["expires_at"].replace("Z","+00:00"))
    need(expires.tzinfo is not None and now<expires<=now+dt.timedelta(hours=24),"expired or overlong grant")
    repo_and_route(get)
    need(get("/branches/main")["commit"]["sha"]==sha,"main changed")
    checked=get(PREFLIGHT+sha)
    checks=checked.get("workflow_runs",[])
    need(any(r.get("id")==preflight_id and r.get("head_sha")==sha and r.get("head_branch")==PREP_BRANCH and r.get("event")=="push" and r.get("status")=="completed" and r.get("conclusion")=="success" for r in checks),"exact preflight run not confirmed successful")
    history=get(RUNS)
    total=history.get("total_count")
    runs=history.get("workflow_runs")
    need(isinstance(total,int) and isinstance(runs,list) and total==len(runs) and total<=100,"one-time history incomplete")
    seen=False
    for run in runs:
        if str(run.get("id"))==env.get("GITHUB_RUN_ID"):
            need(run.get("display_title")==PREFIX+gid and run.get("head_sha")==sha,"current run identity differs")
            seen=True
        elif run.get("display_title")==PREFIX+gid:
            raise RuntimeError("grant already consumed by another run")
    need(seen,"current dispatch absent")
    return {"lot":LOT,"grantId":gid,"commit":sha,"allowlistSHA256":LOCK,"oneTimeChecked":True}

def self_test():
    now=dt.datetime(2026,12,8,3,0,tzinfo=dt.timezone.utc)
    head="a"*40
    gid="UI-PIN-RELEASE-TESTONLY01"
    g={"grant_id":gid,"decision":"OWNER_PUBLICATION_APPROVED","lot":LOT,"resume_decision":RESUME,"repository":REPO,"origin":ORIGIN,"baseline_main":BASE,"content_commit":CONTENT,"allowlist_sha256":LOCK,"deployment_commit":head,"preflight_commit":head,"preflight_run_id":123,"approval_record":"SYNTHETIC-TEST-ONLY","expires_at":"2026-12-08T04:00:00Z"}
    env={"GITHUB_REPOSITORY":REPO,"GITHUB_REF":"refs/heads/main","GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_ACTOR":OWNER,"GITHUB_TRIGGERING_ACTOR":OWNER,"GITHUB_RUN_ATTEMPT":"1","GITHUB_SHA":head,"GITHUB_RUN_ID":"2","REQUESTED_GRANT_ID":gid,GRANT_ENV:json.dumps(g)}
    repo={"full_name":REPO,"default_branch":"main","visibility":"public"}
    pages={"html_url":ORIGIN,"build_type":"workflow"}
    run={"id":2,"display_title":PREFIX+gid,"head_sha":head}
    responses={"":repo,"/pages":pages,"/branches/main":{"commit":{"sha":head}},RUNS:{"total_count":1,"workflow_runs":[run]},PREFLIGHT+head:{"workflow_runs":[{"id":123,"head_sha":head,"head_branch":PREP_BRANCH,"event":"push","status":"completed","conclusion":"success"}]}}
    def check(e=env,r=responses):
        return validate(e,lambda path:r[path],now)
    def with_grant(**values):
        return {**env,GRANT_ENV:json.dumps({**g,**values})}
    need(check()["oneTimeChecked"],"positive synthetic case failed")
    cases=[
        ({**env,GRANT_ENV:""},responses),
        ({**env,GRANT_ENV:"", "RIGHTS_RELEASE_GRANT_JSON":json.dumps(g)},responses),
        ({**env,"GITHUB_REF":"refs/heads/qa"},responses),
        ({**env,"GITHUB_EVENT_NAME":"push"},responses),
        ({**env,"GITHUB_ACTOR":"other"},responses),
        ({**env,"GITHUB_TRIGGERING_ACTOR":"other"},responses),
        ({**env,"GITHUB_RUN_ATTEMPT":"2"},responses),
        (with_grant(grant_id="RIGHTS-G5-TESTONLY01"),responses),
        (with_grant(decision="G5_PUBLICATION_APPROVED"),responses),
        (with_grant(lot="OTHER"),responses),
        (with_grant(resume_decision="OLD"),responses),
        (with_grant(approval_record=""),responses),
        (with_grant(allowlist_sha256="0"*64),responses),
        (with_grant(content_commit="0"*40),responses),
        (with_grant(baseline_main="0"*40),responses),
        (with_grant(preflight_commit="b"*40),responses),
        (with_grant(preflight_run_id=124),responses),
        (env,{**responses,PREFLIGHT+head:{"workflow_runs":[]}}),
        (env,{**responses,PREFLIGHT+head:{"workflow_runs":[{**responses[PREFLIGHT+head]["workflow_runs"][0],"conclusion":"failure"}]}}),
        (with_grant(deployment_commit="b"*40),responses),
        (with_grant(expires_at="2026-12-08T02:59:59Z"),responses),
        (with_grant(expires_at="2026-12-10T04:00:00Z"),responses),
        (env,{**responses,"/pages":{**pages,"build_type":"legacy"}}),
        (env,{**responses,"/pages":{**pages,"html_url":"https://example.invalid/"}}),
        (env,{**responses,"/branches/main":{"commit":{"sha":"b"*40}}}),
        (env,{**responses,RUNS:{"total_count":2,"workflow_runs":[{**run,"id":1},run]}}),
        (env,{**responses,RUNS:{"total_count":101,"workflow_runs":[run]}}),
        (env,{**responses,RUNS:{"total_count":1,"workflow_runs":[{**run,"head_sha":"b"*40}]}}),
        (env,{**responses,RUNS:{"total_count":0,"workflow_runs":[]}})
    ]
    for i,(e,r) in enumerate(cases):
        try:
            check(e,r)
        except Exception:
            continue
        raise RuntimeError("negative guard case passed "+str(i))
    PROOF.mkdir(exist_ok=True)
    (PROOF/"grant-self-test.json").write_text(json.dumps({"syntheticPositive":1,"negativeRejected":len(cases),"actualGrantIssued":False,"deployment":False},indent=2)+"\n")
    print("UI_PIN_GRANT_SELFTEST_PASS: 1 synthetic positive; "+str(len(cases))+" rejected; no grant issued")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("command",choices=["metadata","authorize","self-test"])
    command=p.parse_args().command
    if command=="self-test":
        self_test()
    elif command=="metadata":
        baseline_metadata(api)
    else:
        result=validate(os.environ,api,dt.datetime.now(dt.timezone.utc))
        print("UI_PIN_GRANT_PASS "+result["grantId"])

if __name__=="__main__":
    try:
        main()
    except Exception as e:
        print("UI_PIN_GATE_BLOCKED "+str(e)[:250],file=sys.stderr)
        sys.exit(1)
