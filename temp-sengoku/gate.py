"""Unsigned builds cannot publish. Only the owner-reviewed public key in lock is trusted."""
import base64, csv, datetime as dt, hashlib, io, json, os, pathlib, re, subprocess, sys, tarfile, time, urllib.request, urllib.error, urllib.parse
ROOT=pathlib.Path(__file__).resolve().parent.parent

LOCK='temp-sengoku/lock.json'; SCRIPT='temp-sengoku/gate.py'; WORKFLOW='.github/workflows/temp-sengoku.yml'
REPO='kengo-alfa01/walked'; OWNER='kengo-alfa01'; PREFIX='temp-sengoku:'; ORIGIN='https://kengo-alfa01.github.io/walked/'
BASE='c9df3e2568fc0be94e3be67a1e4a58a10967d0d0'
PARENT='84e52b25f40e1f748543835a9eba8defd66101c9'
LOT='674f10019517fd5e0c4fc9e25828508390c83ba79fd16907c24cfa9200e001e9'
GID=re.compile(r'TEMP-SENGOKU-C93-G3-[0-9a-f]{32}')
HEX=re.compile(r'[0-9a-f]{64}')
STATES=('in_progress','queued','waiting','requested','pending'); PENDING={'waiting':0,'pending':1,'queued':2,'in_progress':3}
def need(cond,msg):
    if not cond:raise RuntimeError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def canon(o):return json.dumps(o,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def iso(t):return t.astimezone(dt.timezone.utc).isoformat()
def ts(s):
    t=dt.datetime.fromisoformat(s.replace('Z','+00:00'));need(t.tzinfo is not None,'timezone missing');return t
def now():return dt.datetime.now(dt.timezone.utc)
def git(*a):return subprocess.check_output(['git',*a],cwd=ROOT,stderr=subprocess.DEVNULL)
def head():return git('rev-parse','HEAD').decode().strip()
def safe(p):return isinstance(p,str) and bool(p) and not p.startswith('/') and all(x not in ('','.','..') for x in p.split('/')) and not re.search(r'[\\\x00-\x1f?#%]',p)
def entries(lock):
    files=lock['files'];out={x['path']:(x['bytes'],x['sha256']) for x in files}
    need(len(files)==len(out)==99,'99 unique files required')
    need(all(safe(p) and type(n) is int and n>0 and HEX.fullmatch(h) for p,(n,h) in out.items()),'unsafe inventory')
    ex=lock['excluded'];need(len(ex)==len(set(ex)) and all(safe(p) for p in ex) and not set(out)&set(ex),'invalid exclusions')
    return out
def sorted_digest(files):return sha(json.dumps([[p,n,h] for p,(n,h) in sorted(entries(files).items())],ensure_ascii=False,separators=(',',':')).encode())
def locks():
    raw=(ROOT/LOCK).read_bytes();need(raw==git('show','HEAD:'+LOCK),'lock working tree changed');lock=json.loads(raw)

    need(lock['baselineMain']==BASE,'baseline')
    old=lock['baseline']
    validate_inventory(lock,old);return lock,old,sha(raw)
def validate_inventory(lock,old):
    need(lock['oldDeploymentAnchors']==[{'id': 8602853652, 'run': 49821138939, 'job': 153504115267, 'sha': 'c9df3e2568fc0be94e3be67a1e4a58a10967d0d0', 'conclusion': 'success'}] and lock['baselineMain']==BASE and lock['baselineTree']=='1cee8a74477047830504a825abae73384c115acb','baseline identity')
    need(set(lock['changedPaths'])==set(['data/c-release/records.csv', 'data/c-release/status.csv', 'data/municipal-representative-release.json', 'index.html', 'sengoku-v2-core.js']+[lock['catalogPath']]) and HEX.fullmatch(lock['manifestSHA256']) and lock['maxGrantMinutes']==60,'payload identity')
    a,b=entries(old),entries(lock);need(sha(canon(old))=='db1eeba2804543dfc6e9f0feaa2ad4d13115086465abbd4fd84da1b382b6d175' and lock['removedPaths']==['sengoku/v2/approved-c-20261213-kono-related1-96.json'] and set(lock['excluded'])==set(old['excluded'])|set(lock['removedPaths']),'excluded delta')
    need(set(a)-set(b)==set(lock['removedPaths']) and set(b)-set(a)=={lock['catalogPath']},'catalog replacement')
    need({p for p in b if p not in a or a[p]!=b[p]}==set(lock['changedPaths']) and len(lock['changedPaths'])==6,'changed path scope')
    need(set(lock['routeFiles'])=={LOCK,SCRIPT,WORKFLOW},'route file scope');need(all(p not in b for p in lock['routeFiles']),'route file in payload')
    need(set(lock['removedPaths'])<=set(lock['excluded']),'old catalog included');return True
def verify_dir(root,lock,strict=False):
    root=pathlib.Path(root);a=entries(lock)
    for p,(n,h) in a.items():
        q=root/p;need(q.is_file() and not q.is_symlink() and all(not x.is_symlink() for x in q.parents if x!=root.parent),'unsafe/missing file: '+p);b=q.read_bytes();need(len(b)==n and sha(b)==h,'byte mismatch: '+p)
    if strict:need({str(x.relative_to(root)) for x in root.rglob('*') if x.is_file() or x.is_symlink()}==set(a),'extra/missing payload paths')
    if strict:need(not any((root/p).exists() for p in lock['excluded']),'excluded path present')
    return True
def stage(root,lock,dst):
    dst=pathlib.Path(dst);need(not dst.exists(),'stage must be new');dst.mkdir(mode=0o700)
    for p in entries(lock):
        q=dst/p;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes((pathlib.Path(root)/p).read_bytes())
    verify_dir(dst,lock,True)
    return dst
def check_tree(lock):
    h=head();need(git('rev-parse',h+'^').decode().strip()==PARENT,'wrong parent');need(git('rev-parse',BASE+'^{tree}').decode().strip()==lock['baselineTree'],'baseline tree changed')
    need(set(git('diff','--no-renames','--name-only',BASE,PARENT).decode().splitlines())==set(lock['changedPaths']+[LOCK,SCRIPT]),'tree delta scope');need(not git('status','--porcelain','--untracked-files=no').strip(),'dirty checkout')
    need(git('rev-list','--parents','-n','1',h).decode().split()==[h,PARENT],'merge refused')
    need(git('show','-s','--format=%P',PARENT).decode().split()==[BASE],'old parent')
    need(git('rev-parse',PARENT+'^{tree}').decode().strip()=='b6647ad89104a2c0b75296aea382bf562943814d','fix3 tree')
    need(set(git('diff','--no-renames','--name-only',PARENT,h).decode().splitlines())=={LOCK,SCRIPT,WORKFLOW},'management only')
    prior=json.loads(git('show',PARENT+':'+LOCK))
    need(lock==dict(prior,verificationKey=lock.get('verificationKey'),scheme='sengoku-fix3-ed25519-v1'),'inventory drift')
    verify_dir(ROOT,lock)
    for p in list(entries(lock))+lock['routeFiles']:need((ROOT/p).read_bytes()==git('show',h+':'+p),'checkout not committed: '+p)
    need(git('rev-parse',h+':'+lock['catalogPath']).decode().strip()==lock['catalogBlobSHA1'],'catalog blob');need(sha((ROOT/lock['catalogPath']).read_bytes())==lock['catalogRawSHA256'],'catalog raw')
    return h
def api(path):
    need(path.startswith('/') or path=='','invalid API path');token=os.environ.get('GH_TOKEN','');need(bool(token),'GH_TOKEN absent')
    req=urllib.request.Request('https://api.github.com/repos/'+REPO+path,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'temp-sengoku-readonly-gate'})
    with urllib.request.urlopen(req,timeout=30) as r:need(r.status==200,'API status');return json.load(r)
def inventory(get,path,stop=None):
    out=[];seen=set()
    for page in range(1,21):
        chunk=get(path+('&' if '?' in path else '?')+'per_page=100&page='+str(page));need(isinstance(chunk,list) and len(chunk)<=100,'incomplete history')
        for x in chunk:
            i=x.get('id');need(type(i) is int and i>0 and i not in seen,'bad history IDs');seen.add(i);out.append(x)
            if i==stop:return out
        if len(chunk)<100:need(stop is None,'anchor not found');return out
    raise RuntimeError('history bound exceeded')
def current_route(h,get=api):
    r,p=get(''),get('/pages');need(r['full_name']==REPO and r['default_branch']=='main' and r['visibility']=='public','repository identity');need(p['html_url'].rstrip('/')+'/'==ORIGIN and p['build_type']=='workflow','Pages route changed');need(get('/branches/main')['commit']['sha']==h,'main moved')
def read_history(lock,get=api):
    ids=lock['oldDeploymentAnchors'];rows=inventory(get,'/deployments?environment=github-pages',ids[-1]['id']);out=[]
    for d in rows:
        r={k:d[k] for k in ('id','sha','ref','environment','created_at')};r['creator']=d.get('creator',{}).get('login');r['statuses']=[{k:s.get(k) for k in ('id','state','created_at','log_url','target_url','environment_url')} for s in inventory(get,'/deployments/'+str(d['id'])+'/statuses')];out.append(r)
    return out
def job_url(run,job):return 'https://github.com/'+REPO+'/actions/runs/'+str(run)+'/job/'+str(job)
def chain(r,url,limit):
    ss=list(reversed(r['statuses']));need(bool(ss),'empty statuses');ids=[s['id'] for s in ss];need(all(type(i) is int and i>0 for i in ids) and len(ids)==len(set(ids)),'status ids')
    dates=[ts(s['created_at']) for s in ss];need(ts(r['created_at'])<=dates[0] and dates==sorted(dates) and dates[-1]<=limit+dt.timedelta(seconds=5),'status times');need(all(s['log_url']==s['target_url']==url for s in ss),'deployment job identity');return ss
def pending(ss):
    st=[s['state'] for s in ss];need(all(x in PENDING for x in st) and all(PENDING[a]<=PENDING[b] for a,b in zip(st,st[1:])) and all(s['environment_url'] in ('',None) for s in ss),'unexpected pending states')
def identity(r,h):need(r['sha']==h and r['ref']=='main' and r['environment']=='github-pages' and r['creator']==OWNER,'deployment identity')
def history_state(rows,lock,phase,limit,ctx=None,snapshot=None,expected_anchor_sha=None):
    need(phase in ('before','package','deploy','postflight'),'bad phase');a=lock['oldDeploymentAnchors'];n=len(a);need(len(rows) in ((n,) if phase in ('before','package') else (n,n+1) if phase=='deploy' else (n+1,)),'unexpected deployments');need(len({x['id'] for x in rows})==len(rows) and all(ts(x['created_at'])>=ts(y['created_at']) for x,y in zip(rows,rows[1:])),'history order/duplicate');anchors=json.loads(json.dumps(rows[-n:]));need([x['id'] for x in anchors]==[x['id'] for x in a],'anchor identity')
    inactive=None
    for i,(record,expected) in enumerate(zip(anchors,a)):
        identity(record,expected['sha']);ss=chain(record,job_url(expected['run'],expected['job']),limit)
        if ss[-1]['state']=='inactive':
            need(expected['conclusion']=='success' and (i>0 or phase=='postflight'),'unexpected inactive');need(ss[-1]['environment_url'] in ('',None),'inactive URL');ret=ss.pop();need(bool(ss),'missing terminal');need(ts(ret['created_at'])>=ts(ss[-1]['created_at']),'inactive early')
            if i==0:inactive=ret;record['statuses']=record['statuses'][1:]
        need(ss[-1]['state']==expected['conclusion'],'anchor result changed');need(ss[-1]['environment_url']==ORIGIN if expected['conclusion']=='success' else ss[-1]['environment_url'] in ('',None),'anchor URL');need(len(ss)>=2,'anchor status history incomplete');pending(ss[:-1])
    digest=sha(canon(anchors))
    if expected_anchor_sha is not None:need(digest==expected_anchor_sha,'grant anchor snapshot changed')
    if snapshot is not None:need(snapshot['anchorsSHA256']==digest,'same-run anchor snapshot changed')
    if len(rows)==n:need(inactive is None,'baseline deactivated');return digest,None
    need(ctx is not None and snapshot is not None,'same-run context required');own=rows[0];identity(own,ctx['sha']);t=ts(own['created_at']);need(ts(ctx['runCreated'])<=ts(ctx['packageCompleted'])<=t<=ts(ctx['deployStarted'])+dt.timedelta(seconds=5) and t<=limit+dt.timedelta(seconds=5),'own deployment not in current job window');ss=chain(own,job_url(ctx['run'],ctx['deployJob']),limit)
    if phase=='deploy':pending(ss);need(inactive is None,'baseline inactive before deploy')
    else:need(ss[-1]['state']=='success' and ss[-1]['environment_url']==ORIGIN and len(ss)>=2,'own deployment not successful');pending(ss[:-1]);need(inactive is None or ts(inactive['created_at'])>=ts(ss[-1]['created_at']),'baseline retired early')
    return digest,own

def exclusive(rid,get=api):
    for state in STATES:
        v=get('/actions/runs?status='+state+'&per_page=100');runs=v['workflow_runs'];need(v['total_count']==len(runs) and all(x['id']==rid for x in runs),'other active run or incomplete inventory')

def validate_grant(gr,e,lock,locksha,commit,tree,wfblob,limit):
    gid=gr.get('grantId','')
    need(GID.fullmatch(gid) and gid==e.get('REQUESTED_GRANT_ID'),'new grant only')
    fixed=dict(repository=REPO, candidateCommit=commit, candidateTree=tree, workflowBlob=wfblob,
        lockSHA256=locksha, manifestSHA256=lock['manifestSHA256'], baselineMain=BASE,
        branch='main',lotSHA256=LOT,parent=PARENT,scheme=lock['scheme'],generation=3, baselineSuccessDeployment=8602853652, state='CONSUMED', consumed=True, cancelled=False,
        ownerApproved=True, managementReleased=True, independentQA=True, maxAttempts=1,
        consumeOnAnyAttempt=True, reservationState='CONSUMED_FIRST_ATTEMPT')
    need(all(type(gr.get(k)) is type(v) and gr[k]==v for k,v in fixed.items()),'scope or authority')
    need(all(HEX.fullmatch(gr.get(k,'')) for k in ('ownerApprovalSHA256','routeEvidenceSHA256','baselineHistorySHA256','executionPrecheckSHA256','managementReleaseSHA256')), 'missing proofs')
    need(e.get('GITHUB_REPOSITORY')==REPO and e.get('GITHUB_REF')=='refs/heads/main' and e.get('GITHUB_EVENT_NAME')=='workflow_dispatch' and e.get('GITHUB_SHA')==commit and e.get('GITHUB_ACTOR')==e.get('GITHUB_TRIGGERING_ACTOR')==OWNER and e.get('GITHUB_RUN_ATTEMPT')=='1','owner/manual/main/attempt gate')
    need(set(gr)==set(fixed)|{'grantId','issuedAt','activatedAt','expiresAt','ownerApprovalSHA256','routeEvidenceSHA256','baselineHistorySHA256','executionPrecheckSHA256','managementReleaseSHA256','consumptionProof'},'unexpected fields')
    need(HEX.fullmatch(gr['consumptionProof']) and gr['baselineHistorySHA256']=='e1ac8cdbdf0581201a802b4176ff0dfaf4c7c5a00890a74e76af7666571742a2','history or proof')
    need(gr.get('reservationState')=='CONSUMED_FIRST_ATTEMPT' and gr.get('consumeOnAnyAttempt') is True,'exclusive reservation missing');issued,active,expiry=map(ts,(gr['issuedAt'],gr['activatedAt'],gr['expiresAt']));need(issued<=active<=limit<expiry<=issued+dt.timedelta(minutes=lock['maxGrantMinutes']),'grant expired/time invalid');return gid

def prior_dispatch(v,current=None):
    runs=v['workflow_runs']
    need(v['total_count']==len(runs)==1+int(current is not None),'unexpected dispatch count')
    old=[r for r in runs if r['id']==49821138939]
    need(len(old)==1,'prior run missing')
    x=old[0]
    need(x['path']==WORKFLOW and x['head_sha']==BASE and x['head_branch']=='main' and x['status']=='completed' and x['conclusion']=='success' and x['event']=='workflow_dispatch' and x['run_attempt']==1 and x['actor']['login']==OWNER and sha(x['display_title'].encode())=='438402d918e4cbfa0b1e50c1c919257ba411506caf5468d0062156058838ff96','prior dispatch changed')
    if current is not None:
        need(current!=x['id'] and sum(t['id']==current for t in runs)==1,'unknown or repeated dispatch')
    return x['display_title']

def dispatch_history(v,rid,h,gid):
    prior=prior_dispatch(v,rid)
    x,=[t for t in v['workflow_runs'] if t['id']==rid]
    need(x['actor']['login']==OWNER and h not in (BASE,PARENT) and prior!=PREFIX+gid and x['head_sha']==h and x['display_title']==PREFIX+gid and x['event']=='workflow_dispatch' and x['path']==WORKFLOW and x['head_branch']=='main' and x['run_attempt']==1,'dispatch identity mismatch')
def context(phase,gid,h,get=api,e=os.environ):
    rid=int(e['GITHUB_RUN_ID']);r=get('/actions/runs/'+str(rid));need(r['status']=='in_progress' and r['id']==rid and r['head_sha']==h and r['head_branch']=='main' and r['event']=='workflow_dispatch' and r['run_attempt']==1 and r['path']==WORKFLOW and r['actor']['login']==r['triggering_actor']['login']==OWNER and r['display_title']==PREFIX+gid and e['GITHUB_JOB']==phase,'run context mismatch')
    d=get('/actions/runs/'+str(rid)+'/attempts/1/jobs?per_page=100');j=d['jobs'];need(d['total_count']==len(j)<=3 and len({x['name'] for x in j})==len(j) and set(x['name'] for x in j)<={'package','deploy','postflight'},'job inventory');by={x['name']:x for x in j};need(phase in by and all(x['run_id']==rid and x['head_sha']==h and x['run_attempt']==1 for x in j),'job mismatch');ctx={'run':rid,'sha':h,'runCreated':r['created_at']}
    if phase!='package':
        p,z=by['package'],by['deploy'];need(p['status']=='completed' and p['conclusion']=='success' and p['completed_at'] and z['started_at'],'package/deploy identity');ctx.update(packageCompleted=p['completed_at'],deployStarted=z['started_at'],deployJob=z['id'])
        if phase=='postflight':need(z['status']=='completed' and z['conclusion']=='success','deploy not successful')
    return ctx

def snap_pack(gr,ctx,anchor,locksha,at):
    b=canon({'grantId':gr['grantId'],'grantSHA256':sha(canon(gr)),'run':ctx['run'],'attempt':1,'sha':ctx['sha'],'anchorsSHA256':anchor,'lockSHA256':locksha,'at':iso(at)});return base64.b64encode(b).decode(),sha(b)
def snap_unpack(encoded,digest,gr,ctx,locksha,limit,verify_grant=True):
    b=base64.b64decode(encoded,validate=True);need(sha(b)==digest,'snapshot hash');s=json.loads(b);need(canon(s)==b and s['grantId']==gr['grantId'] and s['run']==ctx['run'] and s['attempt']==1 and s['sha']==ctx['sha'] and s['lockSHA256']==locksha,'snapshot scope');need(ts(ctx['runCreated'])<=ts(s['at'])<=limit+dt.timedelta(seconds=5),'snapshot time');
    if 'packageCompleted' in ctx:need(ts(s['at'])<=ts(ctx['packageCompleted']),'snapshot after package')
    if verify_grant:need(s['grantSHA256']==sha(canon(gr)),'grant changed between jobs')
    return s

def check_artifact(rid,get=api):
    v=get('/actions/runs/'+str(rid)+'/artifacts?per_page=100');a=v['artifacts'];need(v['total_count']==len(a)==1 and a[0]['name']=='github-pages' and a[0]['expired'] is False and a[0]['size_in_bytes']>0,'same-run artifact identity')
def check_historical_runs(lock,get=api):
    for a in lock['oldDeploymentAnchors']:
        r=get('/actions/runs/'+str(a['run']));need(r['id']==a['run'] and r['head_sha']==a['sha'] and r['status']=='completed' and r['conclusion']==a['conclusion'] and r['event']=='workflow_dispatch' and r['run_attempt']==1 and r['actor']['login']==OWNER,'historical run changed')
        d=get('/actions/runs/'+str(a['run'])+'/attempts/1/jobs?per_page=100');need(d['total_count']==len(d['jobs']),'historical jobs incomplete');j=[x for x in d['jobs'] if x['id']==a['job']];need(len(j)==1 and j[0]['name']=='deploy' and j[0]['conclusion']==a['conclusion'],'historical deploy job changed')
def http_read(path,expected):
    u=ORIGIN+urllib.parse.quote(path,safe='/')+'?temp-sengoku_verify='+str(time.time_ns());req=urllib.request.Request(u,headers={'Cache-Control':'no-cache','Pragma':'no-cache','User-Agent':'temp-sengoku-readonly-verify'})
    try:
        with urllib.request.urlopen(req,timeout=30) as r:need(r.status==200 and r.geturl().startswith(ORIGIN),'HTTP origin/status');b=r.read();need(expected is not None and len(b)==expected[0] and sha(b)==expected[1],'HTTP bytes mismatch: '+path)
    except urllib.error.HTTPError as e:need(expected is None and e.code==404,'HTTP unexpected status: '+path)
def live(lock,extra=(),reader=http_read):
    for p,v in entries(lock).items():reader(p,v)
    for p in sorted(set(lock['excluded'])|set(extra)):reader(p,None)
    reader('',entries(lock)['index.html'])
    return True

def signed(lock,e):
    import tempfile
    key=lock['verificationKey']
    need(isinstance(key,str) and HEX.fullmatch(key) and int(key,16)>1,'key unavailable')
    def decode(name):
        v=e[name];need(len(v)<8192,'oversize')
        b=base64.b64decode(v,validate=True);need(base64.b64encode(b).decode()==v,'encoding');return b
    raw=decode('SIGNED_PAYLOAD');sig=decode('ED_SIGNATURE')
    need(len(sig)==64,'bad signature size')
    with tempfile.TemporaryDirectory() as d:
        root=pathlib.Path(d)
        (root/'key').write_bytes(bytes.fromhex('302a300506032b6570032100'+key))
        (root/'data').write_bytes(b'sengoku-fix3-ed25519-v1\x00'+raw)
        (root/'sig').write_bytes(sig)
        z=subprocess.run(['openssl','pkeyutl','-verify','-pubin','-keyform','DER','-inkey','key','-rawin','-in','data','-sigfile','sig'],cwd=root,capture_output=True,timeout=10)
        need(z.returncode==0,'signature rejected')
    gr=json.loads(raw);need(type(gr) is dict and canon(gr)==raw,'noncanonical')
    return gr
def still_running(run,h,gid,get=api):
    r=get('/actions/runs/'+str(run))
    need(r['id']==run and r['status']=='in_progress' and r['conclusion'] is None and r['head_sha']==h and r['run_attempt']==1 and r['display_title']==PREFIX+gid and r['path']==WORKFLOW,'cancelled or stale run')
def authorize(phase,lock,old,locksha):
    h=check_tree(lock);gr=signed(lock,os.environ);tree=git('rev-parse',h+'^{tree}').decode().strip();wf=git('rev-parse',h+':'+WORKFLOW).decode().strip();gid=validate_grant(gr,os.environ,lock,locksha,h,tree,wf,now());ctx=context(phase,gid,h);rid=ctx['run'];current_route(h);check_historical_runs(lock);exclusive(rid)
    dispatch_history(api('/actions/workflows/'+WORKFLOW.split('/')[-1]+'/runs?event=workflow_dispatch&per_page=100'),rid,h,gid)
    snap=None
    if phase=='deploy':snap=snap_unpack(os.environ['PACKAGE_SNAPSHOT'],os.environ['PACKAGE_SNAPSHOT_SHA'],gr,ctx,locksha,now());check_artifact(rid)
    anchors,own=history_state(read_history(lock),lock,phase,now(),ctx,snap,gr['baselineHistorySHA256']);live(old, sorted(({lock['catalogPath']} | set(lock['excluded']) | set(lock['routeFiles'])) - set(entries(old))));current_route(h);exclusive(rid);aa,oo=history_state(read_history(lock),lock,phase,now(),ctx,snap,gr['baselineHistorySHA256']);need(anchors==aa,'history changed during HTTP')
    if own is not None:need(oo is not None and own['id']==oo['id'] and oo['statuses'][-len(own['statuses']):]==own['statuses'],'own deployment changed')
    dispatch_history(api('/actions/workflows/'+WORKFLOW.split('/')[-1]+'/runs?event=workflow_dispatch&per_page=100'),rid,h,gid);validate_grant(gr,os.environ,lock,locksha,h,tree,wf,now())
    context(phase,gid,h)
    still_running(rid,h,gid)
    validate_grant(gr,os.environ,lock,locksha,h,tree,wf,now())
    if phase=='package':
        v,d=snap_pack(gr,ctx,aa,locksha,now())
        with open(os.environ['GITHUB_OUTPUT'],'a') as f:f.write('snapshot='+v+'\nsnapshot_sha='+d+'\n')
    print('TEMP_GATE_PASS '+phase+' own='+str(oo['id'] if oo else 'absent'))
def postflight(lock,locksha):
    h=check_tree(lock);gid=os.environ['REQUESTED_GRANT_ID'];need(GID.fullmatch(gid),'invalid grant ID');ctx=context('postflight',gid,h);rid=ctx['run'];snap=snap_unpack(os.environ['PACKAGE_SNAPSHOT'],os.environ['PACKAGE_SNAPSHOT_SHA'],{'grantId':gid},ctx,locksha,now(),False)
    current_route(h);exclusive(rid);dispatch_history(api('/actions/workflows/'+WORKFLOW.split('/')[-1]+'/runs?event=workflow_dispatch&per_page=100'),rid,h,gid);_,own=history_state(read_history(lock),lock,'postflight',now(),ctx,snap,snap['anchorsSHA256']);live(lock,lock['routeFiles']);current_route(h);_,after=history_state(read_history(lock),lock,'postflight',now(),ctx,snap,snap['anchorsSHA256']);need(after['id']==own['id'],'postflight deployment changed');print('TEMP_POSTFLIGHT_PASS own='+str(own['id'])+' 99 SHA/32 excluded + 3 route paths + root');return

def main():
    need(os.environ.get('GITHUB_ACTIONS')=='true' and len(sys.argv)==2,'workflow context only')
    mode=sys.argv[1]
    lock,old,d=locks()
    if mode in ('package','deploy'):authorize(mode,lock,old,d)
    elif mode=='stage':
        need(os.environ['GITHUB_JOB']=='package','stage outside package')
        check_tree(lock)
        stage(ROOT,lock,pathlib.Path(os.environ['RUNNER_TEMP'])/'temp-sengoku-stage')
    elif mode=='postflight':postflight(lock,d)
    else:raise RuntimeError('invalid mode')
if __name__=='__main__':main()
