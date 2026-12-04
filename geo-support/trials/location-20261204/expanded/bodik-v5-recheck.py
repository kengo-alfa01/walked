"""Fixed cohort BODIK WAPI research. No production or canonical-sheet writes."""
import json, pathlib, urllib.request, urllib.parse, urllib.error, unicodedata, re, math, concurrent.futures, hashlib, datetime
P=pathlib.Path(__file__).parent
plan=json.loads((P/'plan.json').read_text())
sites=plan['sites']
assert len(sites)==38 and sum(not s['existing_coordinate'] for s in sites)==32
BASE='https://wapi.bodik.jp'
UA='NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked)'
def fetch(path,params=None):
    url=BASE+path+('?' + urllib.parse.urlencode(params) if params else '')
    e={'url':url}
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'application/json'}),timeout=15) as r:
            b=r.read(24_000_001);e.update(http=r.status,bytes=len(b),sha256=hashlib.sha256(b).hexdigest())
            if len(b)>24_000_000: raise ValueError('response size exceeds research limit')
            return json.loads(b),e
    except Exception as ex:
        e['error']=str(ex)[:250];return None,e
def norm(s): return re.sub(r'[\s・･（）()「」『』‐ー－]','',unicodedata.normalize('NFKC',str(s or ''))).replace('城址','城跡').replace('陣址','陣跡').replace('瀧','滝')
def code5(v):
    x=re.sub(r'[^0-9]','',str(v or ''))
    if len(x) in (4,5,6): return x.zfill(5)[:5]
    return ''
def code6(c):
    a=11-sum(int(d)*w for d,w in zip(c,[6,5,4,3,2]))%11
    return c+str(a if a<10 else 0)
def records(j):
    if isinstance(j,list): return j
    if isinstance(j,dict):
        for k in ['features','data','results','items','records','organizations','organization','hits']:
            v=j.get(k)
            if isinstance(v,list):return v
            if isinstance(v,dict):
                rr=records(v)
                if rr is not None:return rr
    return None
def count(j):
    if isinstance(j,int) and not isinstance(j,bool):return j
    if isinstance(j,dict):
        for k in ['count','total','totalCount','total_count','totalResults','total_results','hits','value']:
            v=j.get(k)
            if isinstance(v,int) and not isinstance(v,bool):return v
            if isinstance(v,dict):
                c=count(v)
                if c is not None:return c
    return None
def props(r): return r.get('properties',r.get('_source',r)) if isinstance(r,dict) else {}
def field(p,keys):
    lower={str(k).lower().replace('_',''):v for k,v in p.items()}
    for k in keys:
        v=lower.get(k.lower().replace('_',''))
        if v not in (None,'') and not isinstance(v,(dict,list)):return v
    return ''
def record_name(p): return str(field(p,['name','title','culturalPropertyName','tourismName','名称','文化財名称','文化財名','観光施設名','施設名称','施設名','名称_漢字','名称（漢字）','名称(漢字)']))
def rec_code(p):return code5(field(p,['municipalityCode','municipality_code','全国地方公共団体コード','自治体コード','市区町村コード','localGovernmentCode']))
def name_org(p):return str(field(p,['municipalityName','市区町村名','自治体名','organ_name','organization_name','organizationName','city','市町村名']))
def coord(r,p):
    g=r.get('geometry') if isinstance(r,dict) else None
    if isinstance(g,dict) and g.get('type')=='Point':
        c=g.get('coordinates',[])
        if len(c)>=2:
            try:
                x,y=float(c[0]),float(c[1])
                if 122<=x<=154 and 20<=y<=46:return [x,y],'geometry'
            except (ValueError,TypeError):pass
    try:
        x=float(field(p,['longitude','lon','lng','経度']));y=float(field(p,['latitude','lat','緯度']))
        if 122<=x<=154 and 20<=y<=46:return [x,y],'fields'
    except (ValueError,TypeError):pass
    return None,None
def provenance(p):
    # Only source-level metadata, not addresses, descriptive text, or owner details.
    return {str(k):str(v)[:500] for k,v in p.items() if not isinstance(v,(dict,list)) and re.search(r'license|licen[cs]e|dataset|resource|source|出典|ライセンス|データセット|リソース|url|uri|更新日',str(k),re.I)}
related={322:['宝満山','竈門神社'],329:['大滝神社','大滝神社本殿及び拝殿','大滝神社本殿拝殿','岡太神社・大瀧神社'],484:['大坪古戦場跡'],609:['有馬セミナリヨ跡記念碑','有馬セミナリヨ跡案内板'],611:['加津佐コレジヨ・セミナリヨ跡']}
codes=sorted({c for s in sites for c in s['codes']})
assert all(len(c)==5 for c in codes)
start=datetime.datetime.now(datetime.timezone.utc).isoformat()
schema,sc_e=fetch('/openapi.json')
params_by={}
for typ in ('cultural_property','tourism'):
    ps=((schema or {}).get('paths',{}).get('/'+typ,{}).get('get',{}).get('parameters',[]))
    params_by[typ]=[{'name':x.get('name'),'schema':x.get('schema',{})} for x in ps]

# Correct response envelope after v5 readback: metadata.totalCount, resultsets.
prior=json.loads((P/'bodik-v5-results.json').read_text())
def api_count(j):
    return (j or {}).get('metadata',{}).get('totalCount') if isinstance(j,dict) else None
def actual_code(p):
    return code5(field(p,['locatedMunicipalityCode','所在地_全国地方公共団体コード','located_municipality_code']))
def match_location(p,c,s):
    lc=actual_code(p)
    if lc:return lc==c,'located_code'
    city=str(field(p,['cityName','所在地_市区町村','所在地_市区町村名']))
    if city and city in s['municipality']:return True,'located_city'
    pc=rec_code(p)
    return pc==c,'publisher_only' if pc==c else 'unknown'
def extract(j):
    out=[]
    def walk(v,ctx,depth=0):
        if depth>15:return
        if isinstance(v,list):
            for x in v:walk(x,ctx,depth+1)
        elif isinstance(v,dict):
            pp=props(v)
            if isinstance(pp,dict) and record_name(pp) and (v.get('properties') is not None or any(k in pp for k in ['municipalityCode','locatedMunicipalityCode','ID','latitude','longitude','全国地方公共団体コード','所在地_全国地方公共団体コード'])):
                out.append((v,{**ctx,**pp}))
                return
            meta={k:vv for k,vv in v.items() if not isinstance(vv,(dict,list)) and re.search(r'resource|dataset|license|organ_code',k,re.I)}
            for k,vv in v.items():
                if isinstance(vv,(dict,list)) and k not in ['metadata','geometry']:walk(vv,{**ctx,**meta},depth+1)
    if isinstance(j,dict):walk(j.get('resultsets',[]),{})
    return out
def run_source(typ):
    previous=prior['sources'][typ]
    pub_counts={q['code']:q['attempts'][0]['count_response']['metadata']['totalCount'] for q in previous['queries']}
    def one(t):
        c,mode=t
        key='municipalityCode' if mode=='publisher' else 'locatedMunicipalityCode'
        if mode=='publisher':n=pub_counts[c];ce={'previous_v5':True}
        else:
            q,ce=fetch('/'+typ,{'select_type':'count',key:c});n=api_count(q)
        info={'code':c,'mode':mode,'count':n,'count_fetch':ce,'rows':[],'complete':n==0}
        if not isinstance(n,int) or n<=0:return info
        j,e=fetch('/'+typ,{'select_type':'data','maxResults':min(n,2000),key:c})
        info['data_fetch']=e;info['shape']={'top':list(j) if isinstance(j,dict) else type(j).__name__,'resultsets_type':type((j or {}).get('resultsets')).__name__ if isinstance(j,dict) else None}
        if isinstance(j,dict):
            rsets=j.get('resultsets')
            if isinstance(rsets,list) and rsets and isinstance(rsets[0],dict):info['shape']['first_resultset_keys']=list(rsets[0])
            elif isinstance(rsets,dict):info['shape']['resultset_keys']=list(rsets)[:15]
        rr=extract(j);info['parsed']=len(rr);info['complete']=len(rr)==n
        info['fields']=sorted({k for r,p in rr[:5] for k in p})
        for r,p in rr:
            xy,where=coord(r,p)
            info['rows'].append((r,p,xy,where))
        return info
    tasks=[(c,'publisher') for c in codes if pub_counts[c]>0]+[(c,'location') for c in codes]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex: queries=list(ex.map(one,tasks))
    rows=[]
    for s in sites:
        aliases={norm(a) for a in s['aliases']}
        rel={norm(a) for a in related.get(s['row'],[])}
        out={k:s[k] for k in ['row','id','name','municipality','codes','existing_coordinate','private_caution']}
        matches={};nseen=0
        for q in queries:
            if q['code'] not in s['codes']:continue
            for r,p,xy,where in q['rows']:
                n=record_name(p)
                if not n:continue
                same,basis=match_location(p,q['code'],s)
                if actual_code(p) and not same:continue
                nseen+=1
                nn=norm(n)
                kind='exact' if nn in aliases else 'related' if nn in rel else 'substring' if any(len(a)>=4 and (a in nn or nn in a) for a in aliases) else None
                if not kind:continue
                pr=provenance(p)
                m={'record_name':n,'query_code':q['code'],'record_location_code':actual_code(p),'record_publisher_code':rec_code(p),'match_kind':kind,'municipality_match':same,'match_basis':basis,'coordinate_present':xy is not None,'coordinate_kind':where,'provenance':pr,'query_modes':[q['mode']],'approved':False}
                if xy and same and basis!='publisher_only' and not s['private_caution'] and kind=='exact':m['coordinate']=xy
                key=json.dumps([n,rec_code(p),actual_code(p),xy,pr],sort_keys=True,ensure_ascii=False)
                if key in matches:
                    matches[key]['query_modes']=sorted(set(matches[key]['query_modes']+[q['mode']]))
                else:matches[key]=m
        out.update(records_examined_including_overlap=nseen,matches=list(matches.values()),publisher_count=sum(pub_counts[c] for c in s['codes']),location_count=sum(q['count'] for q in queries if q['mode']=='location' and q['code'] in s['codes'] and isinstance(q['count'],int)))
        rows.append(out)
    target=[x for x in rows if not x['existing_coordinate']]
    def hits(r,kind,has_coord=False):
        return any(m['match_kind']==kind and m['municipality_match'] and m['match_basis']!='publisher_only' and (m['coordinate_present'] or not has_coord) for m in r['matches'])
    stats={'target_sites':len(target),'publisher_positive_target_sites':sum(r['publisher_count']>0 for r in target),'location_positive_target_sites':sum(r['location_count']>0 for r in target),'publisher_positive_codes':sum(n>0 for n in pub_counts.values()),'location_positive_codes':sum(q['mode']=='location' and isinstance(q['count'],int) and q['count']>0 for q in queries),'queries_complete':sum(q['complete'] for q in queries),'queries_total':len(queries),'count_unknown':sum(not isinstance(q['count'],int) for q in queries),'target_exact_location':sum(hits(r,'exact') for r in target),'target_exact_location_coordinate':sum(hits(r,'exact',True) for r in target),'target_related_location_coordinate':sum(hits(r,'related',True) for r in target),'control_exact_location_coordinate':sum(hits(r,'exact',True) for r in rows if r['existing_coordinate']),'approved':0}
    return {'stats':stats,'publisher_counts_prior':pub_counts,'queries':[{k:v for k,v in q.items() if k!='rows'} for q in queries],'rows':rows}
out={'trial':'GEO-METHOD-TRIAL-20261204-v5.1','scope':'fixed 32 + 6 controls; corrected envelope and actual location-code search','start_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sources':{}}
for typ in ['cultural_property','tourism']:out['sources'][typ]=run_source(typ)
out['end_utc']=datetime.datetime.now(datetime.timezone.utc).isoformat()
out['note']='Publisher counts preserved from prior exact five-digit API calls; zero does not imply absence from other catalogs. Location-code query covers actual coded location only. Name-only and publisher-only matches not valid geolocation. No private-caution numerical values stored.'
(P/'bodik-v5-recheck-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v['stats'] for k,v in out['sources'].items()},ensure_ascii=False))
