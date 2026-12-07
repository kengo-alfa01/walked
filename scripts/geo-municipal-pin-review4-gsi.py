"""Review4: bounded official GSI public-facility retrieval, search seeds only.
Public experimental tiles are not basic survey deliverables. Preserve provenance.
"""
import math,json,hashlib,urllib.request,urllib.parse,unicodedata,re,time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import mapbox_vector_tile
R=Path("geo-municipal-review")
items=json.loads((R/"review4-office-targets.json").read_text())["entries"]
master=json.loads((R/"national-office-master.json").read_text())
m={x["code"]:x for x in master["rows"]}
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"NihonKenfuroku municipal office verification/1.0","Accept":"*/*"})
    with urllib.request.urlopen(req,timeout=20) as f:
        return f.read(),f.headers.get("Last-Modified"),f.geturl()
def norm(s):return re.sub(r"[\s　・（）()]","",unicodedata.normalize("NFKC",str(s)))
def tile(p,z):
    n=2**z;return int((p[0]+180)/360*n),int((1-math.asinh(math.tan(math.radians(p[1])))/math.pi)/2*n)
def fromtile(x,y,z,px,py,ext):
    n=2**z
    return [(x+px/ext)/n*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+py/ext)/n))))]
def near(p,q):
    a,b=map(math.radians,[p[1],q[1]])
    return 2*6371008.8*math.asin(math.sqrt(math.sin((b-a)/2)**2+math.cos(a)*math.cos(b)*math.sin(math.radians(q[0]-p[0])/2)**2))
def inspect(it):
    c=it["code"]; out={"code":c,"name":it["name"],"address":it["address"],"officialURL":it["officialURL"],"aliases":it["aliases"],"searchSeeds":[],"sourceRecords":[],"fetches":[]}
    # Exact address search, then municipal neighborhood without house number.
    # These address reference coordinates are never used as representative points.
    qs=[it["address"],re.sub(r"(?:[0-9０-９]+(?:丁目|番地|番|号|[-－ー])?)+$","",it["address"])]
    if c in ("07209","41202"):
        for o in m[c].get("officeChecks",[]):
            if o["nameClassMatch"] and o["insideBoundary"]:
                out["searchSeeds"].append({"kind":"old-office-search-region-only","point":o["point"]})
    for q in dict.fromkeys(qs):
        try:
            u="https://msearch.gsi.go.jp/address-search/AddressSearch?q="+urllib.parse.quote(q)
            raw,_,_=get(u);a=json.loads(raw)
            for e in a[:5]:
                prop=e.get("properties",{});p=e.get("geometry",{}).get("coordinates")
                if p and len(p)==2 and norm(it["name"]) in norm(prop.get("title","")):
                    out["searchSeeds"].append({"kind":"GSI-address-search-region-only","query":q,"title":prop.get("title"),"point":p})
            if out["searchSeeds"] and any(x["kind"]=="GSI-address-search-region-only" for x in out["searchSeeds"]):break
        except Exception as e:out["fetches"].append({"addressSearch":q,"error":str(e)})
    if not out["searchSeeds"]:return out
    names=set(norm(a) for a in it["aliases"])
    # Up to two seed areas; prioritize a returned address, and use an old office only to search.
    seeds=sorted(out["searchSeeds"],key=lambda x:x["kind"]!="GSI-address-search-region-only")[:2]
    for dataset,z in [("experimental_pfpt",15),("experimental_bvmap",14)]:
        ts=set()
        for seed in seeds:
            x,y=tile(seed["point"],z)
            # modest neighborhood; this is targeted public tile retrieval, not nationwide scraping.
            for dx in (-1,0,1):
                for dy in (-1,0,1):
                    ts.add((x+dx,y+dy))
        for x,y in sorted(ts):
            ext="geojson" if dataset=="experimental_pfpt" else "pbf"
            u=f"https://cyberjapandata.gsi.go.jp/xyz/{dataset}/{z}/{x}/{y}.{ext}"
            try:
                raw,lm,final=get(u);digest=hashlib.sha256(raw).hexdigest();out["fetches"].append({"url":final,"sha256":digest,"lastModified":lm})
                if ext=="geojson":
                    obj=json.loads(raw);features=[(f.get("properties",{}),f.get("geometry",{}),None) for f in obj.get("features",[])]
                else:
                    obj=mapbox_vector_tile.decode(raw,default_options={"y_coord_down":True});features=[]
                    for layer in ("label","symbol"):
                        d=obj.get(layer,{})
                        for f in d.get("features",[]):
                            features.append((f.get("properties",{}),f.get("geometry",{}),(layer,d.get("extent",4096))))
                for props,g,layer in features:
                    if g.get("type")!="Point":continue
                    vals=[str(v) for v in props.values() if isinstance(v,str)]
                    # only office-specific Japanese names; do not store irrelevant features
                    matches=[v for v in vals if norm(v) in names or (norm(it["name"]) in norm(v) and ("役所" in v or "役場" in v or "庁舎" in v))]
                    if not matches:continue
                    p=g["coordinates"] if layer is None else fromtile(x,y,z,*g["coordinates"],layer[1])
                    filtered={k:v for k,v in props.items() if isinstance(v,(str,int,float,bool)) and not re.search("電話|メール|個人|担当",k)}
                    out["sourceRecords"].append({"dataset":dataset,"url":final,"sha256":digest,"lastModified":lm,"layer":layer[0] if layer else None,"matchedNames":matches,"exactName":any(norm(v) in names for v in matches),"point":p,"properties":filtered,"seedDistancesMeters":[round(near(p,seed["point"]),1) for seed in seeds]})
            except Exception as e:out["fetches"].append({"url":u,"error":str(e)})
        if dataset=="experimental_pfpt" and any(x["exactName"] for x in out["sourceRecords"]):continue
    return out
# modest parallelism to avoid burdening the official service.
with ThreadPoolExecutor(max_workers=3) as e:results=list(e.map(inspect,items))
summary={"schema":"GEO-MUNICIPAL-GSI-REVIEW4-v1","checkedAt":"2026-12-07","sourceTerms":"https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html","sourceDescription":"https://maps.gsi.go.jp/development/vt_expt.html","pniSpec":"https://github.com/gsi-cyberjapan/experimental_pni","vectorSpec":"https://github.com/gsi-cyberjapan/gsimaps-vector-experiment","vectorBaseline":"2026-07-01 (provider update announcement; individual features can be stale)","results":results}
(R/"review4-gsi-office-candidates.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("GEO_REVIEW4_ACQUIRE",json.dumps([{"code":x["code"],"seeds":len(x["searchSeeds"]),"matches":len(x["sourceRecords"]),"exact":sum(y["exactName"] for y in x["sourceRecords"])} for x in results],ensure_ascii=False))
