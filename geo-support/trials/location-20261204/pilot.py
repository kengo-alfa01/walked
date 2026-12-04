"""Bounded public historic-site method pilot, separate from operational queue."""
import csv, io, json, math, hashlib, os, re, pathlib, datetime, urllib.request, unicodedata
D=pathlib.Path("geo-support/trials/location-20261204")
def norm(s):return re.sub(r"[\s・　\-‐－]","",unicodedata.normalize("NFKC",str(s or "")))
def fetch(url,limit):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"NihonKenpuroku research (https://github.com/kengo-alfa01/walked)"}),timeout=45) as r:
        b=r.read(limit+1)
        if len(b)>limit:raise ValueError("size limit exceeded")
        return b,{"url":url,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"content_type":r.headers.get("Content-Type"),"last_modified":r.headers.get("Last-Modified")}
def parse_csv(b):
    for enc in ("utf-8-sig","cp932","shift_jis"):
        try:return list(csv.DictReader(io.StringIO(b.decode(enc))))
        except UnicodeDecodeError:continue
    raise ValueError("encoding unavailable")
def public_csv(url,target,region,license_note):
    out={"method":"municipal_open_csv","target":target,"license_note":license_note,"source":url,"approved":False}
    try:
        b,m=fetch(url,12_000_000);out.update(m);rows=parse_csv(b)
        keys=list(rows[0]) if rows else []
        out["columns"]=keys;out["row_count"]=len(rows)
        nk=[k for k in keys if re.search(r"名称|文化財名|name|タイトル",str(k),re.I)]
        lk=[k for k in keys if re.search(r"緯度|^lat(?:itude)?$",str(k),re.I)]
        ok=[k for k in keys if re.search(r"経度|^(?:lon|lng|longitude)$",str(k),re.I)]
        out.update(name_fields=nk,lat_fields=lk,lon_fields=ok)
        match=[]
        for row in rows:
            name=" ".join(str(row.get(k,"")) for k in nk)
            if all(norm(n) in norm(name) for n in target):
                rec={"name":name}
                if lk and ok:
                    try:
                        lat,lon=float(row[lk[0]]),float(row[ok[0]])
                        if 20<=lat<=46 and 122<=lon<=154:rec.update(numeric_coordinate=True,latitude=lat,longitude=lon)
                    except (ValueError,TypeError):pass
                # Store only public heritage record fields, never unrelated owner/contact info.
                rec["location_fields"]={k:row[k] for k in keys if re.search(r"所在地|住所|市区町村",str(k)) and row.get(k)}
                match.append(rec)
        out["matches"]=match[:10];out["match_count"]=len(match)
        out["status"]="named_record_found" if match else "no_exact_named_record"
    except Exception as e:out.update(status="lookup_failure",reason=str(e)[:300])
    return out
def takayama():
    source="https://gifu-opendata.pref.gifu.lg.jp/api/3/action/package_show?id=c212032-008"
    try:
        b,m=fetch(source,2_000_000);x=json.loads(b)["result"]
        resources=[r for r in x.get("resources",[]) if r.get("format","").lower()=="csv" or r.get("url","").lower().endswith(".csv")]
        o={"dataset":source,"license":x.get("license_title"),"resources":[{k:r.get(k) for k in ("name","url","last_modified")} for r in resources]}
        if resources:
            u=sorted(resources,key=lambda r:r.get("last_modified") or r.get("created") or "",reverse=True)[0]["url"]
            if not u.startswith("https://gifu-opendata.pref.gifu.lg.jp/"):raise ValueError("unexpected CSV host")
            o["result"]=public_csv(u,["江馬","輝盛","墓"],"高山市",x.get("license_title"))
        else:o["status"]="csv_not_found"
        return o
    except Exception as e:return {"source":source,"status":"lookup_failure","reason":str(e)[:300]}
def parcel():
    source="https://www.geospatial.jp/ckan/dataset/9ca66a09-4715-472e-af2a-075ed6fc62f7/resource/4cb2a854-c978-440b-b706-271184325352/download/21203__7_r_2025.geojson"
    out={"method":"parcel_geometry","source":source,"target":"市指定史跡 江馬輝盛の墓・国府町八日町660","approved":False}
    try:
        from shapely.geometry import shape
        from shapely.ops import transform
        from pyproj import Transformer
        b,m=fetch(source,90_000_000);out.update(m)
        x=json.loads(b);fs=x.get("features",[]);out["feature_count"]=len(fs);out["crs"]=x.get("crs")
        out["property_keys"]=list(fs[0].get("properties",{})) if fs else []
        matches=[]
        for f in fs:
            p=f.get("properties",{})
            v=[norm(y) for y in p.values() if y is not None]
            if any("八日町" in y for y in v) and any(y=="660" for y in v):
                matches.append(f)
        out["matching_parcels"]=len(matches)
        if len(matches)!=1:out["status"]="parcel_not_unique_or_missing";return out
        g=shape(matches[0]["geometry"]);out["geometry_type"]=g.geom_type
        if g.is_empty or not g.is_valid or g.geom_type not in ("Polygon","MultiPolygon"):
            out["status"]="invalid_geometry";return out
        # Only degree-valued geometry; no guessing plane-rectangular CRS.
        x1,y1,x2,y2=g.bounds
        if not(122<=x1<=x2<=154 and 20<=y1<=y2<=46):
            out["status"]="crs_unconfirmed";return out
        p=g.representative_point()
        c=g.centroid
        # WGS84 degree coordinates only as an exploratory calculation; datum requires independent check.
        local=transform(Transformer.from_crs(4326,32653,always_xy=True).transform,g)
        out.update(status="geometry_candidate_requires_review",representative_point=[p.y,p.x],centroid=[c.y,c.x],representative_inside=g.covers(p),centroid_inside=g.covers(c),approx_area_m2=round(local.area,1),datum_note="配布元JGD2011表記とGeoJSON座標順を独立照合。地番と公開史跡の対応・公開安全性は未審査。")
    except Exception as e:out.update(status="lookup_failure",reason=str(e)[:300])
    return out
def area():
    data=[
      {"name":"上妙覚寺町","area":8199.333,"lat":35.012758,"lon":135.757251},
      {"name":"下妙覚寺町","area":6065.374,"lat":35.011700,"lon":135.757246}]
    w=sum(x["area"] for x in data)
    p=[sum(x[k]*x["area"] for x in data)/w for k in ("lat","lon")]
    return {"method":"area_weighted_centroid","site":"旧妙覚寺二条衣棚旧地","source":"https://geoshape.ex.nii.ac.jp/ka/","dataset_doi":"10.20676/00000450","license":"CC BY 4.0","inputs":data,"area_m2":w,"point":p,"status":"area_search_seed_only","approved":False,"reason":"町域の加重中心の近似。旧寺域の範囲・公道・公開情報点を示すものではなく、住宅等へのピンは禁止。"}
out={"run_id":os.getenv("GITHUB_RUN_ID"),"date":"2026-12-04","approved":False,"municipal_miyazaki":public_csv("https://data.bodik.jp/dataset/877e57b8-9ae9-46a6-a438-acc2ffdfb0fd/resource/04ef0f13-746d-4b69-8924-a9968aad5ffa/download/bunkazai20230215.csv",["家久","豊久","墓"],"宮崎市","CC BY 4.0 (dataset and resource page)"),"municipal_takayama":takayama(),"parcel_takayama":parcel(),"area_kyoto":area()}
(D/"results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
for k,v in out.items():
    if isinstance(v,dict):print(k,v.get("status",v.get("result",{}).get("status")),v.get("reason",""),flush=True)
