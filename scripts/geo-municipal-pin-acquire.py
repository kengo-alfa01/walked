"""GEO-MUNICIPAL-PIN-20261206-v1, isolated research. No site coordinates exported."""
from pathlib import Path
import json, re, urllib.request, urllib.parse, zipfile, io, hashlib, subprocess, datetime, collections
import shapefile
from pyproj import Transformer
from shapely.geometry import shape, Point
from shapely.ops import unary_union
ROOT=Path("geo-municipal-review"); ROOT.mkdir(exist_ok=True)
BASE="16846973d8c40b4ac219fec1837a2c68472c967d"
SOURCE="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P05-2022.html"
TERMS="https://nlftp.mlit.go.jp/ksj/other/agreement_01.html"
ATTR="国土交通省「国土数値情報（市町村役場等及び公的集会施設データ）2022年版」（CC BY 4.0）を日本見風録が加工。"
def dump(name, data):
    p=ROOT/name; p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(name,hashlib.sha256(p.read_bytes()).hexdigest())
def read(p):return json.loads(Path(p).read_text(encoding="utf-8"))
def sha(b):return hashlib.sha256(b).hexdigest()
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"Nihon Kenfuroku municipal research/1.0","Referer":SOURCE})
    with urllib.request.urlopen(req,timeout=45) as r:return r.read(),r.geturl()
reg=read("data/title-registry.json"); areas={a["code"]:a for a in reg["areas"]}
assert len(areas)==len(reg["areas"]) and all(re.fullmatch(r"\d{5}",c) for c in areas)
pref={p["code"]:p["name"] for p in reg["prefectures"]}
doc=read("sengoku/v2/approved-c-20261206-normal-soma-95.json")
files=subprocess.check_output(["git","ls-files"],text=True).splitlines()
existing=[f for f in files if re.search(r"(municipal|yakuba|city.?hall|office|p05|representative)",f,re.I) and not f.startswith(("town-data/","sengoku/"))]
# Distinct approved non-position site inventory; do not read/emit disputed coordinate values.
inventory=[]
for s in doc["sites"]:
    if s.get("publicPin") is not False: continue
    a=s.get("approval",{}); review=s.get("collectionReview") or {}
    codes=s.get("municipalityCodes") or ([s["municipalityCode"]] if s.get("municipalityCode") else [])
    reasons=[]
    if not codes or any(c not in areas for c in codes):reasons.append("自治体コード未確定・無効")
    if not (a.get("user")=="公開OK" and a.get("sourceMatch")=="一致" and s.get("locationReviewed") and s.get("rightsReviewed")):reasons.append("承認・権利照合要確認")
    if s.get("point") is not None or s.get("pinApproval") or s.get("pinReview"):reasons.append("位置承認・非表示の整合確認")
    if review.get("decision")!="ピンなし獲得可":reasons.append("ピンなし収集の独立判定確認")
    restriction=str(review.get("restriction",""))
    if re.search(r"自治体.{0,10}(非公開|表示不可)|自治体単位.{0,10}(不適切|非公開)",restriction):reasons.append("自治体表示不適切")
    inventory.append({"siteId":s["siteId"],"name":s["name"],"approvalRow":a.get("sheetRow"),"version":a.get("version"),"codes":codes,"relatedOnly":s.get("relatedOnly",False),"personIds":s.get("personIds",[]),"approvalStatus":a.get("user"),"positionStatus":"publicPin=false","reviewDecision":review.get("decision"),"classification":"候補・正本照合待ち" if not reasons else "保留","holdReasons":reasons})
inventory.sort(key=lambda s:s["siteId"]); codes=sorted({c for s in inventory if not s["holdReasons"] for c in s["codes"]})
dump("site-inventory.json",{"schema":"GEO-MUNICIPAL-INVENTORY-v1","baseCommit":BASE,"catalogVersion":doc["version"],"publicSites":len(doc["sites"]),"ordinaryPins":sum(s.get("publicPin") is True for s in doc["sites"]),"noPinSites":len(inventory),"candidateSiteCount":sum(not s["holdReasons"] for s in inventory),"candidateCodes":codes,"sites":inventory,"existingRepositoryFiles":existing})
print("GEO_INVENTORY",json.dumps({"areas":len(areas),"publicSites":len(doc["sites"]),"ordinaryPins":sum(s.get("publicPin") is True for s in doc["sites"]),"noPinSites":len(inventory),"candidateCodes":len(codes),"holdSites":[s["siteId"] for s in inventory if s["holdReasons"]]},ensure_ascii=False))
# Official HTML names the nationwide file, actual download route is resolved from HTML where available.
attempts=[]; z=None; src_url=None; html=""
try:
    data,_=get(SOURCE);html=data.decode("utf-8-sig",errors="replace")
    for m in re.finditer(r"P05-22_GML\.zip",html):
        fragment=html[max(0,m.start()-400):m.end()+300]
        print("P05_LINK_CONTEXT",fragment.replace("\n"," ")[:700])
    urls=[]
    for m in re.finditer(r'(?:"|\x27)([^"\x27<>\s]*P05-22_GML\.zip)(?:"|\x27)',html):
        x=urllib.parse.urljoin(SOURCE,m.group(1))
        if urllib.parse.urlparse(x).hostname=="nlftp.mlit.go.jp" and x not in urls:urls.append(x)
except Exception as e:attempts.append({"url":SOURCE,"error":str(e)});urls=[]
urls+=["https://nlftp.mlit.go.jp/ksj/gml/data/P05/P05-22/P05-22_GML.zip","https://nlftp.mlit.go.jp/ksj/gml/data/P05/P05-22_GML.zip"]
for url in dict.fromkeys(urls):
    try:
        raw,final=get(url)
        if not zipfile.is_zipfile(io.BytesIO(raw)):raise ValueError("not ZIP")
        z=zipfile.ZipFile(io.BytesIO(raw));src_url=final;zipsha=sha(raw);break
    except Exception as e:attempts.append({"url":url,"error":str(e)})
# Boundaries from same fixed municipal registry source: use TopoJSON conversion in separate node step if available.
# Currentness remains pending even for structurally valid P05 rows (2022 data).
features=collections.defaultdict(list); unmatched=[]; file_rows=[]; parse_error=None
if z:
    print("P05_SOURCE",src_url,zipsha,len(z.namelist()))
    # Nationwide archive wraps 47 prefectural ZIPs; expand in memory without writing raw files.
    nested=[n for n in z.namelist() if n.lower().endswith(".zip")]
    if nested:
        merged=io.BytesIO()
        with zipfile.ZipFile(merged,"w",compression=zipfile.ZIP_STORED) as zz:
            for n in nested:
                with zipfile.ZipFile(io.BytesIO(z.read(n))) as sub:
                    for m in sub.namelist():
                        if not m.endswith("/"):zz.writestr(Path(n).stem+"/"+m,sub.read(m))
        z=zipfile.ZipFile(merged)
        print("P05_EXPANDED",len(nested),len(z.namelist()))
    print("P05_FILE_SAMPLE",z.namelist()[:12])
    try:
        for name in z.namelist():
            if not name.lower().endswith(".shp"):continue
            stem=name[:-4]; names={n.lower():n for n in z.namelist()}
            dbf=names.get((stem+".dbf").lower());shx=names.get((stem+".shx").lower());prj=names.get((stem+".prj").lower())
            if not dbf:continue
            proj=z.read(prj).decode("ascii",errors="replace") if prj else ""
            if proj and not re.search(r"JGD.?2011|Japanese Geodetic Datum 2011|6668",proj,re.I):raise ValueError("unexpected CRS: "+proj[:200])
            try:
                rd=shapefile.Reader(shp=io.BytesIO(z.read(name)),dbf=io.BytesIO(z.read(dbf)),shx=io.BytesIO(z.read(shx)) if shx else None,encoding="cp932")
                first=rd.record(0);fields=[f[0] for f in rd.fields[1:]]
            except UnicodeDecodeError:
                rd=shapefile.Reader(shp=io.BytesIO(z.read(name)),dbf=io.BytesIO(z.read(dbf)),shx=io.BytesIO(z.read(shx)) if shx else None,encoding="utf-8")
                fields=[f[0] for f in rd.fields[1:]]
            if not {"P05_001","P05_002","P05_003","P05_004"}.issubset(fields):continue
            file_rows.append({"path":name,"count":len(rd),"prj":proj,"fields":fields})
            trans=Transformer.from_crs(6668,4326,always_xy=True)
            for sr in rd.iterShapeRecords():
                d=sr.record.as_dict()
                if str(d["P05_002"]).strip() not in ("1","01","1.0"):continue
                code=str(d["P05_001"]).strip().zfill(5)
                if len(sr.shape.points)!=1:continue
                lon,lat=trans.transform(*sr.shape.points[0])
                name0=str(d["P05_003"]).strip();address=str(d["P05_004"]).strip()
                if not(20<=lat<=46 and 122<=lon<=154):continue
                rec={"facility":name0,"address":address,"facilityClass":"1","point":[round(lon,7),round(lat,7)],"sourceFile":name}
                if code in areas:features[code].append(rec)
                else:unmatched.append({"code":code,"facility":name0})
    except Exception as e:parse_error=str(e);features.clear()
# Never choose between ambiguous main offices; require exact code and facility-name evidence.
rows=[]
for code,a in sorted(areas.items()):
    pool=features.get(code,[])
    unique={(v["facility"],v["address"],tuple(v["point"])):v for v in pool}
    cand=list(unique.values()); reasons=[]
    if not cand:status="missing"; reasons=["一括元取得不能" if not z or parse_error else "P05本庁・現行コード一致なし"]
    elif len(cand)>1:status="hold"; reasons=["本庁複数・庁舎選定要確認"]
    else:status="candidate";reasons=["2022年基準・現行庁舎/境界照合待ち"]
    rows.append({"code":code,"name":a["name"],"prefectureCode":a["prefecture"],"prefecture":pref[a["prefecture"]],"status":status,"candidates":cand,"representativePoint":None,"reasons":reasons})
counts=dict(collections.Counter(r["status"] for r in rows))
dump("national-office-candidates.json",{"schema":"GEO-MUNICIPAL-OFFICE-CANDIDATE-v1","version":"20261207-p05-2022-initial","prototypeOnly":True,"registryVersion":reg["version"],"expectedCount":len(areas),"sourcePage":SOURCE,"terms":TERMS,"license":"CC BY 4.0 (2022版のみ)","attribution":ATTR,"sourceURL":src_url,"zipSHA256":zipsha if z else None,"sourceCRS":"JGD2011 EPSG:6668","outputCRS":"WGS84 EPSG:4326","acquiredDate":datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date().isoformat(),"attempts":attempts,"parseError":parse_error,"sourceFiles":file_rows,"unmatchedCodeFacilities":unmatched,"counts":counts,"rows":rows})
print("GEO_OFFICE_COUNTS",json.dumps({"total":len(rows),"counts":counts,"sourceURL":src_url,"parseError":parse_error,"attempts":attempts,"unmatched":len(unmatched)},ensure_ascii=False))
