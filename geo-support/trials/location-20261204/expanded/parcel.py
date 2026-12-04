"""Public designated parcels; no unrestricted private parcel search. Research only."""
import json, pathlib, urllib.request, urllib.parse, re, hashlib, os, time, unicodedata
from shapely.geometry import shape
from shapely.ops import transform
from pyproj import Transformer
P=pathlib.Path("geo-support/trials/location-20261204/expanded")
# Original official government documentation, not Google-derived points.
CASES=[
 {"row":418,"name":"鍋島直茂誕生地","city_code":"41201","town":"本庄","parcel":"836-5","source":"https://www.city.saga.lg.jp/site_files/file/2024/202402/p1hn2niog71pbqqa011it9g81cdg5.pdf","status_note":"official meeting PDF text names current parcel after subdivision; visual PDF retrieval failed; independent recheck required"},
 {"row":493,"name":"高麗人の墓碑・逆修碑","city_code":"41201","town":"金立","parcel":"3101","source":"https://www.city.saga.lg.jp/site_files/file/2025/202508/p1j2j5f6jm48g1fqi1q2ntfhc6d4.pdf","status_note":"official municipal list text; visual PDF retrieval failed; independent recheck required"},
 {"row":324,"name":"高橋紹運首塚伝承地","city_code":"40217","town":"二日市北","parcel":"271-1","source":"https://www.city.chikushino.fukuoka.jp/soshiki/38/2064.html","status_note":"city designation list gives cadastral 2-271-1; public site separately documented; residential surroundings require safety check"},
 {"row":595,"name":"江馬輝盛の墓","city_code":"21203","town":"八日町","parcel":"660","source":"https://www.city.takayama.lg.jp/kurashi/1000021/1000119/1000847/1000954/1004126.html","status_note":"city-designated grave parcel; prior 2025 search had zero matches"}]
def norm(s):return re.sub(r"\s+","",unicodedata.normalize("NFKC",str(s or ""))).replace("－","-").replace("‐","-")
def get(url,cap):
    start=time.monotonic()
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"NihonKenpuroku research (https://github.com/kengo-alfa01/walked)"}),timeout=50) as r:
        b=r.read(cap+1)
        if len(b)>cap:raise ValueError("size limit")
        return b,{"url":url,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"seconds":round(time.monotonic()-start,2),"last_modified":r.headers.get("Last-Modified")}
out={"run_id":os.getenv("GITHUB_RUN_ID"),"cases":CASES,"datasets":{},"results":[],"approved":False}
for city in sorted({c["city_code"] for c in CASES}):
    cs=[c for c in CASES if c["city_code"]==city]
    try:
        url="https://www.geospatial.jp/ckan/api/3/action/package_show?id=aigid-moj-"+city
        b,m=get(url,4_000_000);d=json.loads(b)
        if not d.get("success"):raise ValueError("catalog not found")
        data=d["result"]
        # Only explicit converted GeoJSON resource. Do not access login-only raw XML.
        res=[r for r in data.get("resources",[]) if (r.get("format","").lower()=="geojson" or r.get("url","").lower().endswith(".geojson")) and r.get("url","").startswith("https://www.geospatial.jp/")]
        if not res:raise ValueError("public GeoJSON resource absent")
        def year(r):
            s=r.get("name","")+" "+r.get("url","")
            a=re.findall(r"20(?:2[2-6])",s)
            return max(a) if a else "0000"
        rr=sorted(res,key=lambda r:(year(r),r.get("last_modified") or r.get("created") or ""),reverse=True)[0]
        m.update(catalog_title=data.get("title"),catalog_license=data.get("license_title"),catalog_license_url=data.get("license_url"),resource_name=rr.get("name"),resource_year=year(rr),resource_count=len(res))
        b,mm=get(rr["url"],160_000_000);g=json.loads(b);features=g.get("features",[])
        out["datasets"][city]={**m,"resource":mm,"feature_count":len(features),"crs":g.get("crs"),"status":"loaded","property_keys":list(features[0]["properties"]) if features else []}
        for c in cs:
            hits=[]
            for f in features:
                p=f.get("properties",{})
                # Require town and parcel separately; exact parcel match only, no fuzzy number.
                if c["town"] not in norm(p.get("大字名","")) or norm(p.get("地番",""))!=c["parcel"]:continue
                hits.append(f)
            row={"row":c["row"],"name":c["name"],"parcel_matches":len(hits),"approved":False,"status":"no_unique_parcel"}
            if len(hits)==1:
                p=hits[0].get("properties",{});row["geometry_metadata"]={k:p.get(k) for k in ["大字名","地番","精度区分","座標値種別","座標系","測地系判別"]}
                geom=shape(hits[0]["geometry"])
                if not geom.is_empty and geom.is_valid and geom.geom_type in ("Polygon","MultiPolygon"):
                    x1,y1,x2,y2=geom.bounds
                    if 122<=x1<=x2<=154 and 20<=y1<=y2<=46:
                        # Check the polygon; do not output precise points in public research result until reviewed.
                        epsg=32600+int(((x1+x2)/2+180)//6)+1
                        proj=Transformer.from_crs(4326,epsg,always_xy=True)
                        a=transform(proj.transform,geom)
                        q=geom.representative_point();cent=geom.centroid
                        row.update(status="public_designated_parcel_geometry_candidate",inside=geom.covers(q),centroid_inside=geom.covers(cent),area_m2=round(a.area,1),point_generated=True,coordinate_disclosure="withheld until public-site identity and rights/safety/datum independently confirmed")
            out["results"].append(row)
    except Exception as e:
        out["datasets"][city]={"status":"lookup_failure","reason":str(e)[:300]}
        out["results"] += [{"row":c["row"],"name":c["name"],"status":"lookup_failure","approved":False} for c in cs]
(P/"parcel-targeted-results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(out,ensure_ascii=False),flush=True)
