"""Check API geometry versus exact public source resource, research only."""
import urllib.request,urllib.parse,json,csv,io,pathlib,hashlib,datetime
P=pathlib.Path(__file__).parent
UA='NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked)'
def get(url):
    e={'url':url}
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=12) as r:
            b=r.read(10_000_001);e.update(http=r.status,bytes=len(b),sha256=hashlib.sha256(b).hexdigest())
            if len(b)>10_000_000:raise ValueError('size limit')
            return b,e
    except Exception as ex:e['error']=str(ex)[:200];return None,e
def getj(url):
    b,e=get(url)
    try:return json.loads(b),e
    except Exception:return None,e
cases=[{'row':302,'code':'45201','name':'島津家久・豊久公墓二基','resource_id':'04ef0f13-746d-4b69-8924-a9968aad5ffa','known_raw':'https://data.bodik.jp/dataset/877e57b8-9ae9-46a6-a438-acc2ffdfb0fd/resource/04ef0f13-746d-4b69-8924-a9968aad5ffa/download/bunkazai20230215.csv'},{'row':595,'code':'21203','name':'江馬輝盛の墓','resource_id':'581e5b53-b179-4b46-bae0-27b1bd314fe1'}]
out=[]
for c in cases:
    e={**c,'approved':False,'api_matches':[],'catalog_checks':[]}
    u='https://wapi.bodik.jp/cultural_property?'+urllib.parse.urlencode({'select_type':'data','maxResults':2000,'municipalityCode':c['code']})
    j,f=getj(u);e['api_fetch']=f
    for x in (j or {}).get('resultsets',{}).get('features',[]):
        p=x.get('properties',{})
        if p.get('name')!=c['name'] or p.get('resource_id')!=c['resource_id']:continue
        e['api_matches'].append({'name':p.get('name'),'resource_id':p.get('resource_id'),'resource_organ_code':p.get('resource_organ_code'),'geometry':x.get('geometry'),'coordinate_related_fields':{k:v for k,v in p.items() if k.lower() in ('latitude','longitude','lat','lon','lng','coordinates')},'geometry_key_present':'geometry' in x,'record_keys':list(x)})
    raw=c.get('known_raw')
    for host in ['https://data.bodik.jp','https://odm.bodik.jp','https://gifu-opendata.pref.gifu.lg.jp']:
        a,f=getj(host+'/api/3/action/resource_show?'+urllib.parse.urlencode({'id':c['resource_id']}))
        chk={'fetch':f,'found':bool((a or {}).get('success'))}
        if chk['found']:
            res=a['result'];chk['resource']={k:res.get(k) for k in ['id','name','format','url','package_id','last_modified']}
            if not raw and str(res.get('format','')).upper()=='CSV':
                url=res.get('url')
                if isinstance(url,str) and url.startswith('https://'):raw=url
            pkg=res.get('package_id')
            if pkg:
                pp,ff=getj(host+'/api/3/action/package_show?'+urllib.parse.urlencode({'id':pkg}))
                chk['package_fetch']=ff
                if (pp or {}).get('success'):
                    p=pp['result'];chk['package']={k:p.get(k) for k in ['id','name','title','license_id','license_title','license_url','metadata_modified']}
                    chk['organization_title']=(p.get('organization') or {}).get('title')
            e['catalog_checks'].append(chk);break
        e['catalog_checks'].append(chk)
    if raw:
        b,f=get(raw);e['raw_fetch']=f;e['raw_matches']=[]
        if b:
            for enc in ['utf-8-sig','cp932']:
                try:t=b.decode(enc);break
                except UnicodeDecodeError:t=None
            if t is not None:
                reader=csv.DictReader(io.StringIO(t));e['raw_columns']=reader.fieldnames
                for row in reader:
                    if str(row.get('名称','')).strip()==c['name']:
                        e['raw_matches'].append({k:v for k,v in row.items() if k and k.strip() in ['名称','緯度','経度','latitude','longitude','全国地方公共団体コード','市区町村コード','所在地_全国地方公共団体コード']})
    out.append(e)
result={'trial':'v5-origin-check','date_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'cases':out,'approved':False,'note':'No residential addresses or owner data retained; API geometry and raw columns checked only on public named historic resources.'}
(P/'bodik-origin-check-v5-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False))
