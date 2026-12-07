"""Apply individually reviewed supplemental office evidence after P05 baseline.
No acquisition, site-location, or production data may change.
"""
from pathlib import Path
from collections import Counter,defaultdict
import json, hashlib, re, math, urllib.request, io
from shapely.geometry import shape, Point
from shapely.ops import unary_union
from shapely.validation import make_valid
from openpyxl import load_workbook
from pyproj import Transformer
R=Path("geo-municipal-review")
def read(name):return json.loads((R/name).read_text(encoding="utf8"))
def write(name,obj):
    p=R/name;p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
    print(name,hashlib.sha256(p.read_bytes()).hexdigest())
N=read("national-office-master.json");P=read("prototype-office-points.json");F=read("office-followup.json")
assert N["version"]=="20261207-review2" and N["counts"]=={"hold":1842,"missing":19,"verified-prototype":31}
old={x["code"]:x for x in P["entries"]}; assert len(old)==31
rows={x["code"]:x for x in N["rows"]}
src=read("supplement-review3-source-results.json")["sources"]
t,h,k=src[:3]
assert t["sha256"]=="d46b33b6a460056582c92b88c4ca9f4a88a25b1e0494ffcc2aba724b3bc8b81c"
assert h["sha256"]=="babdda7009ef98d5c9b06bb7d0a38f5a5bcfd9adadb160af161a037f1e3450ae"
reg=json.loads(Path("data/title-registry.json").read_text())
areas={x["code"]:x for x in reg["areas"]}
geo=json.loads(Path("/tmp/municipal-boundaries.geojson").read_text())
shapes=defaultdict(list)
for f in geo["features"]:
    c=str(f.get("id") or f.get("properties",{}).get("code") or f.get("properties",{}).get("id") or "").zfill(5)
    if c in areas:shapes[c].append(make_valid(shape(f["geometry"])))
assert set(shapes)==set(areas)
poly={c:unary_union(v) for c,v in shapes.items()}
def inside(c,p):
    return len(p)==2 and all(isinstance(x,(int,float)) and math.isfinite(x) for x in p) and poly[c].covers(Point(*p))
def dist(p,q):
    a,b=map(math.radians,[p[1],q[1]])
    dlat=b-a;dlon=math.radians(q[0]-p[0])
    return 2*6371008.8*math.asin(math.sqrt(math.sin(dlat/2)**2+math.cos(a)*math.cos(b)*math.sin(dlon/2)**2))
added=[];held=[]
def promote(c,entry,ev,reason):
    assert c not in old and c in rows and rows[c]["status"] in ("hold","missing")
    assert entry["code"]==c and entry["state"]=="verified-prototype" and entry["crs"]=="EPSG:4326"
    assert inside(c,entry["point"])
    assert entry["license"] and entry["attribution"] and entry["sourceURL"] and re.fullmatch("[0-9a-f]{64}",entry["sourceSHA256"])
    row=rows[c];row.update({"status":"verified-prototype","reason":reason,"representativePoint":entry["point"],"supplementReview":ev,"selectedSource":{a:entry[a] for a in ("sourceURL","sourceVersion","sourceSHA256","license","attribution","crs")}})
    P["entries"].append(entry);added.append(c)
def base(c,facility,point,evidence,sourceURL,version,sha,license,attribution):
    r=rows[c]
    return {"code":c,"name":r["name"],"prefecture":r["prefecture"],"facility":facility,"facilityClass":"1","point":point,"crs":"EPSG:4326","officialEvidence":evidence,"sourceURL":sourceURL,"sourceVersion":version,"sourceSHA256":sha,"checkedAt":"2026-12-07","license":license,"attribution":attribution,"state":"verified-prototype"}
# Takamatsu: explicit GeoJSON [longitude,latitude]; exact official main-office row.
assert t["type"]=="FeatureCollection" and t["crs"] is None and len(t["rows"])==1
g=t["rows"][0];assert g["properties"]["name"]=="高松市役所本庁舎" and g["properties"]["address"]=="高松市番町一丁目8番15号"
url="https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/profile/info/access.html"
ev={"method":"official-geojson-current-office","facility":g["properties"]["name"],"address":g["properties"]["address"],"sourcePage":"https://github.com/takamatsu-city/opendata","licenseEvidence":"https://opendata.smartcity-takamatsu.jp/odp/tos/","sourceCRS":"GeoJSON longitude/latitude, RFC 7946","sourceCRSEvidence":"https://www.rfc-editor.org/rfc/rfc7946#section-4","currentOfficeEvidence":url,"insideBoundary":True}
promote("37201",base("37201",g["properties"]["name"],g["point"],url,t["url"],"retrieved-2026-12-07",t["sha256"],"CC BY 4.0","高松市「市役所・市民サービスセンター」から本庁舎座標を抽出（CC BY 4.0）"),ev,"公式GeoJSON本庁舎・現行住所・行政界一致")
# Kurume: corroborate the existing P05 point; do not adopt an undocumented CSV CRS.
pkg=next(x for x in k["packages"] if x["id"]=="7c841048-6e79-4a0b-bfb6-0e10d29c3b43")
res=next(x for x in pkg["resources"] if x["id"]=="84f8f4b3-3ca0-406d-9f6c-b5423a8e2fd8")
assert pkg["license_id"]=="cc-by" and res["sha256"]=="d44f423f4cfdef347dfcac6caf62e201eac8aefd4a724c0f08d934dceeb69b6a"
assert len(res["rows"])==1
rr=res["rows"][0];assert rr["名称"]=="久留米市役所本庁舎" and rr["住所表記"]=="福岡県久留米市城南町15-3"
c="40203";p05=[x for x in rows[c]["officeChecks"] if x["insideBoundary"] and x["nameClassMatch"]]
assert len(p05)==1 and p05[0]["address"]=="久留米市城南町15"
p=p05[0]["point"];q=[float(rr["経度"]),float(rr["緯度"])]
d=dist(p,q)
assert inside(c,p) and inside(c,q) and d<=25
url="https://www.city.kurume.fukuoka.jp/1100keikaku/2020shisetsu/3010tatemono/4010honchou/index.html"
ev={"method":"P05-official-CSV-colocation","facility":rr["名称"],"address":rr["住所表記"],"currentOfficeEvidence":url,"corroborationPage":"https://data.bodik.jp/dataset/402036_0009900_00003","corroborationURL":res["url"],"corroborationSHA256":res["sha256"],"corroborationDate":"2022-04-21","corroborationLicense":"CC BY (version unspecified)","corroborationCRS":"CSV explicit latitude/longitude; exact datum not documented, not adopted as coordinate source","apparentDistanceMeters":round(d,2),"maximumPrototypeDistanceMeters":25,"insideBoundary":True,"note":"同一本庁舎の近接照合。枝番の法的同一性や現地測量を証明するものではない。既存P05点のみ採用。"}
promote(c,base(c,p05[0]["facility"],p,url,N["sourceURL"],N["sourceVersion"],N["sourceSHA256"],N["license"],N["attribution"]),ev,"公式現行本庁舎住所と自治体CSV一致・P05点との近接確認（CSVは座標転用しない）")
# Hamamatsu: inspect complete coordinate common-rule block, not only the heading.
spec=read("supplement-review3-format-and-catalogue.json")["specification"]
fmt={"url":spec.get("url"),"sha256":spec.get("sha256")}
try:
    raw=urllib.request.urlopen(urllib.request.Request(spec["url"],headers={"User-Agent":"NihonKenfuroku source audit/1.0"}),timeout=45).read()
    assert hashlib.sha256(raw).hexdigest()==spec["sha256"]
    sheet=load_workbook(io.BytesIO(raw),read_only=False,data_only=True)["データ項目特記事項"]
    heading=next(cell for row in sheet.iter_rows() for cell in row if str(cell.value or "").strip()=="緯度・経度")
    block=[]
    for row in sheet.iter_rows(min_row=max(1,heading.row-1),max_row=min(sheet.max_row,heading.row+8)):
        block.append({"row":row[0].row,"values":[str(x.value) for x in row if x.value is not None]})
    fmt["ruleBlock"]=block
    s=" ".join(v for r in block for v in r["values"])
    if re.search(r"WGS\s*[- ]?84",s,re.I): datum="EPSG:4326"
    elif re.search(r"JGD\s*2011|日本測地系2011",s,re.I):datum="EPSG:6668"
    elif "世界測地系" in s:datum="world-geodetic-system-unspecified-realization"
    else:datum=None
    # Public-facility list is explicitly categorized as standard ODS by its
    # official catalogue. The linked GIF geographic coordinate rule uses JGD2011
    # for general administrative data (unchanged principle from 2019/2022).
    # This is documented format-level evidence, not a claim that the individual
    # CSV has an explicit measured datum. Preserve this distinction.
    if datum is None and "GIF" in s and "地理座標" in s:
        gif="https://www.digital.go.jp/assets/contents/node/basic_page/field_ref_resources/fe5f0631-c978-42db-8416-6759cfa7e53a/54b95da8/20241001_policies_development_management_outline_02.pdf"
        graw=urllib.request.urlopen(urllib.request.Request(gif,headers={"User-Agent":"NihonKenfuroku source audit/1.0"}),timeout=45).read()
        assert graw.startswith(b"%PDF")
        fmt["gifEvidence"]={"url":gif,"sha256":hashlib.sha256(graw).hexdigest(),"page":2,"rule":"一般行政事務の座標参照系はJGD2011を原則とする","revision":"2024-09-30; 2022 principle retained","priorRuleURL":"https://cio.go.jp/sites/default/files/uploads/documents/1015-4_gyousei_data_model_geo.pdf","priorRulePage":1,"datasetStandardClassification":"https://opendata.pref.shizuoka.jp/dataset/10980.html","qualification":"公式カタログの自治体標準ODS分類およびGIF標準に基づく表示用変換。個別CSVの実測測地系・測定時期は未記載。公開承認は別。"}
        datum="EPSG:6668"
        fmt["datumBasis"]="standard-ODS-GIF-default-not-file-declared"
    fmt["datum"]=datum
except Exception as e:datum=None;fmt["error"]=str(e)
# Only explicit WGS84 or JGD2011 in the standard permits direct prototype use.
wards=[("22138","中央区役所","AA00000183","静岡県浜松市中央区元城町103-2"),("22139","浜名区役所","AA00000160","静岡県浜松市浜名区貴布祢3000"),("22140","天竜区役所","AA00000126","静岡県浜松市天竜区二俣町二俣481")]
url="https://www.city.hamamatsu.shizuoka.jp/siminkj/sinsei/jyumin/madoguchi_search3.html"
for c,name,rid,address in wards:
    matches=[x for x in h["rows"] if x["ID"]==rid and x["名称"]==name and x["所在地_連結表記"]==address and x["所在地_全国地方公共団体コード"]=="221309"]
    assert len(matches)==1 and rows[c]["status"]=="missing" and name[:-2] in areas[c]["name"]
    rr=matches[0];p=[float(rr["経度"]),float(rr["緯度"])]
    ev={"method":"official-standard-ODS-ward-office","sourcePage":"https://opendata.pref.shizuoka.jp/dataset/10980.html","sourceURL":h["url"],"sourceSHA256":h["sha256"],"sourceDate":"2024-02-28","sourceRowId":rid,"facility":name,"address":address,"publisherCode":"221309","matchedWardCode":c,"currentOfficeEvidence":url,"licenseEvidence":"https://www.city.hamamatsu.shizuoka.jp/koho2/opendata/kiyaku.html","sourceCRS":datum,"formatEvidence":fmt,"sourcePoint":p,"insideBoundary":inside(c,p)}
    if datum in ("EPSG:4326","EPSG:6668"):
        if datum=="EPSG:6668":p=list(Transformer.from_crs(6668,4326,always_xy=True).transform(*p))
        if inside(c,p):
            promote(c,base(c,name,p,url,h["url"],"2024-02-28",h["sha256"],"CC BY 2.1 JP","浜松市「公共施設一覧」を区役所の抽出・行政区コード照合に利用（CC BY 2.1 日本 https://creativecommons.org/licenses/by/2.1/jp/）"),ev,"公式公共施設CSV・現行区役所住所・行政界・標準ODS/GIF座標規則照合（個別測地系未記載、隔離表示用）")
            continue
    ev["decision"]="hold";ev["reason"]="明示的な測地系または行政界の確認が不足。座標未採用。"
    rows[c]["supplementReview"]=ev;held.append(c)
assert all(old[c]==next(x for x in P["entries"] if x["code"]==c) for c in old)
P["entries"].sort(key=lambda e:e["code"])
assert len({x["code"] for x in P["entries"]})==len(P["entries"])
N["version"]="20261207-review3";N["counts"]=dict(Counter(x["status"] for x in N["rows"]))
N["supplementSummary"]={"addedCodes":added,"heldCodes":held,"formatEvidence":fmt}
P["attribution"]="各代表点の個別出典・ライセンス欄を参照（P05／自治体公開データ）"
yes={r["code"] for r in P["entries"]};needed=set(F["targetCodes"])
F["verifiedPrototypeTargetCodes"]=sorted(yes&needed);F["remainingTargetCodes"]=sorted(needed-yes)
F["missing"]=[{"code":r["code"],"name":r["name"],"reason":r["reason"]} for r in N["rows"] if r["status"]=="missing"]
F["officialAddressMismatch"]=[r for r in F["officialAddressMismatch"] if r["code"] not in yes]
F["supplementReview3"]={"addedCodes":added,"heldCodes":held,"formatEvidence":fmt}
write("national-office-master.json",N);write("prototype-office-points.json",P);write("office-followup.json",F)
S=read("site-approval-review.json")
print("GEO_SUPPLEMENT_REVIEW3",json.dumps({"added":added,"held":held,"counts":N["counts"],"targetVerified":len(yes&needed),"targetSiteCoverage":sum(x["disposition"]=="candidate" and any(c in yes for c in x["codes"]) for x in S["entries"]),"kurumeDistanceMeters":round(d,2),"formatEvidence":fmt},ensure_ascii=False))
