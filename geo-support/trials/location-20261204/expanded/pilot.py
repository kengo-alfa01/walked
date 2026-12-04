import json,csv,io,re,unicodedata,os,time,hashlib,pathlib,urllib.request,urllib.parse,concurrent.futures
P=pathlib.Path("geo-support/trials/location-20261204/expanded")
plan=json.loads((P/"plan.json").read_text())
sites=plan["sites"]
def norm(s):
    s=unicodedata.normalize("NFKC",str(s or ""))
    s=re.sub(r"[\s・･、，()（）「」『』]", "",s)
    return s.replace("址","跡").replace("ヶ","ケ").replace("ヵ","ケ").replace("瀧","滝").replace("之","の").replace("﨑","崎")
def get(url,maxbytes=15_000_000):
    t=time.monotonic()
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"NihonKenpuroku-research/1.0 (https://github.com/kengo-alfa01/walked)","Accept":"*/*"}),timeout=25) as r:
        raw=r.read(maxbytes+1)
        if len(raw)>maxbytes:raise ValueError("size limit")
        return raw,{"url":url,"bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest(),"last_modified":r.headers.get("Last-Modified"),"seconds":round(time.monotonic()-t,3)}
def table(raw):
    for enc in ["utf-8-sig","cp932"]:
        try:return list(csv.DictReader(io.StringIO(raw.decode(enc))))
        except UnicodeDecodeError:pass
    raise ValueError("encoding")
def choose(names,patterns):
    for pat in patterns:
        for name in names:
            if name and re.search(pat,name,re.I):return name
    return None
def nummatch(r,lat,lon):
    try:
        y,x=float(r.get(lat)),float(r.get(lon))
        return 20<=y<=46 and 122<=x<=154
    except (TypeError,ValueError):return False
def namehit(n,s):
    a=norm(n)
    return a in {norm(x) for x in s["aliases"]} or any(len(norm(x))>=5 and norm(x) in a for x in s["aliases"])
def city_tokens(s):
    # municipality names in the canonical field, not whole-prefecture matching.
    v=s["municipality"]
    toks=re.findall(r"[^、・／\s,]+?[市区町村]",re.sub(r"^(?:北海道|東京都|京都府|大阪府|.{2,3}県)","",v))
    return [t for t in toks if len(t)>1]
def codh():
    meta={"license":"CC BY 4.0; individual location provenance may include Google API, old place/administrative estimate; no coordinates published by this trial","credit":"『日本歴史地名大系』施設・地点項目データセット（CODH作成） doi:10.20676/00000456","status":"not_run"}
    try:
        # Use an actually published link discovered in the official index.
        page,_=get("https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja",1_500_000)
        links=re.findall(r'href=["\']([^"\']*nrct-poi-\d{8}\.csv)["\']',page.decode("utf-8"),re.I)
        if not links:raise ValueError("dated CSV link not found")
        urls=sorted(set(urllib.parse.urljoin("https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja",x) for x in links),reverse=True)
        raw,m=get(urls[0]);meta.update(m)
        rows=table(raw);keys=list(rows[0])
        meta.update(status="loaded",row_count=len(rows),columns=keys)
        # Store bounded exact name matches with identifiers and administrative reference only.
        name=choose(keys,[r"^name$",r"^title$",r"^地名$",r"^項目名$",r"^名称$",r"name|地名|名称"])
        lat=choose(keys,[r"^latitude$",r"^lat$",r"緯度"])
        lon=choose(keys,[r"^longitude$",r"^lon$",r"^lng$",r"経度"])
        ident=choose(keys,[r"^id$",r"^項目ID$",r"^nrct_id$",r"id"])
        geo=choose(keys,[r"^住所$",r"^address$",r"^current",r"^所在地$",r"現在地|住所|address"])
        pref=choose(keys,[r"^prefecture$",r"^都道府県$",r"pref"])
        meta.update(name_field=name,latitude_field=lat,longitude_field=lon,id_field=ident,address_field=geo,pref_field=pref)
        # Additional columns for municipality and provenance if present.
        mkeys=[k for k in keys if re.search(r"municip|city|ward|address|住所|現在|所在地|市区町村|行政|都道府県|pref",k,re.I)]
        results=[]
        for s in sites:
            candidates=[]
            for r in rows:
                if not name or not namehit(r.get(name),s):continue
                fields={k:r[k] for k in mkeys if r.get(k)}
                txt=" ".join(str(x) for x in fields.values())
                city=any(t in txt for t in city_tokens(s))
                code=any(c==str(v).strip() for c in s["codes"] for v in fields.values())
                rid=str(r.get(ident,""))
                url="https://geoshape.ex.nii.ac.jp/nrct-poi/resource/"+rid[:2]+"/"+rid+".html" if re.fullmatch(r"\d{12}",rid) else None
                candidates.append({"name":r.get(name),"record_id":rid,"record_url":url,"municipality_name_or_code_match":city or code,"coordinate_present":nummatch(r,lat,lon),"metadata":{k:str(v)[:150] for k,v in fields.items() if re.search(r"municip|city|ward|pref|市区町村|都道府県",k,re.I)},"private_caution":s["private_caution"],"approved":False})
            valid=[x for x in candidates if x["municipality_name_or_code_match"] and x["coordinate_present"]]
            results.append({"id":s["id"],"row":s["row"],"name":s["name"],"status":"named_coordinate_review" if valid else "name_only_review" if candidates else "no_alias_match","candidates":candidates[:20],"municipality_matched_coordinate_count":len(valid),"name_matches":len(candidates),"existing_coordinate":s["existing_coordinate"]})
        return meta,results
    except Exception as e:
        meta.update(status="failed",reason=str(e)[:300]);return meta,[{"row":s["row"],"status":"source_failure","id":s["id"]} for s in sites]
prefmap={"02":"aomori","05":"akita","07":"fukushima","08":"ibaraki","09":"tochigi","11":"saitama","18":"fukui","19":"yamanashi","21":"gifu","25":"shiga","26":"kyoto","27":"osaka","36":"tokushima","37":"kagawa","40":"fukuoka","41":"saga","42":"nagasaki","43":"kumamoto","45":"miyazaki"}
def municipal():
    groups={}
    for s in sites:
        for c in s["codes"]:groups.setdefault(prefmap[c[:2]],[]).append(s)
    meta={"source":"https://github.com/kazuki-netizen/jp-municipal-heritage","commit":plan["municipal_index_commit"],"license":"CC BY 4.0 compilation; underlying municipal source rights individually verify","purpose":"source discovery only; no compiled/geocoded point accepted","prefectures":{}}
    allc={s["id"]:[] for s in sites};covered=set()
    for pref,items in groups.items():
        u="https://raw.githubusercontent.com/kazuki-netizen/jp-municipal-heritage/"+plan["municipal_index_commit"]+"/data/"+pref+".jsonl"
        try:
            raw,m=get(u,10_000_000)
            rows=[json.loads(l) for l in raw.decode("utf-8-sig").splitlines() if l.strip()]
            meta["prefectures"][pref]={**m,"status":"loaded","rows":len(rows)}
            for s in items:
                covered.add(s["id"])
                for r in rows:
                    city=any(t in str(r.get("municipality","")) for t in city_tokens(s)) or str(r.get("municipality","")) in s["municipality"]
                    if city and namehit(r.get("name"),s):
                        allc[s["id"]].append({"name":r.get("name"),"municipality":r.get("municipality"),"source_url":r.get("source_url"),"source_format":r.get("source_format"),"fetched_at":r.get("fetched_at"),"location_field_present":bool(r.get("location")),"designation":r.get("designation"),"approved":False})
        except Exception as e:meta["prefectures"][pref]={"status":"failed","reason":str(e)[:300],"url":u}
    res=[]
    for s in sites:
        c=allc[s["id"]]
        res.append({"row":s["row"],"id":s["id"],"name":s["name"],"status":"official_source_index_hit" if c else "no_alias_match_in_index" if s["id"] in covered else "source_failure","matches":c[:10],"match_count":len(c),"existing_coordinate":s["existing_coordinate"]})
    return meta,res
def commons():
    # Small bounded trial: first eight previously untested sites by fixed row order;
    # search names only (no private coordinates); use official API, no images downloaded.
    chosen=[s for s in sites if s["row"] not in [302,366,371,427,319,326,540,595] and not s["private_caution"]][:8]
    out=[]
    for s in chosen:
        q=s["aliases"][0]
        u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode({"action":"query","format":"json","generator":"search","gsrsearch":'"'+q+'" filetype:bitmap',"gsrnamespace":"6","gsrlimit":8,"prop":"coordinates|imageinfo","iiprop":"timestamp","colimit":8,"formatversion":2})
        try:
            raw,m=get(u,2_000_000);d=json.loads(raw)
            if d.get("error"):raise ValueError(str(d["error"])[:200])
            pages=[p for p in d.get("query",{}).get("pages",[]) if re.search(r"\.(jpg|jpeg|png|tif|tiff|webp)$",p.get("title",""),re.I)]
            out.append({"row":s["row"],"id":s["id"],"query":q,"status":"files_found" if pages else "no_file_match","source":u,"files":[{"title":p.get("title"),"pageid":p.get("pageid"),"coordinate_metadata_present":bool(p.get("coordinates"))} for p in pages],"file_count":len(pages),"coordinate_file_count":sum(bool(p.get("coordinates")) for p in pages),"warning":"search match only, no photo/object coordinate classification or adoption"})
        except Exception as e:out.append({"row":s["row"],"id":s["id"],"query":q,"status":"lookup_failure","reason":str(e)[:300],"source":u})
        time.sleep(1)
    return out
# Independent bulk sources. One fetch per prefecture; bounded.
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
    a,b,c=ex.submit(codh),ex.submit(municipal),ex.submit(commons)
    def collect(f, label, default):
        try:return f.result()
        except Exception as e:
            print(label,"failed",str(e),flush=True)
            return default
    cm,cr=collect(a,"codh",({"status":"failed_unhandled"},[{"row":s["row"],"id":s["id"],"status":"source_failure"} for s in sites]))
    mm,mr=collect(b,"municipal",({"status":"failed_unhandled"},[{"row":s["row"],"id":s["id"],"status":"source_failure"} for s in sites]))
    ph=collect(c,"commons",[])
out={"run_id":os.getenv("GITHUB_RUN_ID"),"revision":"v3-address-column-and-image-filter","scope_count":len(sites),"canonical_has_coordinate_count":sum(s["existing_coordinate"] for s in sites),"codh_metadata":cm,"codh":cr,"municipal_metadata":mm,"municipal":mr,"commons_sample":ph,"approved":False}
(P/"results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({"codh":cm,"codh_hits":sum(x.get("municipality_matched_coordinate_count",0)>0 for x in cr),"municipal_hits":sum(x.get("match_count",0)>0 for x in mr),"commons_files":sum(x.get("file_count",0)>0 for x in ph)},ensure_ascii=False),flush=True)
