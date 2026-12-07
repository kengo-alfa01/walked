"""One authorized finite maintenance operation. No main/candidate/settings/history changes.
Only safe metadata and executable dependency strings are inspected; old data archives are not downloaded."""
import base64, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
PLAN = json.loads(Path("docs/rights-recovery/20261207-archive-cleanup-authorized-scope.json").read_text())
OUT = Path(".archive-cleanup-proof"); OUT.mkdir(exist_ok=True)
RESULT = {"schema": PLAN["schema"], "runId": os.environ.get("GITHUB_RUN_ID"), "head": os.environ.get("GITHUB_SHA"),
          "main": PLAN["main"], "candidate": PLAN["candidate"], "branches": [], "artifacts": [],
          "globalChecks": {}, "noMainOrCandidateChanges": False, "historyRewrite": False}
URL = "https://api.github.com/repos/" + PLAN["repository"]
TOKEN = os.environ["GH_TOKEN"]
N = 0
class Block(Exception): pass
def save():
    (OUT/"archive-cleanup-result.json").write_text(json.dumps(RESULT, ensure_ascii=False, indent=2)+"\n")
def req(path, method="GET", allowed=(200,)):
    global N
    N += 1
    if N > 850: raise Block("bounded API request budget exceeded")
    if path != "" and not path.startswith("/"): raise Block("invalid relative endpoint")
    if method not in ("GET","DELETE"): raise Block("unsupported method")
    rq = urllib.request.Request(URL + path, method=method, headers={"Authorization":"Bearer "+TOKEN,
        "Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"walked-g4-archive-cleanup"})
    try:
        with urllib.request.urlopen(rq, timeout=30) as resp:
            status = resp.status; body=resp.read()
    except urllib.error.HTTPError as err:
        status=err.code; body=err.read()
    if status not in allowed: raise Block(method+" "+path+" HTTP "+str(status))
    return status, json.loads(body) if body and status==200 else None
def get(path): return req(path)[1]
def paged(path, key=None, maxpages=10):
    items=[]
    for p in range(1,maxpages+1):
        q=path+("&" if "?" in path else "?")+"per_page=100&page="+str(p)
        doc=get(q); batch=doc[key] if key else doc
        if not isinstance(batch,list): raise Block("incomplete list "+path)
        items.extend(batch)
        if len(batch)<100:
            if key and int(doc.get("total_count",len(items)))!=len(items):
                raise Block("changing list "+path)
            return items
    raise Block("pagination budget exceeded "+path)
def branchmap():
    b=paged("/branches",maxpages=3)
    if len({x["name"] for x in b})!=len(b): raise Block("branch list duplicate")
    return {x["name"]:x for x in b}
def sha(b): return b["commit"]["sha"]
def verify_base(b):
    if sha(b["main"])!=PLAN["main"] or sha(b[PLAN["candidateBranch"]])!=PLAN["candidate"]:
        raise Block("main or fixed candidate changed")
def running():
    result=[]
    for status in ("in_progress","queued","waiting","pending","requested"):
        result+=paged("/actions/runs?status="+status,"workflow_runs",maxpages=2)
    return [r for r in result if str(r.get("id"))!=os.environ.get("GITHUB_RUN_ID")]
def quote(s): return urllib.parse.quote(s,safe="")
def refs_on_open_prs(prs):
    return {x.get(side,{}).get("ref") for x in prs for side in ("head","base")}
def is_operational(path):
    if path.startswith((".github/workflows/",".github/actions/")) and path.endswith((".yml",".yaml",".js",".sh",".py",".cjs",".mjs")): return True
    if path.startswith(("scripts/","tools/","tests/")) and path.endswith((".js",".cjs",".mjs",".ts",".py",".sh",".yml",".yaml")): return True
    if path in ("package.json","vercel.json","wrangler.toml","wrangler.json","wrangler.jsonc","README.md","Makefile",".gitmodules","index.html"): return True
    return False
def load_tree(tip):
    try: t=get("/git/trees/"+tip+"?recursive=1")
    except Block:
        c=get("/git/commits/"+tip)
        t=get("/git/trees/"+c["tree"]["sha"]+"?recursive=1")
    if t.get("truncated"): raise Block("incomplete operational tree "+tip)
    return [x for x in t["tree"] if x["type"]=="blob" and is_operational(x["path"])]
def branch_trigger_only(path, text, name):
    # Historical workflow trigger or branch guard only is not an active runtime dependency.
    # Any checkout/fetch/download/other executable usage is conservatively retained.
    if not path.startswith(".github/workflows/"): return False
    lines=text.splitlines()
    for i,line in enumerate(lines):
        if name not in line: continue
        stripped=line.strip()
        if stripped.startswith("branches:") or (stripped.startswith("if:") and "github.ref" in stripped and "refs/heads/"+name in stripped):
            continue
        if stripped.startswith("-") and any(re.match(r"^\s*branches:\s*$",lines[k]) for k in range(max(0,i-4),i)) and stripped[1:].strip(" '\"")==name:
            continue
        return False
    return True
def artifact_upload_only(path,text,name):
    if not path.startswith(".github/workflows/"): return False
    lines=text.splitlines()
    for i,line in enumerate(lines):
        if name not in line: continue
        if not line.strip().startswith("name:"): return False
        preceding="\n".join(lines[max(0,i-5):i])
        if "actions/upload-artifact@" not in preceding: return False
    return True
def main():
    if os.environ.get("GITHUB_REPOSITORY")!=PLAN["repository"] or os.environ.get("GITHUB_REF")!="refs/heads/"+PLAN["maintenanceBranch"]:
        raise Block("incorrect execution branch/repository")
    if len(PLAN["branches"])!=41 or len(PLAN["artifacts"])!=2 or len({x["name"] for x in PLAN["branches"]})!=41:
        raise Block("authorized list count mismatch")
    forbidden={"main",PLAN["candidateBranch"],PLAN["maintenanceBranch"]}
    if any(t["name"] in forbidden for t in PLAN["branches"]): raise Block("protected target")
    repo=get(""); 
    if repo.get("default_branch")!="main" or repo.get("visibility")!="public": raise Block("repository changed")
    before=branchmap(); verify_base(before)
    prs=paged("/pulls?state=open",maxpages=3); openrefs=refs_on_open_prs(prs)
    active=running(); activerefs={x.get("head_branch") for x in active}
    # Pages and active deployment metadata are required; an unavailable check blocks deletion.
    pages=get("/pages")
    source=(pages.get("source") or {}).get("branch")
    deployment_refs=set()
    deployments=paged("/deployments",maxpages=5)
    latest={}
    for d in deployments:
        e=d.get("environment","")
        if e not in latest: latest[e]=d
    for d in latest.values():
        states=get("/deployments/"+str(d["id"])+"/statuses?per_page=1")
        if states and states[0].get("state") not in ("inactive","failure","error"):
            deployment_refs.add(d.get("ref"))
    if not source and not deployment_refs and pages.get("build_type")=="workflow":
        raise Block("Pages source/deployment unresolved")
    RESULT["globalChecks"].update({"branchesBefore":len(before),"openPRs":len(prs),"otherActiveRuns":len(active),
       "pagesSource":source,"pagesBuildType":pages.get("build_type"),"activeDeploymentRefs":sorted(x for x in deployment_refs if x)})
    target={t["name"]:t for t in PLAN["branches"]}
    checks={n:[] for n in target}; ac={x["id"]:[] for x in PLAN["artifacts"]}
    for n,t in target.items():
        b=before.get(n)
        if not b: checks[n].append("already absent at preflight");continue
        if sha(b)!=t["sha"]: checks[n].append("tip mismatch")
        if b.get("protected"): checks[n].append("protected branch")
        if n in openrefs: checks[n].append("open PR")
        if n in activerefs: checks[n].append("running or queued workflow")
        if n==source or n in deployment_refs: checks[n].append("Pages or active deployment reference")
        if t["basis"]=="merged-main":
            pr=get("/pulls/"+str(t["pr"]))
            if not (pr.get("merged_at") and pr.get("base",{}).get("ref")=="main" and pr.get("head",{}).get("sha")==t["sha"] and pr.get("head",{}).get("ref")==n):
                checks[n].append("merged PR identity mismatch")
        elif t["basis"]=="ancestor":
            diff=get("/compare/"+PLAN["main"]+"..."+t["sha"])
            if diff.get("ahead_by")!=0: checks[n].append("not a main ancestor")
        else: checks[n].append("unknown basis")
    if active:
        for a in PLAN["artifacts"]: ac[a["id"]].append("another workflow is active; artifact dependency unresolved")
    for a in PLAN["artifacts"]:
        st,o=req("/actions/artifacts/"+str(a["id"]),allowed=(200,404))
        if st==404: ac[a["id"]].append("already absent at preflight");continue
        run=o.get("workflow_run") or {}
        if not (o.get("name")==a["name"] and o.get("digest")==a["digest"] and run.get("id")==a["run"] and run.get("head_sha")==a["head"] and not o.get("expired")):
            ac[a["id"]].append("artifact identity/digest/state mismatch")
        rr=get("/actions/runs/"+str(a["run"]))
        if rr.get("status")!="completed" or rr.get("head_sha")!=a["head"]: ac[a["id"]].append("producer run mismatch")
    # Scan executable dependencies on every retained head, deduplicating blobs and trees.
    # This does not fetch approved catalogues, source records, old archives or screenshots.
    # Also scan any blocked target that remains. References within two deletable targets
    # do not constitute a surviving dependency; a retained target propagates its dependencies.
    kept={n for n in before if n not in target and n!=PLAN["maintenanceBranch"]}|{n for n,x in checks.items() if x and n in before}
    tree_cache={}; blob_cache={}; refs_by_head={}; art_by_head={}; scanned=set()
    pattern=re.compile("|".join(re.escape(n) for n in sorted(target,key=len,reverse=True)))
    def scan(n):
        if n in scanned: return
        tip=sha(before[n])
        if tip not in tree_cache: tree_cache[tip]=load_tree(tip)
        files=tree_cache[tip]; found={}; af={}
        for f in files:
            path=f["path"]; blob=f["sha"]
            if blob not in blob_cache:
                if f.get("size",0)>1024*1024: raise Block("oversize operational dependency "+path)
                v=get("/git/blobs/"+blob)
                if v.get("encoding")!="base64": raise Block("unknown blob encoding")
                data=base64.b64decode(v["content"])
                blob_cache[blob]=data.decode("utf-8",errors="strict")
            txt=blob_cache[blob]
            for match in set(pattern.findall(txt)):
                if match!=n and not branch_trigger_only(path,txt,match):
                    found.setdefault(match,set()).add(path)
            for a in PLAN["artifacts"]:
                if str(a["id"]) in txt or a["digest"] in txt or (a["name"] in txt and not artifact_upload_only(path,txt,a["name"])):
                    af.setdefault(a["id"],set()).add(path)
        refs_by_head[n]=found; art_by_head[n]=af; scanned.add(n)
    while True:
        pending=sorted(kept-scanned)
        if not pending: break
        for n in pending:
            scan(n)
            for dep,paths in refs_by_head[n].items():
                for path in sorted(paths):
                    reason="retained operational reference "+n+":"+path
                    if reason not in checks[dep]: checks[dep].append(reason)
                if dep in before: kept.add(dep)
            for aid,paths in art_by_head[n].items():
                for path in sorted(paths):
                    reason="retained operational reference "+n+":"+path
                    if reason not in ac[aid]: ac[aid].append(reason)
    RESULT["globalChecks"].update({"retainedOperationalHeadsScanned":len(scanned),"uniqueOperationalTrees":len(tree_cache),
        "uniqueOperationalBlobs":len(blob_cache),"scopeBranches":41,"scopeArtifacts":2,
        "preflightRequests":N,"externalDeploymentMetadataScope":"GitHub Pages and latest GitHub deployment per environment; external services not changed"})
    # Recheck the complete live base and any new PR or workflow before first deletion.
    now=branchmap();verify_base(now)
    if set(now)!=set(before) or any(sha(now[n])!=sha(before[n]) for n in before): raise Block("branch inventory changed during preflight")
    if refs_on_open_prs(paged("/pulls?state=open",maxpages=3))!=openrefs: raise Block("open PR set changed during preflight")
    if {r["id"] for r in running()}!={r["id"] for r in active}: raise Block("active workflow set changed during preflight")
    for t in PLAN["branches"]:
        n=t["name"]; record={"row":t["row"],"name":n,"expectedSha":t["sha"],"basis":t["basis"],"status":"retained","reasons":checks[n]}
        RESULT["branches"].append(record)
        if checks[n]: save();continue
        # No force push; verify exact ref again immediately before targeted DELETE.
        try:
            st,b=req("/branches/"+quote(n),allowed=(200,404))
            if st==404: record["status"]="already_absent";save();continue
            if sha(b)!=t["sha"] or b.get("protected"): record["reasons"].append("immediate tip/protection mismatch");save();continue
            req("/git/refs/heads/"+quote(n),method="DELETE",allowed=(204,))
            st,_=req("/branches/"+quote(n),allowed=(200,404))
            record["status"]="deleted_verified" if st==404 else "delete_not_verified"
        except Exception as e: record["status"]="blocked_or_error";record["reasons"].append(str(e)[:220])
        save()
    for a in PLAN["artifacts"]:
        record={"row":a["row"],"id":a["id"],"run":a["run"],"name":a["name"],"digest":a["digest"],"status":"retained","reasons":ac[a["id"]]}
        RESULT["artifacts"].append(record)
        if ac[a["id"]]:save();continue
        try:
            st,o=req("/actions/artifacts/"+str(a["id"]),allowed=(200,404))
            if st==404:record["status"]="already_absent";save();continue
            if o.get("digest")!=a["digest"] or o.get("name")!=a["name"] or (o.get("workflow_run") or {}).get("id")!=a["run"]:
                record["reasons"].append("immediate artifact identity mismatch");save();continue
            req("/actions/artifacts/"+str(a["id"]),method="DELETE",allowed=(204,))
            st,_=req("/actions/artifacts/"+str(a["id"]),allowed=(200,404))
            record["status"]="deleted_verified" if st==404 else "delete_not_verified"
        except Exception as e:record["status"]="blocked_or_error";record["reasons"].append(str(e)[:220])
        save()
    after=branchmap();verify_base(after)
    unexpected=set(before)-set(after)-set(target)
    modified=[n for n in after if n in before and sha(after[n])!=sha(before[n])]
    if unexpected or modified:raise Block("unexpected ref change")
    for rec in RESULT["branches"]:
        if rec["status"]=="deleted_verified" and rec["name"] in after:raise Block("deleted ref returned")
    RESULT["noMainOrCandidateChanges"]=True
    RESULT["globalChecks"].update({"branchesAfter":len(after),"unexpectedDeletedBranches":len(unexpected),"modifiedBranches":len(modified),"requests":N})
    RESULT["counts"]={"branchesDeleted":sum(x["status"]=="deleted_verified" for x in RESULT["branches"]),
      "artifactsDeleted":sum(x["status"]=="deleted_verified" for x in RESULT["artifacts"]),
      "branchesRetainedOrUnverified":sum(x["status"]!="deleted_verified" for x in RESULT["branches"]),
      "artifactsRetainedOrUnverified":sum(x["status"]!="deleted_verified" for x in RESULT["artifacts"])}
    RESULT["completed"]=True;save()
    print("G4_ARCHIVE_CLEANUP_RESULT "+json.dumps(RESULT["counts"]))
    print("G4_ARCHIVE_MAIN_CANDIDATE_UNCHANGED")
try:
    main()
except Exception as e:
    RESULT["completed"]=False;RESULT["blocker"]=str(e)[:350];save()
    print("G4_ARCHIVE_CLEANUP_BLOCKED "+RESULT["blocker"],file=sys.stderr)
    sys.exit(1)
