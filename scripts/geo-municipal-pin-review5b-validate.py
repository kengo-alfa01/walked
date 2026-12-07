"""Review5b: verify authoritative city office GIS and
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
assert N["version"]=="20261207-review5" and N["counts"]=={"hold":1575,"missing":7,"verified-prototype":310}
old={x["code"]:x for x in P["entries"]};assert len(old)==310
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
from pyproj import CRS,Transformer
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse
def get(u):
    req=urllib.request.Request(u,headers={"User-Agent":"NihonKenfuroku official office verification/1.0"})
    with urllib.request.urlopen(req,timeout=25) as f:return f.read(),f.geturl(),f.headers.get("Last-Modified")
def tile(p,z):
    n=2**z;return int((p[0]+180)/360*n),int((1-math.asinh(math.tan(math.radians(p[1])))/math.pi)/2*n)
def fromtile(x,y,z,px,py,ext):
    n=2**z;return [(x+px/ext)/n*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+py/ext)/n))))]
S=read("review5-special-official-gis-research.json")
k,a=S["sources"]
results=[]
# The Asahikawa portal explicitly declares JGD2011 Japan plane rect. XII
# for the linked GIS data. A missing .prj does not justify guessing.
r={"code":"01204","name":"旭川市","sourcePage":a["sourcePage"],"sourceURL":a["url"],"licensePage":a["licensePage"]}
try:
    raw,final,lm=get(a["url"]);digest=hashlib.sha256(raw).hexdigest();assert digest==a["sha256"]
    z=zipfile.ZipFile(io.BytesIO(raw));r["sha256"]=digest
    notes=[]
    for n in z.namelist():
        if n.lower().endswith(".txt"):
            b=z.read(n)
            for enc in ("utf-8-sig","cp932"):
                try:notes.append({"name":n,"text":b.decode(enc)[:4000]});break
                except UnicodeDecodeError:continue
    r["archiveNotes"]=notes
    # Confirm the official source page's explicit datum, projection and dataset.
    html,page,_=get(a["sourcePage"]);r["sourcePageSHA256"]=hashlib.sha256(html).hexdigest()
    from bs4 import BeautifulSoup
    t=" ".join(BeautifulSoup(html,"html.parser").stripped_strings)
    assert "日本測地系2011" in t and "平面直角座標系第12系" in t and "2026年3月2日" in t
    tr=Transformer.from_crs(6680,4326,always_xy=True)
    crs=CRS.from_epsg(6680)
    matched=[]
    for n in z.namelist():
        if not n.lower().endswith(".shp"):continue
        stem=n[:-4];dbf=stem+".dbf";shx=stem+".shx"
        rr=shapefile.Reader(shp=io.BytesIO(z.read(n)),dbf=io.BytesIO(z.read(dbf)),shx=io.BytesIO(z.read(shx)),encoding="cp932")
        for sr in rr.iterShapeRecords():
            d=sr.record.as_dict()
            if str(d.get("名称","")).strip()!="総合庁舎" or str(d.get("住所","")).strip()!="旭川市7条通9丁目" or str(d.get("種別","")).strip()!="市役所・支所":continue
            assert sr.shape.shapeType==1 and len(sr.shape.points)==1
            xy=list(sr.shape.points[0]);q=list(tr.transform(*xy))
            matched.append({"facility":"総合庁舎","address":"旭川市7条通9丁目","rawXY":xy,"point":q,"sourceCRS":crs.to_string(),"insideBoundary":inside("01204",q)})
    r["matched"]=matched
    assert len(matched)==1
    # Cross-check independent city-published measurement at a distinct
    # memorial monument. It is not the adopted representative point.
    mon="https://www.city.asahikawa.hokkaido.jp/700/701/summary/d077720.html"
    landmark=[142+21/60+53.7233/3600,43+46/60+17.2891/3600]
    q=matched[0]["point"];d=dist(q,landmark);r["monumentDistanceMeters"]=round(d,2)
    assert matched[0]["insideBoundary"] and d<=100
    ev={"method":"city-current-public-facility-GIS-and-monument","currentOfficeEvidence":mon,"sourcePage":a["sourcePage"],"sourcePageSHA256":r["sourcePageSHA256"],"sourceLicensePage":a["licensePage"],"sourceDate":"2026-03-02","sourceAddress":"旭川市7条通9丁目","sourceFacility":"総合庁舎","sourceCRS":"EPSG:6680 (official data page explicitly specifies JGD2011 zone XII; no PRJ in ZIP)","rawXY":matched[0]["rawXY"],"monumentDate":"2023-09-01","apparentDistanceMeters":round(d,2),"qualification":"市GIS点を公式明記のJGD2011第12系からWGS84へ変換。経緯度標は照合用のみ。"}
    promote("01204",base("01204","旭川市役所総合庁舎",q,mon,final,"2026-03-02",digest,"CC BY 2.1 JP","旭川市「あさひかわデジタルマップ」公共施設データ（2026年3月2日）を座標変換・抽出。CC BY 2.1 JP"),ev,"市公式2026公共施設GIS・現行庁舎住所・明示測地系・行政界・経緯度標照合","city-GIS")
    r["decision"]="verified-prototype"
except Exception as e:r["reason"]="追加公式GIS検証未完: "+str(e)
results.append(r)
# Karatsu: direct city dataset post-rebuild, but independently verify a current
# building polygon covers both the city point and the recent GSI office label.
r={"code":"41202","name":"唐津市","datasetPage":k["datasetPage"],"officePage":k["officePage"],"catalog":k.get("catalog"),"qualification":"市公式GISは2024年公開、他公式地図注記との差は残る。建物形状の照合が成立しなければ採用しない。"}
try:
    dl=k["downloads"];assert len(dl)==1 and k["catalog"]["license_id"]=="cc-by"
    m=[x for x in dl[0]["matched"] if x["properties"].get("SAFIELD000")=="唐津市役所" and x["properties"].get("SAFIELD001")=="佐賀県唐津市西城内1番1号" and x["crs"]=="EPSG:2444"]
    assert len(m)==1
    p=m[0]["point"];assert inside("41202",p)
    r["cityPoint"]=p;r["sourceSHA256"]=dl[0]["sha256"];r["sourceDate"]=m[0]["properties"]["SAUPDATE"];r["sourceCRS"]=m[0]["crs"]
    prev=read("review4-gsi-office-candidates.json")
    c=next(x for x in prev["results"] if x["code"]=="41202")
    vec=[x for x in c["sourceRecords"] if x["dataset"]=="experimental_bvmap" and x["exactName"] and x["properties"].get("knj")=="唐津市役所"]
    assert vec
    latest=min(vec,key=lambda x:dist(p,x["point"]));q=latest["point"]
    r["recentOfficeLabel"]={"point":q,"url":latest["url"],"sha256":latest["sha256"],"lastModified":latest["lastModified"],"distanceMeters":round(dist(p,q),2)}
    # Query only relevant official tiles; no coordinate offset or guessed centre.
    checks=[]
    for z in (16,17):
        keys={tile(p,z),tile(q,z)}
        for x,y in sorted(keys):
            u=f"https://cyberjapandata.gsi.go.jp/xyz/experimental_bvmap/{z}/{x}/{y}.pbf"
            rec={"url":u}
            try:
                raw,final,lm=get(u);rec.update({"url":final,"sha256":hashlib.sha256(raw).hexdigest(),"lastModified":lm})
                obj=mapbox_vector_tile.decode(raw,default_options={"y_coord_down":True})
                rec["layers"]=list(obj)
                polygons=[]
                for layer,d in obj.items():
                    if layer not in ("building","bld","bldg"):continue
                    for ft in d.get("features",[]):
                        g=ft.get("geometry",{})
                        if g.get("type") not in ("Polygon","MultiPolygon"):continue
                        def conv(v):
                            if isinstance(v,list) and len(v)==2 and all(isinstance(a,(int,float)) for a in v):return fromtile(x,y,z,*v,d.get("extent",4096))
                            return [conv(a) for a in v]
                        polygon=make_valid(shape({"type":g["type"],"coordinates":conv(g["coordinates"])}))
                        cp=polygon.covers(Point(*p));cq=polygon.covers(Point(*q))
                        if cp or cq:polygons.append({"layer":layer,"cityPointInside":cp,"recentOfficeLabelInside":cq,"properties":ft.get("properties",{})})
                rec["relevantBuildingPolygons"]=polygons
            except Exception as ex:rec["error"]=str(ex)
            checks.append(rec)
    r["buildingChecks"]=checks
    # No promotion on two inconsistent sources merely because one is published
    # more recently; require common building and explicit post-2022 city row.
    yes=any(any(x["cityPointInside"] and x["recentOfficeLabelInside"] for x in c.get("relevantBuildingPolygons",[])) and datetime.date(2026,7,1)<=parsedate_to_datetime(c["lastModified"]).date()<=datetime.date(2026,12,7) for c in checks if c.get("lastModified"))
    if yes:
        ev={"method":"city-post-rebuild-GIS-current-building-corroboration","currentOfficeEvidence":k["officePage"],"sourcePage":k["datasetPage"],"catalogURL":k["catalog"]["url"],"catalogSHA256":k["catalog"]["sha256"],"sourceAddress":"唐津市西城内1番1号","sourceFacility":"唐津市役所","sourceCRS":"EPSG:2444","sourceDate":r["sourceDate"],"cityPoint":p,"recentOfficeLabel":r["recentOfficeLabel"],"buildingChecks":checks,"qualification":"公式市GISの点のみ採用。同名現行GSI注記と共通建物の照合。注記との距離差は保持し、精度測量とは区別。ライセンスCC BY、版表記なし、カタログ原表記を保持。"}
        promote("41202",base("41202","唐津市役所",p,k["officePage"],dl[0]["url"],"2024-03-25",dl[0]["sha256"],"CC BY (catalog version unspecified)","唐津市オープンデータカタログサイト「行政施設（本庁、市民センター等）」から本庁舎座標を抽出・変換（CC BY）"),ev,"唐津市公式2024行政施設GIS・現行本庁舎住所・行政界・2026共通建物照合","city-GIS")
        r["decision"]="verified-prototype"
    else:r["reason"]="市公式GIS点と現行地図同名注記の共通建物を確認できず、保留維持"
except Exception as e:r["reason"]="公式GIS/建物照合未完: "+str(e)
results.append(r)
assert all(old[c]==next(x for x in P["entries"] if x["code"]==c) for c in old)
P["entries"].sort(key=lambda x:x["code"]);assert len(P["entries"])==len({x["code"] for x in P["entries"]})
N["version"]="20261207-review5b";N["counts"]=dict(Counter(x["status"] for x in N["rows"]))
N["review5bSummary"]={"addedCodes":added,"results":results,"previous310Preserved":True}
yes={x["code"] for x in P["entries"]};needed=set(F["targetCodes"])
F["verifiedPrototypeTargetCodes"]=sorted(needed&yes);F["remainingTargetCodes"]=sorted(needed-yes)
F["missing"]=[{"code":r["code"],"name":r["name"],"reason":r["reason"]} for r in N["rows"] if r["status"]=="missing"]
F["officialAddressMismatch"]=[x for x in F["officialAddressMismatch"] if x["code"] not in yes]
F["review5b"]={"addedCodes":added,"results":results}
site=read("site-approval-review.json")
summary={"schema":"GEO-MUNICIPAL-REVIEW5B-RESULT-v1","counts":N["counts"],"addedCodes":added,"results":results,"targetVerified":len(yes&needed),"targetSiteCoverage":sum(x["disposition"]=="candidate" and any(c in yes for c in x["codes"]) for x in site["entries"]),"remainingTargetCodes":F["remainingTargetCodes"],"previous310Preserved":True}
write("national-office-master.json",N);write("prototype-office-points.json",P);write("office-followup.json",F);write("review5b-validation-results.json",summary)
print("GEO_REVIEW5B_RESULT",json.dumps({"counts":N["counts"],"addedCodes":added,"targetVerified":summary["targetVerified"],"coverage":summary["targetSiteCoverage"],"results":results},ensure_ascii=False)[:16000])
