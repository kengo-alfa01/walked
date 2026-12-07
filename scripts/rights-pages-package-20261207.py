"""Fixed 99-file Pages package; no publication or configuration action in this script.
The lock digest was independently derived from the original metadata-only G4 proof.
Only the exact authorized content is copied; the old local-only proof itself is never uploaded as Pages."""
import argparse, hashlib, json, os, pathlib, re, shutil, stat, subprocess, sys, tarfile, time, urllib.error, urllib.parse, urllib.request
P=pathlib.Path
ROOT=P(__file__).resolve().parent.parent
LOCK=ROOT/"docs/rights-recovery/20261207-pages-allowlist-lock.json"
STAGE=ROOT/".pages-release-stage"
PROOF=ROOT/".pages-route-proof"
EXPECTED="45278ff7d492c630f9e5513b1a4f50e2515da0cd5c1da91cf416722a49c87a6d"
CONTENT="8bc8578dc5c9666be73337f60db9d2237002aa1a"
BASE="16846973d8c40b4ac219fec1837a2c68472c967d"
ORIGIN="https://kengo-alfa01.github.io/walked/"
def need(ok,msg):
    if not ok: raise RuntimeError(msg)
def digest(b): return hashlib.sha256(b).hexdigest()
def dump(obj): return (json.dumps(obj,ensure_ascii=False,indent=2)+"\n").encode("utf-8")
def git(*args): return subprocess.check_output(["git",*args],cwd=ROOT)
def read_lock():
    raw=LOCK.read_bytes(); need(digest(raw)==EXPECTED,"fixed allowlist SHA mismatch")
    m=json.loads(raw)
    need(m["schema"]=="RIGHTS-PAGES-ALLOWLIST-20261207-v1" and m["contentCommit"]==CONTENT and m["baseMain"]==BASE and m["origin"]==ORIGIN,"lock identity mismatch")
    paths=[x["path"] for x in m["files"]]
    need(len(paths)==99 and len(set(paths))==99 and paths==sorted(paths),"allowlist count/order mismatch")
    need(len(m["excluded"])==21 and len(set(m["excluded"]))==21 and not set(paths)&set(m["excluded"]),"exclusion mismatch")
    need(len(m["required"])==3 and set(m["required"])<=set(paths),"required asset mismatch")
    need(sum(x["bytes"] for x in m["files"])==29746249,"byte count mismatch")
    for x in m["files"]:
        q=pathlib.PurePosixPath(x["path"])
        need(not q.is_absolute() and q.as_posix()==x["path"] and all(p not in (".","..") and not p.startswith(".") for p in q.parts) and not x["path"].startswith(("docs/","scripts/","tests/","research/")) and re.fullmatch("[0-9a-f]{64}",x["sha256"]) and x["bytes"]>0,"unsafe lock path or digest")
    return m
def freeze():
    # Generated only from a fresh independent G4 local stage; the original
    # lock SHA was computed from artifact 16063644558 outside this runner.
    s=json.loads((ROOT/".g4-proof/stage-manifest.json").read_bytes())
    need(s.get("proofOnly") is True and s.get("stageContainsSixPendingLinks") is False and s.get("stageMustNotBeUploaded") is True,"G4 proof scope mismatch")
    m={"schema":"RIGHTS-PAGES-ALLOWLIST-20261207-v1","contentCommit":CONTENT,"baseMain":BASE,
       "sourceStageProofSHA256":"a5c6c632b29aa84f96a53cc4aa2d7ea81f42c9634b5ab63f14ab16c71dd6edaa","sourceStageArtifact":16063644558,
       "origin":ORIGIN,"files":[{k:f[k] for k in ("path","sha256","bytes")} for f in s["files"]],
       "excluded":sorted(s["deletedPaths"]),"required":sorted(f["path"] for f in s["paths"] if f["inStage"])}
    raw=dump(m); need(digest(raw)==EXPECTED,"generated lock does not match independently verified G4 manifest")
    if LOCK.exists(): need(LOCK.read_bytes()==raw,"existing lock differs")
    else: LOCK.write_bytes(raw)
    read_lock(); print("PAGES_LOCK_PASS "+EXPECTED)
def validate_stage(m):
    got={}
    for q in STAGE.rglob("*"):
        st=q.lstat()
        need(not q.is_symlink(),"symlink in stage")
        if stat.S_ISDIR(st.st_mode): continue
        need(stat.S_ISREG(st.st_mode) and st.st_nlink==1,"non-regular or hardlinked stage entry")
        rel=q.relative_to(STAGE).as_posix(); got[rel]=(st.st_size,digest(q.read_bytes()))
    want={x["path"]:(x["bytes"],x["sha256"]) for x in m["files"]}
    need(got==want,"stage paths/bytes mismatch")
    return len(got)
def build():
    m=read_lock()
    need(not STAGE.exists(),"release stage must be new")
    need(subprocess.run(["git","merge-base","--is-ancestor",CONTENT,"HEAD"],cwd=ROOT).returncode==0,"fixed content commit is not ancestor")
    tracked=set(git("ls-tree","-r","--name-only","HEAD").decode().splitlines())
    need(not set(m["excluded"])&tracked,"excluded tracked file resurrected")
    need(all(not (ROOT/x).exists() for x in m["excluded"]),"excluded local file resurrected")
    STAGE.mkdir()
    for f in m["files"]:
        name=f["path"]; src=ROOT/name
        need(name in tracked and src.is_file() and not src.is_symlink() and src.stat().st_nlink==1,"invalid source path "+name)
        raw=src.read_bytes()
        need(len(raw)==f["bytes"] and digest(raw)==f["sha256"],"source mismatch "+name)
        need(digest(git("show",CONTENT+":"+name))==f["sha256"],"fixed content bytes mismatch "+name)
        dst=STAGE/name;dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes(raw)
    n=validate_stage(m);print("PAGES_STAGE_PASS "+str(n)+" files; no extras; "+str(sum(x["bytes"] for x in m["files"]))+" bytes")
def archive():
    m=read_lock(); validate_stage(m);PROOF.mkdir(exist_ok=True)
    # Reproduce the regular-file tar layout used for Pages (no upload).
    ap=ROOT/".pages-route-local.tar"
    need(not ap.exists(),"archive already exists")
    subprocess.check_call(["tar","--dereference","--hard-dereference","--directory",str(STAGE),"-cf",str(ap),"."],cwd=ROOT)
    got={}
    with tarfile.open(ap,"r:") as t:
        for e in t:
            if e.isdir():continue
            need(e.isfile() and not e.issym() and not e.islnk(),"unsafe tar entry")
            name=e.name.removeprefix("./");need(name not in got,"duplicate tar entry")
            got[name]=(e.size,digest(t.extractfile(e).read()))
    need(got=={f["path"]:(f["bytes"],f["sha256"]) for f in m["files"]},"tar contents mismatch")
    report={"lockSHA256":EXPECTED,"contentCommit":CONTENT,"files":len(got),"bytes":sum(x[0] for x in got.values()),"excluded":21,"extraFiles":0,"localArchiveSHA256":digest(ap.read_bytes()),"noSymlinksOrHardlinks":True,"uploaded":False,"permissionToPublish":False}
    (PROOF/"package-proof.json").write_bytes(dump(report)); ap.unlink()
    print("PAGES_TAR_PASS: exact 99-file regular archive; no stage or archive upload")
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def http_verify(urlbase, live=False):
    m=read_lock()
    if live:need(urlbase==ORIGIN,"live origin differs")
    else:need(urlbase=="http://127.0.0.1:8765/walked/","local prefix mismatch")
    op=urllib.request.build_opener(NoRedirect)
    def request(rel, method):
        url=urlbase+urllib.parse.quote(rel,safe="/")
        r=urllib.request.Request(url,method=method,headers={"Cache-Control":"no-cache","Accept-Encoding":"identity","User-Agent":"walked-pages-release-byte-audit"})
        try:
            with op.open(r,timeout=35) as res: return res.status,res.read() if method=="GET" else b""
        except urllib.error.HTTPError as e:return e.code,b""
    bad=[];verified=0
    # Excluded paths use HEAD only; never read old restricted payloads.
    for p in m["excluded"]:
        code,_=request(p,"HEAD")
        if code not in (404,410): bad.append([p,code,"excluded"])
    probes=["docs/rights-recovery/20261207-pages-allowlist-lock.json","scripts/rights-pages-package-20261207.py","tests/rights-g4-geography.browser.cjs",".github/workflows/rights-pages-deploy-20261207.yml"]
    for p in probes:
        code,_=request(p,"HEAD")
        if code not in (404,410):bad.append([p,code,"extra probe"])
    # Only hash bytes of allowlisted paths; never log or save response bodies.
    for f in m["files"]:
        code,raw=request(f["path"],"GET")
        if code==200 and len(raw)==f["bytes"] and digest(raw)==f["sha256"]: verified+=1
        else:bad.append([f["path"],code,"allowed SHA/length mismatch"])
    root_code,root_bytes=request("","GET")
    index=next(f for f in m["files"] if f["path"]=="index.html")
    if root_code!=200 or digest(root_bytes)!=index["sha256"]:bad.append(["/",root_code,"entry mismatch"])
    report={"scope":"live" if live else "local-prefix","origin":urlbase,"verifiedFiles":verified,"excludedPaths":21,"extraProbeCount":len(probes),"failures":bad,"entryMatches":not any(x[0]=="/" for x in bad)}
    PROOF.mkdir(exist_ok=True);(PROOF/("live-http-proof.json" if live else "prefix-http-proof.json")).write_bytes(dump(report))
    return report
def serve():
    from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
    class H(SimpleHTTPRequestHandler):
        def translate_path(self,path):
            u=urllib.parse.urlsplit(path)
            if u.path=="/walked":path="/"
            elif u.path.startswith("/walked/"):path=u.path[len("/walked"):]
            return super().translate_path(path)
        def log_message(self,fmt,*args):pass
    os.chdir(STAGE)
    ThreadingHTTPServer(("127.0.0.1",8765),H).serve_forever()
def main():
    p=argparse.ArgumentParser();p.add_argument("command",choices=["freeze","build","verify","archive","serve","prefix-http","live-http"])
    mode=p.parse_args().command
    if mode=="freeze":freeze()
    elif mode=="build":build()
    elif mode=="verify":print("PAGES_STAGE_REVERIFY "+str(validate_stage(read_lock())))
    elif mode=="archive":archive()
    elif mode=="serve":serve()
    elif mode=="prefix-http":
        r=http_verify("http://127.0.0.1:8765/walked/");need(not r["failures"],"local prefix HTTP check failed");print("PAGES_PREFIX_HTTP_PASS 99 SHA; 21 excluded; 4 extra probes; entry")
    elif mode=="live-http":
        # bounded CDN convergence checks; do not auto-rollback or re-deploy.
        for n in range(3):
            r=http_verify(ORIGIN,True)
            if not r["failures"]:print("PAGES_LIVE_HTTP_PASS 99 SHA; 21 excluded; 4 extra probes; entry");return
            if n<2:time.sleep(20)
        raise RuntimeError("live HTTP verification failed; stop further release and escalate")
if __name__=="__main__":
    try:main()
    except Exception as e:print("PAGES_PACKAGE_BLOCKED "+str(e)[:250],file=sys.stderr);sys.exit(1)
