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
def process(typ):
    org,oe=fetch('/'+typ+'/organization');orecs=records(org)
    org_codes=sorted({code5(field(props(r),['organ_code','organization_code','municipalityCode','自治体コード','code'])) for r in (orecs or []) if isinstance(r,dict)}-{''})
    cfg,ce=fetch('/config/'+typ)
    # Query all target municipalities, including nonlisted publishers, because prefecture-published records may contain municipal codes.
    known={p.get('name'):p.get('schema',{}) for p in params_by[typ]}
    maxcap=int(known.get('maxResults',{}).get('maximum',1000) or 1000)
    cap=min(2000,maxcap)
    # Code-specific count and data; try six-digit form if the first gives no rows.
    def per(c):
        out={'code':c,'attempts':[],'records':[],'complete':False,'source_field_keys':[]}
        for q in [c,code6(c)]:
            cc,ec=fetch('/'+typ,{'select_type':'count','municipalityCode':q})
            tot=count(cc)
            j,ed=fetch('/'+typ,{'select_type':'data','maxResults':cap,'municipalityCode':q})
            rr=records(j)
            at={'query_code':q,'count_response':cc if isinstance(cc,(int,dict)) and len(str(cc))<1000 else None,'count':tot,'count_fetch':ec,'data_fetch':ed,'returned':len(rr) if rr is not None else None,'response_keys':list(j) if isinstance(j,dict) else None}
            out['attempts'].append(at)
            if rr is None: continue
            pp=[(r,props(r)) for r in rr if isinstance(r,dict)]
            returned_codes=sorted({rec_code(p) for r,p in pp}-{''})
            at['record_codes']=returned_codes
            at['fields']=sorted({str(k) for r,p in pp[:5] for k in p})
            # Reject if API ignores filter; unknown record code can be matched by official municipality name later.
            if any(x!=c for x in returned_codes):
                at['filter_warning']='unexpected municipality codes; exclude foreign records'
            if not pp:
                if tot==0:out['complete']=True
                continue
            out['records']=pp
            out['complete']=tot is not None and tot==len(pp) and not any(x!=c for x in returned_codes)
            out['source_field_keys']=at['fields']
            break
        return out
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex: data=list(ex.map(per,codes))
    by={x['code']:x for x in data}
    rows=[]
    for s in sites:
        aliases={norm(a) for a in s['aliases']}
        rel={norm(a) for a in related.get(s['row'],[])}
        row={k:s[k] for k in ['row','id','name','municipality','codes','existing_coordinate','private_caution']}
        matches=[]; broad=[]; nrec=0
        for c in s['codes']:
            for r,p in by[c]['records']:
                n=record_name(p);nn=norm(n)
                if not nn:continue
                rc=rec_code(p);on=name_org(p)
                same=rc==c or (not rc and bool(on) and on in s['municipality'] and on.endswith(('市','町','村','区')))
                if rc and rc!=c:continue
                nrec+=1
                kind='exact' if nn in aliases else 'related' if nn in rel else 'substring' if any(len(a)>=4 and (a in nn or nn in a) for a in aliases) else None
                if not kind:continue
                xy,where=coord(r,p)
                m={'query_code':c,'record_code':rc,'municipality_name':on,'municipality_match':same,'record_name':n,'match_kind':kind,'coordinate_present':xy is not None,'coordinate_kind':where,'provenance':provenance(p),'approved':False}
                # Record only public-name matches without private caution; related/unknown points are not recorded numerically.
                if xy and same and not s['private_caution'] and kind=='exact':m['coordinate']=xy
                if kind=='substring':
                    if len(broad)<10:broad.append(m)
                else:matches.append(m)
        row.update(records_searched=nrec,all_queries_complete=all(by[c]['complete'] for c in s['codes']),published_org_code_hit=any(c in org_codes for c in s['codes']),matches=matches,substring_matches=broad,exact_coordinate_match=any(m['match_kind']=='exact' and m['municipality_match'] and m['coordinate_present'] for m in matches),related_coordinate_match=any(m['match_kind']=='related' and m['municipality_match'] and m['coordinate_present'] for m in matches))
        rows.append(row)
    target=[x for x in rows if not x['existing_coordinate']]
    stats={'target_sites':len(target),'org_codes_count':len(org_codes),'org_list_records':len(orecs) if orecs is not None else None,'target_org_list_hit':sum(x['published_org_code_hit'] for x in target),'target_sites_any_records':sum(x['records_searched']>0 for x in target),'target_sites_complete_queries':sum(x['all_queries_complete'] for x in target),'target_exact_name_municipality':sum(any(m['match_kind']=='exact' and m['municipality_match'] for m in x['matches']) for x in target),'target_exact_name_municipality_coordinate':sum(x['exact_coordinate_match'] for x in target),'target_related_name_municipality_coordinate':sum(x['related_coordinate_match'] for x in target),'control_exact_coordinate':sum(x['existing_coordinate'] and x['exact_coordinate_match'] for x in rows),'approved':0}
    return {'stats':stats,'organization_fetch':oe,'organization_shape':list(org) if isinstance(org,dict) else type(org).__name__,'organization_fields':list(props(orecs[0])) if orecs and isinstance(orecs[0],dict) else None,'organization_codes':org_codes,'config_fetch':ce,'config_fields':list(cfg) if isinstance(cfg,dict) else None,'query_parameters':params_by[typ],'queries':[{k:v for k,v in x.items() if k!='records'} for x in data],'rows':rows}
out={'trial':'GEO-METHOD-TRIAL-20261204-v5','scope':'32 fixed previously unset + 6 previous coordinate-present controls; research only','start_utc':start,'openapi_fetch':sc_e,'municipality_codes':codes,'sources':{}}
# Sources sequential to keep concurrent requests bounded.
for typ in ['cultural_property','tourism']:out['sources'][typ]=process(typ)
out['end_utc']=datetime.datetime.now(datetime.timezone.utc).isoformat()
out['note']='A coordinate presence or name hit is not a valid location, rights clearance, independent review or publication. Coverage list is publisher-based; compare actual municipality-code matches. No private-caution numeric values or bulk source records retained.'
(P/'bodik-v5-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v['stats'] for k,v in out['sources'].items()},ensure_ascii=False))
