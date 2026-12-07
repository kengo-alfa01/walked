"""Review5: verify new official office sources and
recent prefectural office-table corroborations. Never use address centroids,
never alter the game acquisition graph, and never release.
"""
import datetime,json,re,unicodedata,hashlib,urllib.request,math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from collections import Counter,defaultdict
from shapely.geometry import shape,Point
from shapely.ops import unary_union
from shapely.validation import make_valid
import mapbox_vector_tile
R=Path("geo-municipal-review")
def read(n):return json.loads((R/n).read_text(encoding="utf-8"))
def write(n,x):
    p=R/n;p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");print(n,hashlib.sha256(p.read_bytes()).hexdigest())
N=read("national-office-master.json");P=read("prototype-office-points.json");F=read("office-followup.json")
assert N["version"]=="20261207-review4" and N["counts"]=={"hold":1764,"missing":7,"verified-prototype":121}
old={x["code"]:x for x in P["entries"]};assert len(old)==121
rows={x["code"]:x for x in N["rows"]};assert len(rows)==1892
reg=json.loads(Path("data/title-registry.json").read_text());areas={x["code"]:x for x in reg["areas"]}
geo=json.loads(Path("/tmp/municipal-boundaries.geojson").read_text());shapes=defaultdict(list)
for f in geo["features"]:
    c=str(f.get("id") or f.get("properties",{}).get("code") or f.get("properties",{}).get("id") or "").zfill(5)
    if c in areas:shapes[c].append(make_valid(shape(f["geometry"])))
poly={c:unary_union(v) for c,v in shapes.items()};assert set(poly)==set(areas)==set(rows)
def inside(c,p):return len(p)==2 and all(isinstance(x,(int,float)) and math.isfinite(x) for x in p) and poly[c].covers(Point(*p))
def dist(p,q):
    a,b=map(math.radians,[p[1],q[1]])
    return 2*6371008.8*math.asin(math.sqrt(math.sin((b-a)/2)**2+math.cos(a)*math.cos(b)*math.sin(math.radians(q[0]-p[0])/2)**2))
kanji={"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"〇":0,"零":0}
def num(m):
    s=m.group(1)
    if "十" in s:
        a,b=s.split("十");n=(kanji.get(a,1) if a else 1)*10+(kanji.get(b,0) if b else 0)
    else:n=int("".join(str(kanji[x]) for x in s))
    return str(n)+m.group(2)
def norm(s):
    s=unicodedata.normalize("NFKC",str(s));s=re.sub(r"[\s　]","",s)
    s=re.sub(r"([一二三四五六七八九十〇零]+)(丁目|番地|番|号)",num,s)
    s=re.sub("[‐‑‒–—―−－ー]","-",s);s=re.sub(r"丁目|番地の|番地|番|号","-",s)
    s=re.sub(r"大字|字(?=[^\d])","",s);s=re.sub("-+","-",s)
    return s.strip("-")
def addr(s,name):
    a=norm(s);nn=norm(name);i=a.find(nn)
    return a[i:] if i>=0 else a
def base(c,facility,point,evidence,url,version,sha,license,attribution):
    r=rows[c];return {"code":c,"name":r["name"],"prefecture":r["prefecture"],"facility":facility,"facilityClass":"1","point":point,"crs":"EPSG:4326","officialEvidence":evidence,"sourceURL":url,"sourceVersion":version,"sourceSHA256":sha,"checkedAt":"2026-12-07","license":license,"attribution":attribution,"state":"verified-prototype"}
added=[];held=[]
def promote(c,entry,ev,reason,method):
    assert c not in old and c not in added and rows[c]["status"] in ("hold","missing")
    assert entry["code"]==c and inside(c,entry["point"])
    assert entry["sourceURL"].startswith("https://") and re.fullmatch("[0-9a-f]{64}",entry["sourceSHA256"]) and entry["license"] and entry["attribution"]
    ev["insideBoundary"]=True
    rows[c].update({"status":"verified-prototype","reason":reason,"representativePoint":entry["point"],"supplementReview":ev,"selectedSource":{k:entry[k] for k in ("sourceURL","sourceVersion","sourceSHA256","license","attribution","crs")}})
    P["entries"].append(entry);added.append(c);return {"code":c,"name":rows[c]["name"],"method":method}

import io,zipfile,shapefile
from email.utils import parsedate_to_datetime
from pyproj import Transformer,CRS
from urllib.parse import urlparse
def get(u):
    req=urllib.request.Request(u,headers={"User-Agent":"NihonKenfuroku official office point comparison/1.0"})
    with urllib.request.urlopen(req,timeout=20) as f:return f.read(),f.headers.get("Last-Modified"),f.geturl()
def tile(p,z):
    n=2**z;return int((p[0]+180)/360*n),int((1-math.asinh(math.tan(math.radians(p[1])))/math.pi)/2*n)
def fromtile(x,y,z,px,py,ext):
    n=2**z;return [(x+px/ext)/n*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+py/ext)/n))))]
def age_ok(s):
    try:return datetime.date(2026,7,1)<=parsedate_to_datetime(s).date()<=datetime.date(2026,12,7)
    except:return False
bulk=read("review5-prefecture-address-matches.json")
assert bulk["baseVersion"]=="20261207-review4"
prev=read("review4-validation-results.json");previously_checked={x["code"] for x in prev["bulkChecks"]}
all_tasks=[(p,x) for p in bulk["results"] for x in p["matches"]]
assert len(all_tasks)==348 and len({x["code"] for p,x in all_tasks})==348
tasks=[(p,x) for p,x in all_tasks if x["code"] not in previously_checked]
assert len(tasks)==317
# Read each necessary GSI tile once. Bounded four-worker concurrency. Do not
# crawl whole areas or store unrelated feature data. First use current vector,
# then require exact address-coded public-facility corroboration for survivors.
def gettile(t):
    dataset,z,x,y=t
    ext="pbf" if dataset=="experimental_bvmap" else "geojson"
    u=f"https://cyberjapandata.gsi.go.jp/xyz/{dataset}/{z}/{x}/{y}.{ext}"
    out={"url":u,"dataset":dataset}
    try:
        raw,lm,final=get(u)
        assert urlparse(final).hostname=="cyberjapandata.gsi.go.jp"
        out.update({"url":final,"sha256":hashlib.sha256(raw).hexdigest(),"lastModified":lm})
        hits=[]
        if ext=="pbf":
            j=mapbox_vector_tile.decode(raw,default_options={"y_coord_down":True});d=j.get("label",{})
            for f in d.get("features",[]):
                prop=f.get("properties",{});g=f.get("geometry",{})
                if g.get("type")!="Point" or int(prop.get("annoCtg",0))!=881:continue
                q=fromtile(x,y,z,*g["coordinates"],d.get("extent",4096))
                hits.append({"name":prop.get("knj"),"point":q,"category":881})
        else:
            j=json.loads(raw)
            for f in j.get("features",[]):
                prop=f.get("properties",{});g=f.get("geometry",{})
                if g.get("type")!="Point" or prop.get("class")!="PFPt" or prop.get("type")!="地方の機関":continue
                hits.append({"name":prop.get("pfName"),"address":prop.get("Address"),"code":prop.get("admCode"),"point":g["coordinates"]})
        out["hits"]=hits
    except Exception as ex:out["error"]=str(ex)
    return t,out
def prepare(task):
    pref,e=task;c=e["code"];r=rows[c]
    p05=[a for a in r["officeChecks"] if a["insideBoundary"] and a["nameClassMatch"] and a["address"]==e["p05Address"] and a["facility"]==e["facility"]]
    assert len(p05)==1 and r["status"]=="hold" and c not in old
    point=p05[0]["point"];assert inside(c,point)
    return {"code":c,"name":r["name"],"prefectureURL":pref["url"],"prefectureSHA256":pref["sha256"],"prefectureTitle":pref["title"],"officialPageDateEvidence":pref.get("dateEvidence",[]),"officialPageLastModified":pref.get("lastModified"),"prefectureEvidence":e,"point":point}
items=[prepare(t) for t in tasks]
vector_keys={("experimental_bvmap",14,*tile(x["point"],14)) for x in items}
with ThreadPoolExecutor(max_workers=4) as ex:vector=dict(ex.map(gettile,sorted(vector_keys)))
survivors=[]
for v in items:
    c=v["code"];p=v["point"];e=v["prefectureEvidence"];t=vector[("experimental_bvmap",14,*tile(p,14))]
    v["vector"]={k:x for k,x in t.items() if k!="hits"}
    if t.get("error") or not age_ok(t.get("lastModified")):
        v["reason"]="2026年7月以降のGSIタイル更新情報未確認";continue
    hits=[h for h in t["hits"] if h["name"]==e["facility"] and inside(c,h["point"])]
    if not hits:v["reason"]="同一タイルに同名役場注記なし";continue
    best=min(hits,key=lambda h:dist(p,h["point"]));d=dist(p,best["point"])
    v["vector"]["matchedFeature"]=best;v["vector"]["distanceMeters"]=round(d,2)
    if d>25:v["reason"]="現行地図注記との見かけ距離25m超";continue
    survivors.append(v)
pf_keys={("experimental_pfpt",15,*tile(x["point"],15)) for x in survivors}
with ThreadPoolExecutor(max_workers=4) as ex:pf=dict(ex.map(gettile,sorted(pf_keys)))
bulk_added=[]
for v in survivors:
    c=v["code"];p=v["point"];e=v["prefectureEvidence"];t=pf[("experimental_pfpt",15,*tile(p,15))]
    v["facilityEvidence"]={k:x for k,x in t.items() if k!="hits"}
    if t.get("error"):v["reason"]="GSI公共施設データ取得失敗";continue
    # A second exact code + full address record is required for all cases,
    # including undated prefectural pages; no HTTP Last-Modified shortcut.
    hits=[h for h in t["hits"] if h["code"]==c and h["name"]==e["facility"] and addr(h.get("address",""),v["name"])==addr(e["p05Address"],v["name"]) and inside(c,h["point"])]
    unique={tuple(h["point"]):h for h in hits}
    if len(unique)!=1:v["reason"]="GSI公共施設名・コード・住所の一意一致なし";continue
    h=next(iter(unique.values()));d=dist(p,h["point"])
    v["facilityEvidence"]["matchedFeature"]=h;v["facilityEvidence"]["distanceMeters"]=round(d,2)
    if d>25:v["reason"]="GSI公共施設点との見かけ距離25m超";continue
    v["decision"]="verified-prototype"
    ev={"method":"P05-official-prefecture-address-GSI-code-address-recent-vector","currentOfficeEvidence":v["prefectureURL"],"officialAddress":e["address"],"p05Address":e["p05Address"],"prefectureSHA256":v["prefectureSHA256"],"prefectureTitle":v["prefectureTitle"],"prefectureDateEvidence":v["officialPageDateEvidence"],"prefectureLastModified":v["officialPageLastModified"],"table":e["table"],"tableRow":e["tableRow"],"nameCell":e["nameCell"],"facilityEvidence":v["facilityEvidence"],"corroborationURL":v["vector"]["url"],"corroborationSHA256":v["vector"]["sha256"],"corroborationLastModified":v["vector"]["lastModified"],"apparentDistanceMeters":v["vector"]["distanceMeters"],"maximumPrototypeDistanceMeters":25,"qualification":"隔離用。公式都道府県一覧の取得時住所＋GSI公共施設名/自治体コード/住所＋2026年7月以降更新タイルの同名役場注記＋P05座標との近接照合。ページ更新日不明はそのまま保持。GSI個別施設の更新日・庁舎現地測量は保証しない。P05点のみ採用、GSI座標は転用しない。"}
    bulk_added.append(promote(c,base(c,e["facility"],p,v["prefectureURL"],N["sourceURL"],N["sourceVersion"],N["sourceSHA256"],N["license"],N["attribution"]),ev,"公式役場一覧住所・GSI施設コード住所・2026年更新タイル注記・P05点近接・行政界一致","P05-triple"))
# Asahikawa: official current facility GIS with explicit JGD2011 plane zone XII.
# Extract only named city-office point and public address fields.
special_added=[];special=[]
u="https://www.city.asahikawa.hokkaido.jp/700/735/755/756/d083431_d/fil/012041_GIS_010101.zip"
page="https://www.city.asahikawa.hokkaido.jp/700/735/755/756/d083431.html"
lic="https://www.city.asahikawa.hokkaido.jp/700/jouhouseisaku/jouhouseisaku004/d054760.html"
mon="https://www.city.asahikawa.hokkaido.jp/700/701/summary/d077720.html"
c="01204";result={"code":c,"name":"旭川市","sourceURL":u,"sourcePage":page,"licensePage":lic,"monumentEvidence":mon,"sourceDate":"2026-03-02","sourceCRS":"EPSG:6680 (JGD2011 / Japan Plane Rectangular CS XII; verify PRJ equivalent)","matched":[]}
try:
    raw,lm,final=get(u);result.update({"sourceURL":final,"sha256":hashlib.sha256(raw).hexdigest(),"lastModified":lm})
    z=zipfile.ZipFile(io.BytesIO(raw))
    for shp in z.namelist():
        if not shp.lower().endswith(".shp"):continue
        stem=shp[:-4];dbf=stem+".dbf";prj=stem+".prj";shx=stem+".shx"
        if not all(x in z.namelist() for x in (dbf,prj)):continue
        crs=CRS.from_wkt(z.read(prj).decode("utf-8-sig"))
        assert crs.equals(CRS.from_epsg(6680),ignore_axis_order=True),str(crs)
        tr=Transformer.from_crs(crs,4326,always_xy=True)
        # Handle source DBF charset exactly; use explicit .cpg if available.
        cpg=stem+".cpg"
        enc=z.read(cpg).decode().strip() if cpg in z.namelist() else "cp932"
        if enc in ("932","ANSI 932"):enc="cp932"
        r=shapefile.Reader(shp=io.BytesIO(z.read(shp)),dbf=io.BytesIO(z.read(dbf)),shx=io.BytesIO(z.read(shx)) if shx in z.namelist() else None,encoding=enc)
        for sr in r.iterShapeRecords():
            d=sr.record.as_dict()
            names=[str(v).strip() for v in d.values() if str(v).strip() in ("旭川市役所","旭川市役所総合庁舎","旭川市総合庁舎","総合庁舎")]
            if not names:continue
            addresses=[str(v).strip() for v in d.values() if "7条通9" in unicodedata.normalize("NFKC",str(v)).replace(" ","") or "七条通九" in str(v)]
            if sr.shape.shapeType not in (1,11,21) or len(sr.shape.points)!=1:continue
            q=list(tr.transform(*sr.shape.points[0]))
            result["matched"].append({"name":names[0],"addresses":addresses,"point":q,"insideBoundary":inside(c,q),"crs":crs.to_string(),"shapefile":shp})
    # Monument is a separate observed site, not a replacement point.
    landmark=[142+21/60+53.7233/3600,43+46/60+17.2891/3600]
    exact=[x for x in result["matched"] if x["addresses"] and x["insideBoundary"] and dist(x["point"],landmark)<=100]
    if len(exact)==1:
        a=exact[0];ev={"method":"city-current-public-facility-GIS-and-monument","currentOfficeEvidence":mon,"sourcePage":page,"sourceLicensePage":lic,"sourceDate":"2026-03-02","sourceAddress":a["addresses"][0],"sourceFacility":a["name"],"sourceCRS":a["crs"],"monumentDate":"2023-09-01","apparentDistanceMeters":round(dist(a["point"],landmark),2),"qualification":"市GIS点を変換し採用。別地点の庁舎完成記念経緯度標は照合用のみ。"}
        special_added.append(promote(c,base(c,a["name"],a["point"],mon,final,"2026-03-02",result["sha256"],"CC BY 2.1 JP","旭川市「あさひかわデジタルマップ」公共施設データ（2026年3月2日）を座標変換・抽出。CC BY 2.1 JP"),ev,"市公式2026年公共施設GIS・現行庁舎住所・測地系・行政界・庁舎完成時経緯度標照合","city-GIS"))
        result["decision"]="verified-prototype"
    else:result["reason"]="住所/座標/施設一致の一意性未確認"
except Exception as ex:result["reason"]="公式GISの取得・解析またはCRS照合未完: "+str(ex)
special.append(result)
assert all(old[c]==next(x for x in P["entries"] if x["code"]==c) for c in old)
P["entries"].sort(key=lambda x:x["code"]);assert len(P["entries"])==len({x["code"] for x in P["entries"]})
N["version"]="20261207-review5";N["counts"]=dict(Counter(x["status"] for x in N["rows"]))
rejected=[{"code":v["code"],"name":v["name"],"reason":v.get("reason","未確認")} for v in items if v.get("decision")!="verified-prototype"]
N["review5Summary"]={"officialAddressMatches":len(all_tasks),"previouslyCheckedSkipped":len(all_tasks)-len(tasks),"newChecked":len(tasks),"vectorSurvivors":len(survivors),"vectorTileCount":len(vector_keys),"facilityTileCount":len(pf_keys),"bulkAdded":bulk_added,"specialAdded":special_added,"held":rejected}
yes={x["code"] for x in P["entries"]};needed=set(F["targetCodes"])
F["verifiedPrototypeTargetCodes"]=sorted(needed&yes);F["remainingTargetCodes"]=sorted(needed-yes)
F["missing"]=[{"code":r["code"],"name":r["name"],"reason":r["reason"]} for r in N["rows"] if r["status"]=="missing"]
F["officialAddressMismatch"]=[x for x in F["officialAddressMismatch"] if x["code"] not in yes]
F["review5"]=N["review5Summary"]
S=read("site-approval-review.json")
summary={"schema":"GEO-MUNICIPAL-REVIEW5-RESULT-v1","counts":N["counts"],"summary":N["review5Summary"],"bulkChecks":items,"specialChecks":special,"targetVerified":len(yes&needed),"remainingTargetCodes":F["remainingTargetCodes"],"targetSiteCoverage":sum(x["disposition"]=="candidate" and any(c in yes for c in x["codes"]) for x in S["entries"]),"previous121Preserved":True}
write("national-office-master.json",N);write("prototype-office-points.json",P);write("office-followup.json",F);write("review5-validation-results.json",summary)
print("GEO_REVIEW5_RESULT",json.dumps({"counts":N["counts"],"bulkAdded":len(bulk_added),"specialAdded":special_added,"specialChecks":special,"matches":len(all_tasks),"newChecked":len(tasks),"skipped":len(all_tasks)-len(tasks),"vectorSurvivors":len(survivors),"tiles":[len(vector_keys),len(pf_keys)],"targetVerified":len(yes&needed),"targetSiteCoverage":summary["targetSiteCoverage"],"previous121Preserved":True},ensure_ascii=False))
