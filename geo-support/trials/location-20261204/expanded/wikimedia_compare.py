"""Research-only, fixed 32 previously unset sites. No coordinate approval or production writes."""
import json, pathlib, urllib.parse, urllib.request, urllib.error, time, unicodedata, concurrent.futures
from datetime import datetime, timezone
P=pathlib.Path(__file__).parent
plan=json.loads((P/'plan.json').read_text())
sites=[s for s in plan['sites'] if not s['existing_coordinate']]
assert len(sites)==32 and len({s['id'] for s in sites})==32
UA='NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked; research-only location-source evaluation)'
WD='https://www.wikidata.org/w/api.php'
CO='https://commons.wikimedia.org/w/api.php'
def api(base, **p):
    url=base+'?'+urllib.parse.urlencode(dict(format='json',formatversion=2,**p))
    try:
        req=urllib.request.Request(url, headers={'User-Agent':UA,'Accept':'application/json'})
        with urllib.request.urlopen(req,timeout=12) as r: j=json.load(r)
        if 'error' in j: return None, str(j['error'])[:300]
        return j,None
    except Exception as e: return None, str(e)[:300]
def norm(x): return unicodedata.normalize('NFKC',x or '').replace(' ','').replace('・','').strip()
def base(s): return {k:s[k] for k in ['row','id','name','municipality','private_caution']}
def claim(e,k):
    return [x['mainsnak']['datavalue']['value'] for x in e.get('claims',e.get('statements',{})).get(k,[]) if x.get('rank')!='deprecated' and 'datavalue' in x.get('mainsnak',{})]
def wd_search():
    out=[]
    for s in sites:
        # All searches use the same rule, up to first two aliases.
        result={**base(s),'queries':[],'search_matches':[]}
        candidates={}
        for alias in s['aliases'][:2]:
            j,e=api(WD,action='wbsearchentities',search=alias,language='ja',uselang='ja',type='item',limit=5)
            result['queries'].append({'alias':alias,'error':e})
            for h in (j or {}).get('search',[]):
                candidates[h['id']]={'qid':h['id'],'label':h.get('label',''),'description':h.get('description',''),'url':'https://www.wikidata.org/wiki/'+h['id']}
            if e and ('429' in e or '403' in e): break
            time.sleep(.15)
        result['search_matches']=list(candidates.values())
        out.append(result)
    ids=sorted({c['qid'] for r in out for c in r['search_matches']})
    entities={}; errs=[]
    for i in range(0,len(ids),40):
        j,e=api(WD,action='wbgetentities',ids='|'.join(ids[i:i+40]),props='labels|aliases|claims',languages='ja|en')
        if e: errs.append(e)
        else: entities.update(j.get('entities',{}))
    locids=sorted({v.get('id') for e in entities.values() for v in claim(e,'P131') if isinstance(v,dict) and v.get('id')})
    locations={}
    for i in range(0,len(locids),40):
        j,e=api(WD,action='wbgetentities',ids='|'.join(locids[i:i+40]),props='labels',languages='ja|en')
        if e: errs.append(e)
        else: locations.update(j.get('entities',{}))
    for s,r in zip(sites,out):
        aliases={norm(a) for a in s['aliases']}
        for c in r['search_matches']:
            e=entities.get(c['qid'])
            if not e: c['metadata_status']='not_retrieved'; continue
            names=[v.get('value','') for v in e.get('labels',{}).values()]+[v.get('value','') for vs in e.get('aliases',{}).values() for v in vs]
            c['exact_alias_match']=bool(aliases.intersection(map(norm,names)))
            c['p625_present']=bool(claim(e,'P625'))
            c['p18_present']=bool(claim(e,'P18'))
            c['p373_present']=bool(claim(e,'P373'))
            loc=[]
            for v in claim(e,'P131'):
                q=v.get('id','')
                a=locations.get(q,{}).get('labels',{})
                loc.append({'qid':q,'label':a.get('ja',a.get('en',{})).get('value','')})
            c['p131']=loc
            c['municipality_text_match']=any(x['label'] and len(x['label'])>=3 and x['label'] in s['municipality'] and x['label'].endswith(('市','町','村','区')) and not x['label'].endswith('郡') for x in loc)
            c['source_reference_count']=sum(len(x.get('references',[])) for x in e.get('claims',{}).get('P625',[]))
            # No coordinates saved: these are discovery signals, not public/pin decisions.
        r['exact_name_with_coordinate_count']=sum(c.get('exact_alias_match',False) and c.get('p625_present',False) for c in r['search_matches'])
        r['exact_name_municipality_coordinate_count']=sum(c.get('exact_alias_match',False) and c.get('p625_present',False) and c.get('municipality_text_match',False) for c in r['search_matches'])
    return {'rows':out,'metadata_errors':errs}
def commons_search():
    out=[]
    for s in sites:
        r={**base(s),'files':[],'queries':[]}
        for alias in s['aliases'][:2]:
            q='"'+alias+'" filetype:bitmap'
            j,e=api(CO,action='query',generator='search',gsrsearch=q,gsrnamespace=6,gsrlimit=5,prop='coordinates|imageinfo',iiprop='mime')
            r['queries'].append({'alias':alias,'error':e})
            for p in (j or {}).get('query',{}).get('pages',[]):
                if p.get('missing') or not p.get('pageid') or not any(i.get('mime','').startswith('image/') for i in p.get('imageinfo',[])): continue
                if p['pageid'] not in {x['pageid'] for x in r['files']}:
                    r['files'].append({'pageid':p['pageid'],'title':p['title'],'url':'https://commons.wikimedia.org/wiki/Special:FilePath/'+urllib.parse.quote(p['title'].removeprefix('File:')),'geodata_present':bool(p.get('coordinates'))})
            if e and ('429' in e or '403' in e): break
            time.sleep(.15)
        out.append(r)
    ids=sorted({'M'+str(f['pageid']) for r in out for f in r['files']})
    entities={}; errs=[]
    for i in range(0,len(ids),40):
        j,e=api(CO,action='wbgetentities',ids='|'.join(ids[i:i+40]))
        if e: errs.append(e)
        else: entities.update(j.get('entities',{}))
    for r in out:
        for f in r['files']:
            e=entities.get('M'+str(f['pageid']))
            f['sdc_retrieved']=bool(e and not e.get('missing'))
            if e:
                f['p9149_depicted_coordinate_present']=bool(claim(e,'P9149'))
                f['p1259_camera_coordinate_present']=bool(claim(e,'P1259'))
                f['p180_depicts_present']=bool(claim(e,'P180'))
        r['depicted_coordinate_files']=sum(f.get('p9149_depicted_coordinate_present',False) for f in r['files'])
        r['camera_coordinate_files']=sum(f.get('p1259_camera_coordinate_present',False) for f in r['files'])
        # No assumption that search matches depict the requested site.
    return {'rows':out,'metadata_errors':errs}
start=datetime.now(timezone.utc).isoformat()
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
    a=executor.submit(wd_search);b=executor.submit(commons_search)
    wd=a.result();co=b.result()
def successful(r): return any(q['error'] is None for q in r['queries'])
stats={'scope':len(sites),'wikidata_search_success':sum(map(successful,wd['rows'])),'wikidata_exact_name_coordinate_sites':sum(r['exact_name_with_coordinate_count']>0 for r in wd['rows']),'wikidata_exact_name_municipality_coordinate_sites':sum(r['exact_name_municipality_coordinate_count']>0 for r in wd['rows']),'commons_search_success':sum(map(successful,co['rows'])),'commons_image_hit_sites':sum(bool(r['files']) for r in co['rows']),'commons_sdc_depicted_coordinate_hit_sites':sum(r['depicted_coordinate_files']>0 for r in co['rows']),'commons_sdc_camera_coordinate_hit_sites':sum(r['camera_coordinate_files']>0 for r in co['rows']),'approved':0}
result={'trial':'GEO-METHOD-TRIAL-20261204-v4','scope':'fixed 32 unset at v2 baseline, not current live count','start':start,'end':datetime.now(timezone.utc).isoformat(),'stats':stats,'wikidata':wd,'commons':co,'warnings':['Search hits are not identity or coordinates approved for publication.','P131 direct municipality substring heuristic can miss municipality or match wrong names; manual original source check required.','Two alias searches are not exhaustive; failed API calls do not mean absent.','No coordinate values stored, and all private-caution cases remain protected.','Commons SDC only; geodata is not automatically camera/subject; image files not reused.']}
(P/'wikimedia-results-v4.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(stats,ensure_ascii=False))
