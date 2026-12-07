"""Validate all official office candidates against the pinned game boundary.
No site coordinate is exported; never use municipal coordinates for acquisition.
"""
from pathlib import Path
from collections import Counter,defaultdict
import json, hashlib, re, unicodedata, math, urllib.request
from shapely.geometry import shape,Point
from shapely.ops import unary_union
from shapely.validation import make_valid
R=Path("geo-municipal-review")
def read(p):return json.loads(Path(p).read_text(encoding="utf8"))
def write(p,d):
    p=R/p;p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n",encoding="utf8"); print(p,hashlib.sha256(p.read_bytes()).hexdigest())
registry=read("data/title-registry.json")
master=read(R/"national-office-candidates.json")
evidence={e["code"]:e for e in read(R/"official-office-address-evidence.json")["entries"]}
site=read(R/"site-approval-review.json")
geo=read("/tmp/municipal-boundaries.geojson")
areas={x["code"]:x for x in registry["areas"]}
shapes=defaultdict(list)
for f in geo["features"]:
    c=str(f.get("id") or f.get("properties",{}).get("code") or f.get("properties",{}).get("id") or "").zfill(5)
    if c in areas:shapes[c].append(make_valid(shape(f["geometry"])))
polygons={k:unary_union(v) for k,v in shapes.items()}
assert set(polygons)==set(areas),(len(polygons),len(areas),sorted(set(areas)-set(polygons))[:10])
def norm(s):return re.sub(r"[\s・　-]","",unicodedata.normalize("NFKC",s))
def expected_name(a,facility):
    name=norm(a["name"]); f=norm(facility)
    # A designated-city ward must be a ward office, not the city office.
    if name.endswith("区"):
        suffix=name.split("市")[-1]+"役所"
        return f==name+"役所" or f==suffix
    endings={"市":"役所","町":"役場","村":"役場"}
    return f==name+endings.get(name[-1],"") or (name[-1] in endings and f.endswith(name+endings[name[-1]]))
rows=[]; verified=[]; structures=Counter()
for r in master["rows"]:
    code=r["code"]; candidates=r["candidates"]; ev=evidence.get(code)
    checks=[]
    for c in candidates:
        p=Point(*c["point"])
        inside=polygons[code].covers(p)
        nameOK=expected_name(areas[code],c["facility"])
        checks.append({"facility":c["facility"],"address":c["address"],"point":c["point"],"sourceFile":c["sourceFile"],"facilityClass":c["facilityClass"],"insideBoundary":inside,"nameClassMatch":nameOK})
    acceptable=[c for c in checks if c["insideBoundary"] and c["nameClassMatch"]]
    structural="missing" if not candidates else "unique-structural" if len(acceptable)==1 else "hold-structural"
    structures[structural]+=1
    state="missing" if not candidates else "hold"; reason="P05本庁欠損" if not candidates else "現行庁舎公式住所照合待ち" if len(acceptable)==1 else "庁舎名称・区分・境界・候補重複確認待ち"
    point=None
    if ev and ev["decision"]=="hold-current-address-mismatch":reason="公式現行住所とP05不一致・代替座標未確認"
    elif ev and ev["decision"]=="hold-same-address-rebuild":reason="P05基準後に同住所で新庁舎へ移転・新庁舎座標未確認"
    elif ev and ev["decision"]=="official-address-match":
        chosen=[c for c in acceptable if c["address"]==ev["address"]]
        if len(chosen)==1:
            state="verified-prototype";reason="P05本庁・名称・境界・自治体公式現行住所一致（公開承認は別）";point=chosen[0]["point"]
            verified.append({"code":code,"name":r["name"],"prefecture":r["prefecture"],"facility":chosen[0]["facility"],"facilityClass":"1","point":point,"crs":"EPSG:4326","officialEvidence":ev["sourceURL"],"sourceURL":master["sourceURL"],"sourceVersion":"2022-04","sourceSHA256":master["zipSHA256"],"checkedAt":ev["checkedAt"],"license":master["license"],"attribution":master["attribution"],"state":state})
        else:reason="公式住所一致だが位置・名称境界検査未合格"
    rows.append({"code":code,"name":r["name"],"prefecture":r["prefecture"],"status":state,"structuralStatus":structural,"reason":reason,"representativePoint":point,"officeChecks":checks,"officialEvidence":ev})
assert len(rows)==len(areas)==1892 and len(set(r["code"] for r in rows))==len(rows)
counts=dict(Counter(r["status"] for r in rows))
write("national-office-master.json",{"schema":"GEO-MUNICIPAL-OFFICE-MASTER-v1","version":"20261207-review2","prototypeOnly":True,"catalogRegistry":registry["version"],"registrySHA256":hashlib.sha256(Path("data/title-registry.json").read_bytes()).hexdigest(),"boundarySource":registry["sourceURL"],"boundarySourceSHA256":registry["sourceSHA256"],"sourcePage":master["sourcePage"],"sourceURL":master["sourceURL"],"sourceVersion":"2022-04","sourceSHA256":master["zipSHA256"],"license":master["license"],"attribution":master["attribution"],"counts":counts,"structuralCounts":dict(structures),"rows":rows})
write("prototype-office-points.json",{"schema":"GEO-MUNICIPAL-PROTOTYPE-v1","prototypeOnly":True,"catalogVersion":site["catalogVersion"],"entries":verified,"attribution":master["attribution"],"sourcePage":master["sourcePage"],"terms":master["terms"]})
needed={c for x in site["entries"] if x["disposition"]=="candidate" for c in x["codes"]}
yes={r["code"] for r in verified}
write("office-followup.json",{"schema":"GEO-MUNICIPAL-FOLLOWUP-v1","targetCodes":sorted(needed),"verifiedPrototypeTargetCodes":sorted(needed&yes),"remainingTargetCodes":sorted(needed-yes),"missing":[{"code":r["code"],"name":r["name"],"reason":r["reason"]} for r in rows if r["status"]=="missing"],"officialAddressMismatch":[{"code":r["code"],"reason":r["reason"]} for r in rows if r["officialEvidence"] and r["officialEvidence"]["decision"] in ("hold-current-address-mismatch","hold-same-address-rebuild")],"multipleOrMismatch":[{"code":r["code"],"name":r["name"],"reason":r["reason"]} for r in rows if r["structuralStatus"]=="hold-structural"]})
print("GEO_OFFICE_VALIDATION",json.dumps({"counts":counts,"structuralCounts":dict(structures),"verifiedCodes":sorted(yes),"targetCodes":len(needed),"targetVerified":len(needed&yes),"targetSiteCoverage":sum(x["disposition"]=="candidate" and any(c in yes for c in x["codes"]) for x in site["entries"])},ensure_ascii=False))
