"""One release only. An unbound window stops before network or packaging."""
import csv, datetime as dt, hashlib, io, json, os, pathlib, re, subprocess, sys, tarfile, time, urllib.request, urllib.error, urllib.parse
ROOT=pathlib.Path(__file__).resolve().parent.parent

LOCK='temp-sengoku/lock.json'; SCRIPT='temp-sengoku/gate.py'; WORKFLOW='.github/workflows/temp-sengoku.yml'
REPO='kengo-alfa01/walked'; OWNER='kengo-alfa01'; PREFIX='temp-sengoku:'; ORIGIN='https://kengo-alfa01.github.io/walked/'
PARENT='cc7afa05d9f1388401943df18d924829b3b3c723'
BASE='e0dd109e686e40a2049589916c18f74e4fea11be'
FIXED={'scheme': 'owner-review-90-official-v2', 'lot': 'SENGOKU-NIWA46-II44', 'targets': '7cfea4d6df8e2416eeef10ef852b68ebf4695dbc78d1d68c512a2118425c869b', 'counts': [46, 44], 'workflowId': 456553359, 'repositoryId': 1431971235, 'ownerId': 347297681, 'environmentId': 25203740383, 'previousRun': 53302869299, 'expectedNumber': 5, 'history': 'e63d238e15dbb4bc304a864b800cb116e23bf2cfc1170c23ea3df3ceaec4e011', 'parentMain': 'cc7afa05d9f1388401943df18d924829b3b3c723', 'parentTree': '55b3e5d6fbc2af7bf95f142a1142001e3a2e3d35'}
WORKFLOW_HASH='1d3e14c757fb6e6e1b9d7960e4366310b10fcb8f676a848f9eec23aef227b0c1'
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

    need(raw==canon(lock)+b'\n','non-canonical lock')
    lock.pop('releaseWindow',None)
    need(sha(canon(lock)+b'\n')=='c82cfb092b1b972fdcd5db2102c7d7644e65edd7f12d970c981177bc663a1d6d','content lock')
    need(lock['baselineMain']==BASE,'baseline')
    old=lock['baseline']
    validate_inventory(lock,old);return lock,old,sha(raw)
def validate_inventory(lock,old):
    a,b=entries(old),entries(lock)
    need(all(lock[key]==value for key,value in FIXED.items()),'scope')
    need(set(a)-set(b)==set(lock['removedPaths']) and set(b)-set(a)=={lock['catalogPath']},'catalog replacement')
    need({p for p in b if a.get(p)!=b[p]}==set(lock['changedPaths']) and len(lock['changedPaths'])==7,'changed paths')
    need(not set(b).intersection(lock['routeFiles']+[lock['generator']]),'private paths')
def verify_dir(root,lock,strict=False):
    root=pathlib.Path(root);a=entries(lock)
    for p,(n,h) in a.items():
        q=root/p;need(q.is_file() and not q.is_symlink() and all(not x.is_symlink() for x in q.parents if x!=root.parent),'unsafe/missing file: '+p);b=q.read_bytes();need(len(b)==n and sha(b)==h,'byte mismatch: '+p)
    if strict:need({str(x.relative_to(root)) for x in root.rglob('*') if x.is_file() or x.is_symlink()}==set(a),'extra/missing payload paths')
    if strict:need(not any((root/p).exists() for p in lock['excluded']),'excluded path present')
    return True
def stage(root,lock,dst):
    subprocess.run(['node',lock['generator'],'--check'],cwd=root,check=True,stdout=sys.stderr)
    dst=pathlib.Path(dst)
    dst.mkdir(mode=0o755,exist_ok=False)
    for name,(size,digest) in entries(lock).items():
        b=(root/name).read_bytes()
        need(len(b)==size and sha(b)==digest,'source changed')
        dest=dst/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        with dest.open('xb') as stream:stream.write(b)
        dest.chmod(0o644)
    verify_dir(dst,lock,True)
    need(not any(x.is_symlink() for x in dst.rglob('*')),'stage link')
    return dst

def check_tree(lock):
    h=head()
    need(git('rev-list','--parents','-n','1',h).decode().split()==[h,PARENT],'parent')
    need(git('rev-parse',PARENT+'^{tree}').decode().strip()==lock['parentTree'],'parent tree')
    changed=set(git('diff','--no-renames','--name-only',PARENT,h).decode().splitlines())
    need(changed=={WORKFLOW,LOCK,SCRIPT},'scope')
    verify_dir(ROOT,lock)
    need(sha((ROOT/WORKFLOW).read_bytes())==WORKFLOW_HASH,'workflow')
    need(sha((ROOT/lock['generator']).read_bytes())==lock['generatorHash'],'generator')
    old,=lock['removedPaths']
    need(sha((ROOT/old).read_bytes())==entries(lock['baseline'])[old][1],'CI baseline')
    for p in list(entries(lock))+lock['routeFiles']+[lock['generator'],old]:
        need(not (ROOT/p).is_symlink() and (ROOT/p).read_bytes()==git('show',h+':'+p)
             and git('ls-tree',h,'--',p).startswith(b'100644 '),'committed bytes')
    need(git('rev-parse',h+':'+lock['catalogPath']).decode().strip()==lock['catalogBlobSHA1'],'catalog')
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
            need(phase=='postflight' and expected['conclusion']=='success','unexpected inactive');need(ss[-1]['environment_url'] in ('',None),'inactive URL');ret=ss.pop();need(bool(ss),'missing terminal');need(ts(ret['created_at'])>=ts(ss[-1]['created_at']),'inactive early')
            inactive=ret;record['statuses']=record['statuses'][1:]
        need(ss[-1]['state']==expected['conclusion'],'anchor result changed');need(ss[-1]['environment_url']==ORIGIN if expected['conclusion']=='success' else expected['id']==9024510179 and ss[-1]['environment_url']==ORIGIN,'anchor URL');need(len(ss)>=2,'anchor status history incomplete');pending(ss[:-1])
    digest=sha(canon(anchors))
    if expected_anchor_sha is not None:need(digest==expected_anchor_sha,'grant anchor snapshot changed')
    if snapshot is not None:need(snapshot['anchorsSHA256']==digest,'same-run anchor snapshot changed')
    if len(rows)==n:need(inactive is None,'baseline deactivated');return digest,None
    need(ctx is not None and snapshot is not None,'same-run context required');own=rows[0];identity(own,ctx['sha']);t=ts(own['created_at']);need(ts(ctx['runCreated'])<=ts(ctx['packageCompleted'])<=t<=ts(ctx['deployStarted'])+dt.timedelta(seconds=5) and t<=limit+dt.timedelta(seconds=5),'own deployment not in current job window');ss=chain(own,job_url(ctx['run'],ctx['deployJob']),limit)
    if phase=='deploy':
        pending(ss)
        need(inactive is None,'baseline inactive before deploy')
    else:need(ss[-1]['state']=='success' and ss[-1]['environment_url']==ORIGIN and len(ss)>=2,'own deployment not successful');pending(ss[:-1]);need(inactive is None or ts(inactive['created_at'])>=ts(ss[-1]['created_at']),'baseline retired early')
    return digest,own

def exclusive(rid,get=api):
    for state in STATES:
        v=get('/actions/runs?status='+state+'&per_page=100');runs=v['workflow_runs'];need(v['total_count']==len(runs) and all(x['id']==rid for x in runs),'other active run or incomplete inventory')

def check_historical_runs(lock,get=api):
    for a in lock['oldDeploymentAnchors']:
        r=get('/actions/runs/'+str(a['run']));need(r['id']==a['run'] and r['head_sha']==a['sha'] and r['status']=='completed' and r['conclusion']==a['conclusion'] and r['event']=='workflow_dispatch' and r['run_attempt']==1 and r['actor']['login']==OWNER,'historical run changed')
        d=get('/actions/runs/'+str(a['run'])+'/attempts/1/jobs?per_page=100');need(d['total_count']==len(d['jobs']),'historical jobs incomplete');j=[x for x in d['jobs'] if x['id']==a['job']];need(len(j)==1 and j[0]['name']=='deploy' and j[0]['conclusion']==a['conclusion'],'historical deploy job changed')
        failed=a['id']==9024510179
        prior(r,4 if failed else 3)
        required={'package':'success','deploy':a['conclusion'],'postflight':'skipped' if failed else 'success'}
        ids=([165072445028,165072695610,165075443516] if failed else [161188282526,161188598520,161193815499])
        need(all(x['run_id']==r['id'] and x['run_attempt']==1 and x['head_sha']==r['head_sha'] for x in d['jobs']),'prior job scope')
        need({x['name']:x['id'] for x in d['jobs']}==dict(zip(required,ids)),'prior job IDs')
        need(len(d['jobs'])==3 and {x['name']:x['conclusion'] for x in d['jobs']}==required,'prior jobs')
def http_read(path,expected,*,deadline=None,clock=now):
    # Single GET. The larger network timeout never extends release authority.
    timeout=60
    if deadline is not None:
        timeout=min(timeout,(deadline-clock()).total_seconds())
        need(timeout>0,'expired before Pages read')
    u=ORIGIN+urllib.parse.quote(path,safe='/')+'?temp-sengoku_verify='+str(time.time_ns())
    req=urllib.request.Request(u,headers={'Cache-Control':'no-cache','Pragma':'no-cache','User-Agent':'temp-sengoku-readonly-verify'})
    try:
        with urllib.request.urlopen(req,timeout=timeout) as r:
            need(r.status==200 and r.geturl()==u,'HTTP origin/status')
            need(expected is not None,'excluded path served')
            b=r.read(expected[0]+1)
            need(len(b)==expected[0] and sha(b)==expected[1],'HTTP bytes mismatch: '+path)
    except urllib.error.HTTPError as e:
        try:need(expected is None and e.code==404 and e.geturl()==u,'HTTP unexpected status: '+path)
        finally:e.close()
    if deadline is not None:need(clock()<deadline,'expired during Pages read')

def live(lock,extra=(),reader=http_read):
    index=0
    for p,v in entries(lock).items():
        index+=1
        reader(p,v)
    for p in sorted(set(lock['excluded'])|set(extra)):
        index+=1
        reader(p,None)
    index+=1
    reader('',entries(lock)['index.html'])
    return True

def target(lock):
    h=check_tree(lock)
    return dict(repo=REPO,sha=h,tree=git('rev-parse',h+'^{tree}').decode().strip(),
                parent=PARENT,lot=lock['lot'],manifest=lock['manifestSHA256'],
                rows=lock['targets'],counts=lock['counts'],lock=sha(canon(lock)+b'\n'))

def reviewer(u):
    need(u['id']==FIXED['ownerId'] and u['login']==OWNER and u['type']=='User','owner only')

def run_identity(r,t,rid):
    need(type(rid) is int and rid>0 and rid not in (FIXED['previousRun'],52128103109,52120788810,49821138939) and r['id']==rid,'run')
    need(r['workflow_id']==FIXED['workflowId'] and r['path']==WORKFLOW and r['event']=='workflow_dispatch','workflow')
    need(r['repository']['id']==FIXED['repositoryId'] and r['repository']['full_name']==REPO,'repo')
    need(r['run_number']==FIXED['expectedNumber'] and type(r['run_attempt']) is int and r['run_attempt']==1,'first only')
    need(r['head_sha']==t['sha'] and r['head_branch']=='main' and r['display_title']==t['lot']+' #5','ref')
    reviewer(r['actor']);reviewer(r['triggering_actor'])
    need(r['conclusion'] is None,'closed')

def prior(row,no):
    history={1:(49821138939,'c9df3e2568fc0be94e3be67a1e4a58a10967d0d0','success'),
             2:(52120788810,'752f08f31a543244ef929a58d93571b0cc9fba0d','failure'),
             3:(52128103109,BASE,'success'),
             4:(53302869299,PARENT,'failure')}
    need((row['id'],row['head_sha'],row['conclusion'])==history[no],'historical run')
    need(row['workflow_id']==FIXED['workflowId'] and row['path']==WORKFLOW and
         row['run_number']==no and type(row['run_attempt']) is int and row['run_attempt']==1 and
         row['event']=='workflow_dispatch' and row['head_branch']=='main' and row['status']=='completed','historical identity')
    reviewer(row['actor']);reviewer(row['triggering_actor'])

def inventory_runs(v,t,r=None):
    runs=v['workflow_runs']
    need(v['total_count']==len(runs)==(4 if r is None else 5),'missing or repeated run')
    by={x['run_number']:x for x in runs}
    need(len(by)==len(runs)==len({x['id'] for x in runs}),'duplicate run')
    for i in (1,2,3,4):prior(by[i],i)
    if r is not None:
        x=by[5];run_identity(x,t,r['id'])
        need(x['created_at']==r['created_at'] and x['status']==r['status'],'run changed')

def utc(value):
    need(type(value) is str and re.fullmatch(
        r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,6})?(?:Z|\+00:00)',value),'UTC required')
    return ts(value)

# Not a permit or a grant. The independent, versioned cutoff must be
# established from evidenced terms before any live configuration.
FIXED_END_UTC = None
FIXED_START_UTC = None

def bound_window(raw):
    # Git-tracked, nonsecret effective interval only. Never use dispatch parameters,
    # repository variables, approval comments or a default duration.
    data=json.loads(raw)
    need(raw==canon(data)+b'\n','window serialization')
    value=data.pop('releaseWindow',None)
    need(sha(canon(data)+b'\n')=='c82cfb092b1b972fdcd5db2102c7d7644e65edd7f12d970c981177bc663a1d6d','window scope')
    need(type(value) is dict and set(value)=={'fromUTC','throughUTC'},'unbound')
    start,end=utc(value['fromUTC']),utc(value['throughUTC'])
    need(start<end<=start+dt.timedelta(hours=1),'interval')
    return start,end

def check_window(phase,t,r,snapshot,clock,after=None):
    need(phase in ('package','receipt','guide','deploy','postflight'),'phase')
    end=utc(FIXED_END_UTC)
    created=utc(r['created_at'])
    need(utc(FIXED_START_UTC)<=created<end,'invalid window')
    mark=sha(canon(['S90_RECEIPT_V2',t,r['id'],r['created_at'],iso(end)]))
    if phase!='package':need(snapshot==mark,'package identity or cutoff changed')
    now_at=clock()
    need(type(now_at) is dt.datetime and now_at.utcoffset() is not None and created<=now_at,'unknown time')
    if after is not None:need(now_at>=after,'clock reversed')
    if phase!='postflight':need(now_at<end,'expired')
    return end,mark

def artifact(v,r,expected):
    item,=v['artifacts']
    need(v['total_count']==1 and item['name']=='github-pages' and item['expired'] is False,'artifact count')
    need(type(expected) is int and expected>0 and item['id']==expected and item['size_in_bytes']>0,'artifact id')
    need(item['id'] not in (17980239629,17982988351,18466704761),'closed artifact')
    ref=item['workflow_run']
    need(ref['id']==r['id'] and ref['head_sha']==r['head_sha'] and ref['head_branch']=='main','artifact run')
    need(re.fullmatch('sha256:[0-9a-f]{64}',item['digest']) and len(set(item['digest'][7:]))>1,'artifact digest')
    return item['digest']

def owner_review(rows):
    # Only the native review on this run and environment is authoritative.
    need(type(rows) is list and len(rows)==1,'one review required')
    review=rows[0]
    need(type(review['user']['id']) is int, 'reviewer id')
    reviewer(review['user'])
    env,=review['environments']
    need(type(env['id']) is int, 'environment id')
    need(env['id']==FIXED['environmentId'] and env['name']=='github-pages' and
         review['state']=='approved','owner approval required')

def verify(phase,t,lock,r,inputs,get,clock,rid,artifact_id=None,snapshot=None,receipt=None,after=None):
    need(phase in ('package','guide','deploy','postflight'),'phase')
    need(r['id']==rid,'run mismatch')
    need(inputs=={'publish_once':'true','lot':lock['lot']},'explicit confirmation')
    run_identity(r,t,rid)
    path='/actions/runs/'+str(rid)
    need(r['status']==('waiting' if phase=='guide' else 'in_progress'),'not active')
    current_route(t['sha'],get);exclusive(rid,get)
    inventory_runs(get('/actions/workflows/'+str(FIXED['workflowId'])+'/runs?per_page=100'),t,r)
    need(get('')['id']==FIXED['repositoryId'],'repo id')
    if phase!='package':
        d=artifact(get(path+'/artifacts?per_page=100'),r,artifact_id)
        need(receipt==d,'artifact changed')
    if phase=='guide':
        need(get(path+'/approvals')==[],'early review')
        q,=get(path+'/pending_deployments')
        need(q['environment']['id']==FIXED['environmentId'] and q['environment']['name']=='github-pages','pending')
        item,=q['reviewers']
        need(item['type']=='User','reviewer');reviewer(item['reviewer'])
        need(q['current_user_can_approve'] is True,'owner account must be eligible')
    return final_check(phase,t,r,snapshot,clock,get,after)

def final_check(phase,t,r,snapshot,clock,get,after=None):
    # GitHub can check a fixed limit and native state, never the private master.
    run_identity(r,t,r['id'])
    path='/actions/runs/'+str(r['id'])
    checked=None
    def sample():
        nonlocal checked
        checked=clock()
        return checked
    end,mark=check_window(phase,t,r,snapshot,sample,after)
    need(get('/branches/main')['commit']['sha']==t['sha'],'main changed')
    rows=get(path+'/approvals')
    if phase in ('deploy','postflight'):owner_review(rows)
    else:need(rows==[],'early action')
    if phase=='deploy':
        need(get(path+'/pending_deployments')==[],'approval pending')
    current=get(path)
    run_identity(current,t,r['id'])
    need(current['created_at']==r['created_at'] and current['status']==r['status']==('waiting' if phase=='guide' else 'in_progress'),'run no longer active')
    finished=clock()
    need(finished>=checked,'clock reversed')
    if phase!='postflight':need(finished<end,'expired during final check')
    return end,mark

def context(phase,rid,h,get):
    path='/actions/runs/'+str(rid)
    r=get(path)
    d=get(path+'/attempts/1/jobs?per_page=100')
    jobs=d['jobs'];by={j['name']:j for j in jobs}
    need(d['total_count']==len(jobs)==len(by) and set(by)<={'package','deploy','postflight'},'jobs')
    need(all(j['run_id']==rid and j['head_sha']==h and j['run_attempt']==1 for j in jobs),'job identity')
    need(by[phase]['status']=='in_progress','job state')
    need(all(j['id'] not in (161164937064,161165154409,161169864453,165072445028,165072695610,165075443516) for j in jobs),'closed job')
    c=dict(run=rid,sha=h,runCreated=r['created_at'])
    if phase!='package':
        p,z=by['package'],by['deploy']
        need(p['status']=='completed' and p['conclusion']=='success' and p['completed_at'] and z['started_at'],'package')
        c.update(packageCompleted=p['completed_at'],deployStarted=z['started_at'],deployJob=z['id'])
        if phase=='postflight':need(z['conclusion']=='success','deploy failed')
    return r,c

def require_runtime_connected():
    global FIXED_START_UTC,FIXED_END_UTC
    need(FIXED_START_UTC is None and FIXED_END_UTC is None,'second invocation')
    raw=(ROOT/LOCK).read_bytes()
    start,end=bound_window(raw)
    need(head()==os.environ.get('GITHUB_SHA') and raw==git('show','HEAD:'+LOCK),'runtime revision')
    need(os.environ.get('GITHUB_REPOSITORY')==REPO and os.environ.get('GITHUB_REF')=='refs/heads/main' and
         os.environ.get('GITHUB_RUN_NUMBER')=='5' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1' and
         os.environ.get('GITHUB_EVENT_NAME')=='workflow_dispatch' and os.environ.get('GITHUB_ACTOR')==OWNER and
         os.environ.get('GITHUB_TRIGGERING_ACTOR')==OWNER and os.environ.get('GITHUB_ACTOR_ID')==str(FIXED['ownerId']),'runtime identity')
    FIXED_START_UTC,FIXED_END_UTC=iso(start),iso(end)

def receipt(e,get):
    lock=locks()[0];t=target(lock);rid=int(e['GITHUB_RUN_ID'])
    path='/actions/runs/'+str(rid)
    r=get(path);run_identity(r,t,rid)
    need(e['GITHUB_JOB']=='package' and r['status']=='in_progress','package')
    inputs=json.loads(pathlib.Path(e['GITHUB_EVENT_PATH']).read_bytes())['inputs']
    need(inputs=={'publish_once':'true','lot':lock['lot']},'receipt inputs')
    d=artifact(get(path+'/artifacts?per_page=100'),r,int(e['PACKAGE_ARTIFACT']))
    current_route(t['sha'],get)
    exclusive(rid,get)
    inventory_runs(get('/actions/workflows/'+str(FIXED['workflowId'])+'/runs?per_page=100'),t,r)
    _,mark=final_check('receipt',t,r,e['PACKAGE_SNAPSHOT_SHA'],now,get)
    with open(e['GITHUB_OUTPUT'],'a') as out:print('digest='+d,file=out)
    print('S90_RECEIPT_V2',rid,t['sha'],int(e['PACKAGE_ARTIFACT']),d,mark,inputs['lot'],inputs['publish_once'],file=sys.stderr)

def execute(phase,e,get,clock,reader):
    lock,old,_=locks();t=target(lock);h=t['sha'];rid=int(e['GITHUB_RUN_ID'])
    need(e['GITHUB_JOB']==phase and e['GITHUB_REPOSITORY']==REPO and e['GITHUB_REF']=='refs/heads/main' and
         e['GITHUB_EVENT_NAME']=='workflow_dispatch' and e['GITHUB_SHA']==h and e['GITHUB_ACTOR']==e['GITHUB_TRIGGERING_ACTOR']==OWNER and
         e['GITHUB_RUN_ATTEMPT']=='1' and e['GITHUB_RUN_NUMBER']=='5' and e['GITHUB_ACTOR_ID']==str(FIXED['ownerId']),'workflow context')
    inputs=json.loads(pathlib.Path(e['GITHUB_EVENT_PATH']).read_bytes())['inputs']
    r,c=context(phase,rid,h,get)
    aid=int(e['PACKAGE_ARTIFACT']) if phase!='package' else None
    snapshot=e.get('PACKAGE_SNAPSHOT_SHA')
    progress('closed-runs')
    check_historical_runs(lock,get)
    def history():
        return history_state(read_history(lock,get),lock,phase,clock(),c,{'anchorsSHA256':lock['history']},lock['history'])[1]
    completed=None
    def check():
        nonlocal completed
        def measured_clock():
            nonlocal completed
            completed=clock()
            return completed
        return verify(phase,t,lock,r,inputs,get,measured_clock,rid,aid,snapshot,e.get('PACKAGE_DIGEST'),completed)
    progress('verify-initial')
    initial=check()
    progress('history-initial')
    first=history()
    # The supervisor has already verified this run's native waiting record.
    if phase=='deploy':
        need(first is not None,'current deployment missing at entry')
    progress('pages')
    if reader is http_read and phase!='postflight':
        reader=lambda p,v:http_read(p,v,deadline=initial[0],clock=clock)
    if phase=='postflight':live(lock,lock['routeFiles'],reader)
    else:live(old,sorted(({lock['catalogPath']}|set(lock['excluded'])|set(lock['routeFiles']))-set(entries(old))),reader)
    progress('history-final')
    after=history()
    if phase=='deploy':
        need(after is not None and after['statuses'][0]['state']=='in_progress','current deployment not active')
    if first:need(after and first['id']==after['id'] and after['statuses'][-len(first['statuses']):]==first['statuses'],'deployment changed')
    if phase=='package':
        stage(ROOT,lock,pathlib.Path(e['RUNNER_TEMP'])/'temp-sengoku-stage')
    progress('verify-final')
    end,mark=check()
    need(initial==(end,mark),'scope or deadline changed during verification')
    progress('verified')
    if phase=='package':
        with open(e['GITHUB_OUTPUT'],'a') as out:print('snapshot_sha='+mark,file=out)
        with open(e['GITHUB_STEP_SUMMARY'],'a') as out:
            print('丹羽長秀46件・井伊直政44件（90件）  ',t['lot'],rid,h,t['manifest'],'適用期限（UTC）',iso(end),'統括の最終照合後、同じ実行の承認依頼が届くまで承認しないでください。変更連絡や離席があれば承認を保留してください。コメントは不要です。',file=out)

def progress(label):
    print('S90_CHECK',label,file=sys.stderr,flush=True)

def stop_code(error):
    # Report only source locations in this file, a bounded request index,
    # and a closed set of classes. Never log exception text, locals or URLs.
    kinds={RuntimeError:'CHECK', TimeoutError:'TIMEOUT', KeyError:'FIELD',
           ValueError:'VALUE', TypeError:'TYPE', OSError:'IO',
           urllib.error.HTTPError:'HTTP', urllib.error.URLError:'NETWORK',
           json.JSONDecodeError:'JSON', subprocess.CalledProcessError:'GIT'}
    kind=kinds.get(type(error),'OTHER')
    if kind=='NETWORK' and isinstance(error.reason,TimeoutError):kind='NETWORK-TIMEOUT'
    if kind=='HTTP' and type(error.code) is int and 100<=error.code<=599:
        kind+='-'+str(error.code)
    if type(error) is RuntimeError and type(error.__context__) is urllib.error.HTTPError:
        status=error.__context__.code
        if type(status) is int and 100<=status<=599:kind+='-HTTP-'+str(status)
    # Only deterministic check labels from this module are encoded.
    # Dynamic paths follow ": " and are never included in the rule.
    points=[]
    rule='none'

    slot=None
    tb=error.__traceback__
    while tb is not None:
        frame=tb.tb_frame
        if frame.f_code is need.__code__:
            label=frame.f_locals.get('msg')
            if type(label) is str:rule=sha(label.split(': ',1)[0].encode())[:12]
        if frame.f_globals is globals() and frame.f_code is not need.__code__:
            points.append(str(tb.tb_lineno)+'@'+str(tb.tb_lasti))
            if frame.f_code is live.__code__:
                i=frame.f_locals.get('index')
                if type(i) is int and 1<=i<=160:slot=i
        tb=tb.tb_next
    return 'S90_STOP_V1 '+kind+' rule='+rule+' trace='+','.join(points[-10:])+' request='+str(slot or 0)

if __name__=='__main__':
    try:
        need(os.getenv('GITHUB_ACTIONS')=='true' and sys.argv[1] in ('package','deploy','postflight','receipt'),'context')
        progress('runtime')
        require_runtime_connected()
        progress('context')
        if sys.argv[1]=='receipt':receipt(os.environ,api)
        else:execute(sys.argv[1],os.environ,api,now,http_read)
    except Exception as error:
        try:print(stop_code(error),file=sys.stderr,flush=True)
        except Exception:pass
        sys.exit('STOP / return to management / no retry')
