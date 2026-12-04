"""Fixed cohort routing + official open-data portal discovery and public source spot-check.
Research only. Do not export private locations, owner names, or geocoded values."""
import csv,io,re,json,pathlib,urllib.request,urllib.parse,datetime,hashlib,unicodedata,concurrent.futures,time
from html.parser import HTMLParser
P=pathlib.Path(__file__).parent
plan=json.loads((P/'plan.json').read_text())
sites=[s for s in plan['sites'] if not s['existing_coordinate']]
groups={'wide_historic_area':[348,487,534,537,547,553,555,559,561,565,584],
'public_information_point':[326,351,484,556,558,574,594],
'privacy_or_access_caution':[319,532,540,551,611,616],
'published_parcel':[324,418,493,595],
'related_existing_landmark':[322,329,536,609]}
assert sorted(n for a in groups.values() for n in a)==sorted(s['row'] for s in sites)
routes={n:g for g,ns in groups.items() for n in ns}
b_return={319,322,329,418,536}
existing={609,611,616}
UA='NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked; bounded open data research)'
def get(url,cap=12_000_000):
    meta={'url':url}
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=15) as r:
            b=r.read(cap+1)
            if len(b)>cap:raise ValueError('byte cap')
            meta.update(http=r.status,final_url=r.url,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),last_modified=r.headers.get('Last-Modified'))
            return b,meta
    except Exception as e:meta['error']=str(e)[:240];return None,meta
def decode(b):
    for enc in ('utf-8-sig','cp932','utf-16'):
        try:return b.decode(enc),enc
        except UnicodeError:pass
    raise ValueError('encoding unknown')
def norm(s):return re.sub(r'\s+','',unicodedata.normalize('NFKC',str(s or '')))
def five(s):
    x=norm(s).removesuffix('.0')
    if re.fullmatch(r'\d{4,6}',x):return x.zfill(5)[:5] if len(x)!=5 else x
    return ''
def pref_parent(code):return code[:2]+'000'
def parentcity(code):
    # Ward-to-parent mapping only for the four designated city ward codes in the cohort.
    return {'26104':'26100','27114':'27100','40135':'40130','43103':'43100'}.get(code,code)
def urls(cells):
    return sorted({u.rstrip('、。)）') for c in cells for u in re.findall(r'https?://[^\s<>"　]+',str(c))})
all_codes=sorted({str(c) for s in sites for c in s['codes']})
out={'trial':'GEO-METHOD-TRIAL-20261204-v9','scope':'32 fixed formerly unset rows, not live unresolved count; official directory & targeted source verification only','start_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'groups':groups,'rows':[],'directory':{},'direct_tests':[],'approved':False}
for s in sites:
    out['rows'].append({'row':s['row'],'id':s['id'],'name':s['name'],'municipality':s['municipality'],'codes':s['codes'],'route':routes[s['row']],'owner_state_at_readback':'existing_reference' if s['row'] in existing else 'A_B_return' if s['row'] in b_return else 'A_candidate_research','approved':False})
directory_url='https://www.digital.go.jp/assets/contents/node/basic_page/field_ref_resources/2b1128e2-c699-4aa0-9206-37169a6697c8/3d2142af/20260630_resources_opendata_lg_list_02.csv'
b,m=get(directory_url);out['directory']={'fetch':m}
if b:
    try:
        t,enc=decode(b);rows=list(csv.reader(io.StringIO(t)));out['directory'].update(encoding=enc,physical_rows=len(rows),headers=rows[:4])
        # Detect the municipal code column by the number of distinct known 5-digit codes.
        possible=sorted({parentcity(c) for c in all_codes}|{pref_parent(c) for c in all_codes}|set(all_codes))
        scores=[]
        for col in range(min(60,max(map(len,rows)))):
            hits={five(r[col]) for r in rows if len(r)>col}&set(possible)
            scores.append((len(hits),col))
        score,ci=max(scores)
        if score<5:raise ValueError('municipal code column cannot be validated')
        ix={}
        for r in rows:
            if len(r)<=ci:continue
            c=five(r[ci])
            if c in possible:
                ix.setdefault(c,[]).append({'code':c,'links':urls(r),'text_cells':[x[:120] for x in r if x and not re.search(r'https?://',x)][:8]})
        out['directory'].update(code_column=ci,validated_code_hits=score,records=ix)
        for s in out['rows']:
            direct=sorted({u for c in s['codes'] for cc in {c,parentcity(c)} for r in ix.get(cc,[]) for u in r['links']})
            pref=sorted({u for c in s['codes'] for r in ix.get(pref_parent(c),[]) for u in r['links']})
            s.update(directory_direct=direct,directory_prefecture=pref)
        out['directory']['summary']={'target_codes':len(all_codes),'direct_or_parent_code_matches':sum(any(cc in ix for cc in {c,parentcity(c)}) for c in all_codes),'target_sites_with_direct_links':sum(bool(s['directory_direct']) for s in out['rows']),'target_sites_with_prefecture_links':sum(bool(s['directory_prefecture']) for s in out['rows']),'target_sites_with_either_links':sum(bool(s['directory_direct'] or s['directory_prefecture']) for s in out['rows'])}
    except Exception as e:out['directory']['parse_error']=str(e)[:250]
class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[];self.current=None
    def handle_starttag(self,tag,attrs):
        if tag=='a':self.current=[dict(attrs).get('href',''),'']
    def handle_data(self,d):
        if self.current:self.current[1]+=d
    def handle_endtag(self,tag):
        if tag=='a' and self.current:
            self.links.append(self.current);self.current=None
# Limited, explicitly identified public catalog/records, no large web crawl.
targets=[
 {'row':484,'name':'河原辺合戦古戦場跡','portal':'https://www.city.nirasaki.lg.jp/soshikiichiran/digitalsenryakuka/dx/1/opendata.html','aliases':['大坪古戦場','河原辺古戦場','河原辺合戦'],'urls':['https://www.city.nirasaki.lg.jp/material/files/group/3/bunnkazai1.csv','https://www.city.nirasaki.lg.jp/material/files/group/3/kankoushisetsu_20200327.csv']},
 {'row':556,'name':'唐松野古戦場','portal':'https://www.city.daisen.lg.jp/open-data/dataset/2025031200010/resource/fd08c667-c155-45c4-8cd5-6dadd519e018','aliases':['唐松城跡','唐松野古戦場','唐松野合戦','唐松岳'],'urls':[]},
 {'row':595,'name':'江馬輝盛の墓','portal':'https://www.city.takayama.lg.jp/shisei/1005252/1010628.html','aliases':['江馬輝盛の墓','江馬輝盛墓'],'urls':[]}
]
def inspect_case(c):
    a={k:v for k,v in c.items() if k!='urls'};a['records']=[];a['portal_fetch']={};a['source_discovery']=[]
    b,m=get(c['portal']);a['portal_fetch']=m
    sources=list(c['urls'])
    if b:
        try:
            text_,enc=decode(b);p=Links();p.feed(text_)
            for href,label in p.links:
                u=urllib.parse.urljoin(m.get('final_url',c['portal']),href)
                low=u.lower()
                if not u.startswith('https://'):continue
                if '.csv' not in low and '/download/' not in low:continue
                if c['row']==556 or re.search(r'文化財|観光施設|bunnkazai|bunkazai|cultural_property|kankou|tourism',label+' '+u,re.I):
                    if u not in sources:sources.append(u)
                    a['source_discovery'].append({'url':u,'label':norm(label)[:120]})
        except Exception as e:a['portal_parse_error']=str(e)[:150]
    # Daisen: public catalog CKAN resource id, source link already verified on official catalog.
    if c['row']==556:
        # Use the public site's own download link if present; no LGWAN-only/internal hostname access.
        for root in ['https://www.city.daisen.lg.jp/open-data/api/3/action/resource_show?id=fd08c667-c155-45c4-8cd5-6dadd519e018']:
            z,meta=get(root);a['ckan_fetch']=meta
            if z:
                try:
                    obj=json.loads(z).get('result',{});u=obj.get('url','')
                    if u.startswith('https://www.city.daisen.lg.jp/') and u not in sources:sources.append(u)
                except Exception:pass
    a['selected_urls']=sources[:6]
    for u in sources[:6]:
        rr={'fetch':{}};a['records'].append(rr)
        b,m=get(u);rr['fetch']=m
        if not b:continue
        try:
            t,enc=decode(b)
            if re.match(r'\s*<',t):raise ValueError('HTML not CSV')
            table=list(csv.reader(io.StringIO(t)))
            hi=next((i for i,row in enumerate(table[:12]) if any(re.search(r'^(名称|文化財名|文化財名称|施設名|観光施設名|施設名称|名称_漢字|名称（漢字）|名前|name)$',norm(x),re.I) for x in row)),0)
            header=table[hi];data=table[hi+1:];rr.update(encoding=enc,header=header,records=len(data),matches=[])
            namecols=[i for i,k in enumerate(header) if re.search(r'名称|文化財名|施設名|観光施設名|^name$|名前',norm(k),re.I) and not re.search(r'カナ|英語|所有|担当',k)]
            if not namecols:raise ValueError('name columns not identified')
            latcols=[i for i,k in enumerate(header) if re.search(r'^(緯度|lat|latitude)$',norm(k),re.I)]
            loncols=[i for i,k in enumerate(header) if re.search(r'^(経度|lon|lng|longitude)$',norm(k),re.I)]
            rr.update(name_columns=[header[i] for i in namecols],has_coordinate_columns=bool(latcols and loncols))
            for row in data:
                names=[row[i] for i in namecols if i<len(row)]
                if not any(alias in nm for nm in names for alias in c['aliases']):continue
                def valid_num(i,lo,hi):
                    try:return lo<=float(row[i])<=hi
                    except Exception:return False
                rr['matches'].append({'names':names,'numeric_coordinate_present':any(valid_num(i,20,46) for i in latcols) and any(valid_num(i,122,154) for i in loncols),'public_record_only':True,'approved':False})
        except Exception as e:rr['parse_error']=str(e)[:200]
    return a
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:out['direct_tests']=list(pool.map(inspect_case,targets))
out['end_utc']=datetime.datetime.now(datetime.timezone.utc).isoformat()
out['note']='Directory URLs indicate discovery coverage, not actual content/coordinate coverage. Direct spot checks not whole cohort. No private coordinate/owner data stored. Source URL and license, historical identity, location accuracy and safety require independent confirmation.'
(P/'route-and-catalog-v9-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'directory':out['directory'].get('summary'),'tests':[{'row':x['row'],'files':len(x['records']),'matches':sum(len(r.get('matches',[])) for r in x['records'])} for x in out['direct_tests']]},ensure_ascii=False),flush=True)
