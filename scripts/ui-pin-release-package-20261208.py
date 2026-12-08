"""UI-PIN-PRIORITY-20261208-v1: exact allowlisted bytes; no deploy or settings mutation."""
import argparse, hashlib, json, os, pathlib, re, shutil, stat, subprocess, sys, tarfile, time, urllib.error, urllib.parse, urllib.request
P=pathlib.Path
ROOT=P(__file__).resolve().parent.parent
LOCK=ROOT/"docs/release-prep/20261208-ui-pin-priority-allowlist-lock.json"
BASE_LOCK=ROOT/"docs/rights-recovery/20261207-pages-allowlist-lock.json"
BASE_LOCK_SHA="45278ff7d492c630f9e5513b1a4f50e2515da0cd5c1da91cf416722a49c87a6d"
STAGE=ROOT/".ui-pin-release-stage"
PROOF=ROOT/".ui-pin-release-proof"
EXPECTED="48cc55162625c8ba2b5c81b31dc84ac0952353051304705950203f6f4328b901"
CONTENT="ff270d9b96e08d3ab523de878ee2af46e50924fb"
BASE="da7bf11f49c3bf1a938794c7c2b102d1fb2d6a08"
ORIGIN="https://kengo-alfa01.github.io/walked/"
def need(ok,msg):
    if not ok: raise RuntimeError(msg)
def digest(b): return hashlib.sha256(b).hexdigest()
def dump(obj): return (json.dumps(obj,ensure_ascii=False,indent=2)+"\n").encode("utf-8")
def git(*args): return subprocess.check_output(["git",*args],cwd=ROOT)
def read_lock():
    raw=LOCK.read_bytes(); need(digest(raw)==EXPECTED,"fixed allowlist SHA mismatch")
    m=json.loads(raw)
    need(m["schema"]=="UI-PIN-PRIORITY-20261208-v1" and m["candidateCommit"]==CONTENT and m["baseMain"]==BASE and m["origin"]==ORIGIN,"lock identity mismatch")
    paths=[x["path"] for x in m["files"]]
    need(len(paths)==99 and len(set(paths))==99 and paths==sorted(paths),"allowlist count/order mismatch")
    need(len(m["excluded"])==21 and len(set(m["excluded"]))==21 and not set(paths)&set(m["excluded"]),"exclusion mismatch")
    need(len(m["required"])==3 and set(m["required"])<=set(paths),"required asset mismatch")
    need(sum(x["bytes"] for x in m["files"])==29747041,"byte count mismatch")
    for x in m["files"]:
        q=pathlib.PurePosixPath(x["path"])
        need(not q.is_absolute() and q.as_posix()==x["path"] and all(p not in (".","..") and not p.startswith(".") for p in q.parts) and not x["path"].startswith(("docs/","scripts/","tests/","research/")) and re.fullmatch("[0-9a-f]{64}",x["sha256"]) and x["bytes"]>0,"unsafe lock path or digest")
    need(m.get("permissionToPublish") is False and m.get("dataFilesChanged")==0,"lock grants no publication")
    before=read_baseline_lock()
    old={f["path"]:(f["bytes"],f["sha256"]) for f in before["files"]}
    new={f["path"]:(f["bytes"],f["sha256"]) for f in m["files"]}
    need(old.keys()==new.keys() and before["excluded"]==m["excluded"] and before["required"]==m["required"],"baseline inventory changed")
    need({k for k in old if old[k]!=new[k]}=={"index.html","municipal-representative-pins.css","municipal-representative-pins.js"},"not exactly three UI changes")
    return m
def read_baseline_lock():
    raw=BASE_LOCK.read_bytes();need(digest(raw)==BASE_LOCK_SHA,"baseline lock digest mismatch")
    need(digest(git("show",BASE+":docs/rights-recovery/20261207-pages-allowlist-lock.json"))==BASE_LOCK_SHA,"baseline git lock mismatch")
    m=json.loads(raw);need(len(m["files"])==99 and len(m["excluded"])==21 and m["origin"]==ORIGIN,"baseline scope mismatch")
    return m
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
    for fixed in (BASE,CONTENT):
        need(subprocess.run(["git","merge-base","--is-ancestor",fixed,"HEAD"],cwd=ROOT).returncode==0,"fixed base or content commit is not ancestor")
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
    ap=ROOT/".ui-pin-release-local.tar"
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
def http_verify(urlbase, live=False, baseline=False):
    m=read_baseline_lock() if baseline else read_lock()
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
    probes=["docs/rights-recovery/20261207-pages-allowlist-lock.json","scripts/rights-pages-package-20261207.py","tests/rights-g4-geography.browser.cjs",".github/workflows/rights-pages-deploy-20261207.yml","docs/release-prep/20261208-ui-pin-priority-allowlist-lock.json","scripts/ui-pin-release-package-20261208.py","scripts/ui-pin-release-gate-20261208.py",".github/workflows/ui-pin-release-20261208.yml",".github/workflows/ui-pin-release-preflight-20261208.yml"]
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
    PROOF.mkdir(exist_ok=True);(PROOF/("baseline-live-http-proof.json" if baseline else ("live-http-proof.json" if live else "prefix-http-proof.json"))).write_bytes(dump(report))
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
    p=argparse.ArgumentParser();p.add_argument("command",choices=["build","verify","archive","serve","prefix-http","baseline-live-http","live-http"])
    mode=p.parse_args().command
    if mode=="build":build()
    elif mode=="verify":print("PAGES_STAGE_REVERIFY "+str(validate_stage(read_lock())))
    elif mode=="archive":archive()
    elif mode=="serve":serve()
    elif mode=="prefix-http":
        r=http_verify("http://127.0.0.1:8765/walked/");need(not r["failures"],"local prefix HTTP check failed");print("PAGES_PREFIX_HTTP_PASS 99 SHA; 21 excluded; 9 extra probes; entry")
    elif mode=="baseline-live-http":
        r=http_verify(ORIGIN,True,True);need(not r["failures"] and r["verifiedFiles"]==99,"current live baseline differs; stop")
        print("UI_PIN_BASELINE_LIVE_PASS: 99 SHA; 21 excluded; 9 extra probes; entry")
    elif mode=="live-http":
        # bounded CDN convergence checks; do not auto-rollback or re-deploy.
        for n in range(3):
            r=http_verify(ORIGIN,True)
            if not r["failures"]:print("PAGES_LIVE_HTTP_PASS 99 SHA; 21 excluded; 9 extra probes; entry");return
            if n<2:time.sleep(20)
        raise RuntimeError("live HTTP verification failed; stop further release and escalate")
if __name__=="__main__":
    try:main()
    except Exception as e:print("PAGES_PACKAGE_BLOCKED "+str(e)[:250],file=sys.stderr);sys.exit(1)
