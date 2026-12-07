"""Review4: adopt independently verified GSI public office points and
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
assert N["version"]=="20261207-review3" and N["counts"]=={"hold":1840,"missing":16,"verified-prototype":36}
old={x["code"]:x for x in P["entries"]};assert len(old)==36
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
sources=read("review4-gsi-office-candidates.json")
assert sources["schema"]=="GEO-MUNICIPAL-GSI-REVIEW4-v1"
gsi_added=[]
for it in sources["results"]:
    c=it["code"];name=it["name"];exact=[]
    assert rows[c]["name"]==name
    for a in it["sourceRecords"]:
        prop=a["properties"]
        if a["dataset"]!="experimental_pfpt" or not a["exactName"] or prop.get("class")!="PFPt" or prop.get("type")!="地方の機関" or prop.get("admCode")!=c or prop.get("pfName") not in it["aliases"] or addr(prop.get("Address",""),name)!=addr(it["address"],name) or not inside(c,a["point"]):continue
        exact.append(a)
    candidates={tuple(a["point"]):a for a in exact}
    if len(candidates)!=1:
        held.append({"code":c,"name":name,"method":"GSI","reason":"施設名・公式住所・自治体コード・行政界の一意一致なし"});continue
    a=next(iter(candidates.values()));p=a["point"]
    corroborations=[v for v in it["sourceRecords"] if v["dataset"]=="experimental_bvmap" and v["exactName"] and v["properties"].get("knj") in it["aliases"] and int(v["properties"].get("annoCtg",0))==881 and inside(c,v["point"])]
    if not corroborations:
        held.append({"code":c,"name":name,"method":"GSI","reason":"新しい地図施設注記による照合なし"});continue
    v=min(corroborations,key=lambda x:dist(p,x["point"]));d=dist(p,v["point"])
    # Address reference and old office points are search seeds only, never selected.
    if d>25 or c=="41202":
        held.append({"code":c,"name":name,"method":"GSI","reason":"新旧施設点の差または新庁舎再建要確認","apparentDistanceMeters":round(d,2)});continue
    ev={"method":"GSI-public-facility-exact-code-address-and-current-vector-corroboration","currentOfficeEvidence":it["officialURL"],"officialAddress":it["address"],"facility":a["properties"]["pfName"],"sourceAddress":a["properties"]["Address"],"sourceCode":a["properties"]["admCode"],"sourceFeatureStart":a["properties"].get("lfSpanFr"),"sourceLastModified":a["lastModified"],"sourceSpec":sources["pniSpec"],"sourceTerms":sources["sourceTerms"],"sourceDescription":sources["sourceDescription"],"sourceCRS":"GeoJSON longitude/latitude (RFC 7946)","corroborationURL":v["url"],"corroborationSHA256":v["sha256"],"corroborationBaseline":sources["vectorBaseline"],"corroborationLastModified":v["lastModified"],"apparentDistanceMeters":round(d,2),"maximumPrototypeDistanceMeters":25,"qualification":"提供実験の公開施設点。現行公式住所との一致と新しい地図注記による近接照合。測量成果としての正確さを保証せず、史跡位置・獲得判定に使用しない。"}
    gsi_added.append(promote(c,base(c,a["properties"]["pfName"],p,it["officialURL"],a["url"],"experimental_pfpt; retrieved 2026-12-07",a["sha256"],"国土地理院コンテンツ利用規約 PDL1.0（提供実験、基本測量成果ではない）","国土地理院「地名情報（公共施設）」ベクトルタイル提供実験を加工。出典：https://maps.gsi.go.jp/development/vt_expt.html"),ev,"GSI公共施設点・公式現行庁舎住所・自治体コード・行政界・2026年地図注記一致","GSI"))
assert "07209" in added and "41202" not in added
# Confirm outside-area office exceptions without inventing an in-area point.
exceptions=[
 ("46303","三島村","鹿児島市名山町12-18","https://www.pref.kagoshima.jp/suisuinavi/23012.html"),
 ("46304","十島村","鹿児島市泉町14-15","https://www.tokara.jp/profile/chousha/"),
 ("47381","竹富町","石垣市美崎町11-1","https://www.town.taketomi.lg.jp/administration/yakuba/")]
for c,n,address,url in exceptions:
    assert rows[c]["name"]==n and rows[c]["status"]=="missing"
    rows[c]["reason"]="本庁舎が自治体区域外。区域内代表点は代用せず統括裁定待ち。"
    rows[c]["exceptionEvidence"]={"type":"main-office-outside-municipality","currentOfficeEvidence":url,"address":address,"checkedAt":"2026-12-07","representativePoint":None,"decision":"missing-in-boundary; policy exception required"}
# Exact current official prefectural address match plus close recent vector facility label.
bulk=read("review4-prefecture-bulk-results.json");assert bulk["baseVersion"]=="20261207-review3"
tasks=[(p,x) for p in bulk["results"] for x in p["matches"]];assert len(tasks)==106
def tile(p,z):
    n=2**z;return int((p[0]+180)/360*n),int((1-math.asinh(math.tan(math.radians(p[1])))/math.pi)/2*n)
def fromtile(x,y,z,px,py,ext):
    n=2**z;return [(x+px/ext)/n*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+py/ext)/n))))]
def get(u):
    req=urllib.request.Request(u,headers={"User-Agent":"NihonKenfuroku official office point comparison/1.0"})
    with urllib.request.urlopen(req,timeout=25) as f:return f.read(),f.headers.get("Last-Modified"),f.geturl()
def inspect(task):
    pref,e=task;c=e["code"];r=rows[c];p05=[a for a in r["officeChecks"] if a["insideBoundary"] and a["nameClassMatch"] and a["address"]==e["p05Address"] and a["facility"]==e["facility"]]
    assert len(p05)==1 and r["status"]=="hold" and c not in added and "2025-01-01"<=pref["acceptedDate"][0]<="2026-12-07" and addr(e["address"],r["name"])==addr(p05[0]["address"],r["name"])
    point=p05[0]["point"];z=14;x,y=tile(point,z);u=f"https://cyberjapandata.gsi.go.jp/xyz/experimental_bvmap/{z}/{x}/{y}.pbf"
    res={"code":c,"name":r["name"],"method":"prefecture-P05-2026-vector","prefectureEvidence":e,"prefectureURL":pref["url"],"prefectureSHA256":pref["sha256"],"prefectureTitle":pref["title"],"dateEvidence":pref["acceptedDate"],"tileURL":u}
    try:
        raw,lm,final=get(u);res.update({"tileURL":final,"tileSHA256":hashlib.sha256(raw).hexdigest(),"tileLastModified":lm})
        obj=mapbox_vector_tile.decode(raw,default_options={"y_coord_down":True})
        d=obj.get("label",{});hits=[]
        for f in d.get("features",[]):
            prop=f.get("properties",{});g=f.get("geometry",{})
            if g.get("type")!="Point" or prop.get("knj")!=e["facility"] or int(prop.get("annoCtg",0))!=881:continue
            q=fromtile(x,y,z,*g["coordinates"],d.get("extent",4096))
            if not inside(c,q):continue
            hits.append({"point":q,"distanceMeters":round(dist(point,q),2),"name":prop["knj"]})
        res["hits"]=hits
        if not hits:res["reason"]="P05点のタイルに同名役場注記なし";return res
        best=min(hits,key=lambda a:a["distanceMeters"]);res["distanceMeters"]=best["distanceMeters"]
        if best["distanceMeters"]>25:res["reason"]="現行注記との見かけ距離25m超";return res
        res["decision"]="verified-prototype";res["point"]=point;return res
    except Exception as ex:res["reason"]="新地図取得/解析未完: "+str(ex);return res
# Small concurrency; one tile per municipality, no aggressive full-map crawling.
with ThreadPoolExecutor(max_workers=4) as ex:bulk_checks=list(ex.map(inspect,tasks))
bulk_added=[]
for v in bulk_checks:
    c=v["code"];e=v["prefectureEvidence"];r=rows[c]
    if v.get("decision")!="verified-prototype":
        held.append({k:v[k] for k in ("code","name","method","reason")});continue
    ev={"method":"P05-recent-prefecture-exact-address-and-2026-vector","currentOfficeEvidence":v["prefectureURL"],"officialAddress":e["address"],"p05Address":e["p05Address"],"prefectureSHA256":v["prefectureSHA256"],"prefectureTitle":v["prefectureTitle"],"prefectureDateEvidence":v["dateEvidence"],"tableRow":e["tableRow"],"corroborationURL":v["tileURL"],"corroborationSHA256":v["tileSHA256"],"corroborationLastModified":v["tileLastModified"],"corroborationBaseline":sources["vectorBaseline"],"apparentDistanceMeters":v["distanceMeters"],"maximumPrototypeDistanceMeters":25,"qualification":"P05点のみ採用。現行公式住所と2026年公開地図施設注記の照合。新旧庁舎の法的同一性・現地測量を保証しない。"}
    bulk_added.append(promote(c,base(c,e["facility"],v["point"],v["prefectureURL"],N["sourceURL"],N["sourceVersion"],N["sourceSHA256"],N["license"],N["attribution"]),ev,"P05本庁点・近年の公式都道府県役場一覧の名称住所・2026年地図注記近接・行政界一致","P05"))
assert all(old[c]==next(x for x in P["entries"] if x["code"]==c) for c in old)
P["entries"].sort(key=lambda x:x["code"]);assert len(P["entries"])==len({x["code"] for x in P["entries"]})
N["version"]="20261207-review4";N["counts"]=dict(Counter(x["status"] for x in N["rows"]))
N["review4Summary"]={"gsiAdded":gsi_added,"bulkAdded":bulk_added,"held":held,"outsideOfficeCodes":[x[0] for x in exceptions],"bulkAddressMatches":len(tasks)}
P["attribution"]="各代表点の個別出典・ライセンス欄を参照（国土交通省P05／自治体公開データ／国土地理院公共施設提供実験）"
yes={x["code"] for x in P["entries"]};needed=set(F["targetCodes"])
F["verifiedPrototypeTargetCodes"]=sorted(needed&yes);F["remainingTargetCodes"]=sorted(needed-yes)
F["missing"]=[{"code":r["code"],"name":r["name"],"reason":r["reason"]} for r in N["rows"] if r["status"]=="missing"]
F["officialAddressMismatch"]=[x for x in F["officialAddressMismatch"] if x["code"] not in yes]
F["review4"]=N["review4Summary"]
S=read("site-approval-review.json")
summary={"schema":"GEO-MUNICIPAL-REVIEW4-RESULT-v1","counts":N["counts"],"gsiAdded":gsi_added,"bulkAdded":bulk_added,"bulkChecks":bulk_checks,"held":held,"outsideOfficeCodes":[x[0] for x in exceptions],"targetVerified":len(yes&needed),"remainingTargetCodes":F["remainingTargetCodes"],"targetSiteCoverage":sum(x["disposition"]=="candidate" and any(c in yes for c in x["codes"]) for x in S["entries"]),"previous36Preserved":True}
write("national-office-master.json",N);write("prototype-office-points.json",P);write("office-followup.json",F);write("review4-validation-results.json",summary)
print("GEO_REVIEW4_RESULT",json.dumps({k:v for k,v in summary.items() if k not in ("bulkChecks","held","bulkAdded","gsiAdded")}|{"gsiAddedCount":len(gsi_added),"gsiCodes":[x["code"] for x in gsi_added],"bulkAddedCount":len(bulk_added),"heldCount":len(held)},ensure_ascii=False))
