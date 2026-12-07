"""Read-only route metadata and fail-closed one-time release grant checks.
A missing grant is a hard failure. The grant is NOT created by this file.
Production requires owner-created repository variable and a manually dispatched main run."""
import argparse,datetime as dt,json,os,pathlib,re,sys,urllib.error,urllib.request
REPO="kengo-alfa01/walked"; OWNER="kengo-alfa01"
BASE="16846973d8c40b4ac219fec1837a2c68472c967d"
CONTENT="8bc8578dc5c9666be73337f60db9d2237002aa1a"
LOCK="45278ff7d492c630f9e5513b1a4f50e2515da0cd5c1da91cf416722a49c87a6d"
ORIGIN="https://kengo-alfa01.github.io/walked/"
FILE="rights-pages-deploy-20261207.yml"
PROOF=pathlib.Path(".pages-route-proof")
def need(v,m):
    if not v:raise RuntimeError(m)
def api(path):
    need(path=="" or path.startswith("/"),"bad read endpoint")
    r=urllib.request.Request("https://api.github.com/repos/"+REPO+path,headers={"Authorization":"Bearer "+os.environ["GH_TOKEN"],"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"})
    try:
        with urllib.request.urlopen(r,timeout=30) as f:return json.load(f)
    except urllib.error.HTTPError as e:raise RuntimeError("read metadata HTTP "+str(e.code)+" "+path) from None
def pages_url(p):return str(p.get("html_url","")).rstrip("/")+"/"
def collect(get):
    repo=get("");pages=get("/pages");m=get("/branches/main")
    need(repo.get("full_name")==REPO and repo.get("visibility")=="public" and repo.get("default_branch")=="main","repository identity changed")
    need(pages_url(pages)==ORIGIN,"Pages origin differs")
    # Only the latest Pages deployment is relevant; avoid an unbounded history scan.
    deployments=get("/deployments?environment=github-pages&per_page=1")
    need(isinstance(deployments,list) and len(deployments)<=1,"unexpected Pages deployment metadata")
    latest=deployments[0] if deployments else None
    need(latest and latest.get("environment")=="github-pages","latest Pages deployment metadata missing")
    st=get("/deployments/"+str(latest["id"])+"/statuses?per_page=1")
    need(isinstance(st,list) and st and st[0].get("state")=="success","latest Pages deployment not confirmed successful")
    return {"repo":repo["full_name"],"visibility":repo["visibility"],"main":m["commit"]["sha"],"origin":pages_url(pages),"buildType":pages.get("build_type"),"source":pages.get("source"),"latestDeployment":{"id":latest["id"],"ref":latest.get("ref"),"sha":latest.get("sha"),"state":st[0].get("state")}}
def preview(get):
    d=collect(get);need(d["main"]==BASE and d["buildType"]=="legacy" and (d["source"] or {}).get("branch")=="main" and (d["source"] or {}).get("path")=="/","current Pages source differs from fixed baseline")
    need(d["latestDeployment"]["ref"]=="main" or d["latestDeployment"]["sha"]==BASE,"current deployment ref differs")
    PROOF.mkdir(exist_ok=True);(PROOF/"pages-source-readonly.json").write_text(json.dumps(d,indent=2)+"\n")
    print("PAGES_ROUTE_METADATA_PASS: public; legacy/main root; fixed main; unchanged origin")
def validate(env,get,now):
    need(env.get("GITHUB_REPOSITORY")==REPO and env.get("GITHUB_REF")=="refs/heads/main" and env.get("GITHUB_EVENT_NAME")=="workflow_dispatch","manual main-only gate")
    need(env.get("GITHUB_ACTOR")==OWNER and env.get("GITHUB_TRIGGERING_ACTOR",OWNER)==OWNER,"owner-only gate")
    need(env.get("GITHUB_RUN_ATTEMPT")=="1","rerun forbidden")
    gtext=env.get("RIGHTS_RELEASE_GRANT_JSON","");need(bool(gtext),"no issued G5 grant")
    g=json.loads(gtext);gid=g.get("grant_id","")
    need(isinstance(gid,str) and re.fullmatch(r"RIGHTS-G5-[A-Za-z0-9_-]{8,80}",gid) and gid==env.get("REQUESTED_GRANT_ID"),"grant identity mismatch")
    need(g.get("decision")=="G5_PUBLICATION_APPROVED" and g.get("baseline_main")==BASE and g.get("content_commit")==CONTENT and g.get("allowlist_sha256")==LOCK and g.get("origin")==ORIGIN and g.get("repository")==REPO,"grant scope mismatch")
    sha=g.get("deployment_commit","");need(isinstance(sha,str) and re.fullmatch("[0-9a-f]{40}",sha) and sha==env.get("GITHUB_SHA"),"deployment commit mismatch")
    expires=dt.datetime.fromisoformat(g["expires_at"].replace("Z","+00:00"))
    need(expires.tzinfo is not None and now<expires<=now+dt.timedelta(hours=24),"expired or overlong execution grant")
    p=get("/pages");need(pages_url(p)==ORIGIN and p.get("build_type")=="workflow","Pages source must already be GitHub Actions at fixed URL")
    need(get("/branches/main")["commit"]["sha"]==sha,"main changed")
    repo=get("");need(repo.get("full_name")==REPO and repo.get("visibility")=="public" and repo.get("default_branch")=="main","repo scope changed")
    # Concurrency serializes all release runs. A previous use, including failed
    # runs, consumes this grant; history is read only and reruns are forbidden.
    prior=get("/actions/workflows/"+FILE+"/runs?event=workflow_dispatch&per_page=100")
    need(int(prior.get("total_count",0))<=100,"one-time grant run history incomplete")
    seen_current=False
    for r in prior.get("workflow_runs",[]):
        if str(r.get("id"))==env.get("GITHUB_RUN_ID"):seen_current=True;continue
        if r.get("display_title")=="rights-pages:"+gid:raise RuntimeError("grant already consumed by another run")
    need(seen_current,"current dispatch not visible in run history")
    return {"grantId":gid,"commit":sha,"allowlistSHA256":LOCK,"origin":ORIGIN,"manual":True,"oneTimeChecked":True}
def self_test():
    now=dt.datetime(2026,12,7,12,0,tzinfo=dt.timezone.utc);head="a"*40
    g={"grant_id":"RIGHTS-G5-TESTONLY01","decision":"G5_PUBLICATION_APPROVED","baseline_main":BASE,"content_commit":CONTENT,"deployment_commit":head,"allowlist_sha256":LOCK,"origin":ORIGIN,"repository":REPO,"expires_at":"2026-12-07T13:00:00Z"}
    env={"GITHUB_REPOSITORY":REPO,"GITHUB_REF":"refs/heads/main","GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_ACTOR":OWNER,"GITHUB_TRIGGERING_ACTOR":OWNER,"GITHUB_RUN_ATTEMPT":"1","GITHUB_SHA":head,"GITHUB_RUN_ID":"2","REQUESTED_GRANT_ID":g["grant_id"],"RIGHTS_RELEASE_GRANT_JSON":json.dumps(g)}
    responses={"/pages":{"html_url":ORIGIN,"build_type":"workflow"},"/branches/main":{"commit":{"sha":head}},"":{"full_name":REPO,"visibility":"public","default_branch":"main"},"/actions/workflows/"+FILE+"/runs?event=workflow_dispatch&per_page=100":{"total_count":1,"workflow_runs":[{"id":2,"display_title":"rights-pages:"+g["grant_id"]}]}}
    def run(e=env,r=responses):return validate(e,lambda path:r[path],now)
    need(run()["oneTimeChecked"],"synthetic success failed")
    cases=[({**env,"RIGHTS_RELEASE_GRANT_JSON":""},responses),({**env,"GITHUB_REF":"refs/heads/qa"},responses),({**env,"GITHUB_ACTOR":"not-owner"},responses),({**env,"GITHUB_RUN_ATTEMPT":"2"},responses),({**env,"GITHUB_SHA":"b"*40},responses),
           ({**env,"RIGHTS_RELEASE_GRANT_JSON":json.dumps({**g,"expires_at":"2026-12-07T11:59:59Z"})},responses),
           ({**env,"RIGHTS_RELEASE_GRANT_JSON":json.dumps({**g,"allowlist_sha256":"0"*64})},responses),
           (env,{**responses,"/pages":{"html_url":ORIGIN,"build_type":"legacy"}}),
           (env,{**responses,"/branches/main":{"commit":{"sha":"b"*40}}}),
           (env,{**responses,"/actions/workflows/"+FILE+"/runs?event=workflow_dispatch&per_page=100":{"total_count":2,"workflow_runs":[{"id":1,"display_title":"rights-pages:"+g["grant_id"]},{"id":2,"display_title":"rights-pages:"+g["grant_id"]}]}})]
    for i,(e,r) in enumerate(cases):
        try:run(e,r)
        except Exception:continue
        raise RuntimeError("negative guard case passed "+str(i))
    PROOF.mkdir(exist_ok=True);(PROOF/"grant-self-test.json").write_text(json.dumps({"syntheticPositive":1,"negativeRejected":len(cases),"actualGrantIssued":False,"deployment":False},indent=2)+"\n")
    print("PAGES_GRANT_SELFTEST_PASS: 1 positive synthetic, "+str(len(cases))+" rejected; no actual grant")
def main():
    p=argparse.ArgumentParser();p.add_argument("command",choices=["metadata","authorize","self-test"]);a=p.parse_args().command
    if a=="metadata":preview(api)
    elif a=="self-test":self_test()
    else:
        d=validate(os.environ,api,dt.datetime.now(dt.timezone.utc));print("PAGES_G5_GRANT_PASS "+d["grantId"])
if __name__=="__main__":
    try:main()
    except Exception as e:print("PAGES_GATE_BLOCKED "+str(e)[:250],file=sys.stderr);sys.exit(1)
