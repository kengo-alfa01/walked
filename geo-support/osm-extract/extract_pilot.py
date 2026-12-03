"""Named OSM candidates from public regional extracts, not bulk public API queries.
Only the preselected three public sites are reported. No full data upload/cache.
"""
import datetime as dt,hashlib,json,math,os,pathlib,re,time,urllib.request
import osmium
from shapely.geometry import Polygon
from osm_pilot import SITES,distance
ROOT=pathlib.Path("geo-support/osm-extract-results")
ROOT.mkdir(parents=True,exist_ok=True)
MAX_BYTES=700_000_000
HOST="https://download.geofabrik.de/asia/japan/"
KEYS=("name","name:ja","name:en","alt_name","official_name")
ATTR="© OpenStreetMap contributors; regional extract by Geofabrik"
def write(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2,sort_keys=True)+"\n",encoding="utf-8")
def now():return dt.datetime.now(dt.timezone.utc).isoformat()
def get(url,limit):
    req=urllib.request.Request(url,headers={"User-Agent":"NihonKenpuroku-research/1.0 (https://github.com/kengo-alfa01/walked)"})
    with urllib.request.urlopen(req,timeout=40) as r:
        b=r.read(limit+1)
        if len(b)>limit:raise ValueError("response too large")
        return b
def region_download(region,pbf):
    u=HOST+region+"-latest.osm.pbf"
    # publisher checksum before download; a rolling file changing during fetch fails closed.
    md5txt=get(u+".md5",1024).decode()
    expected=re.search(r"\b[0-9a-fA-F]{32}\b",md5txt)
    if not expected:raise ValueError("publisher MD5 missing")
    expected=expected.group().lower()
    md5=hashlib.md5();sha=hashlib.sha256();n=0;t=time.monotonic()
    with urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"NihonKenpuroku-research/1.0 (https://github.com/kengo-alfa01/walked)"}),timeout=60) as r,pbf.open("wb") as f:
        declared=r.headers.get("Content-Length")
        modified=r.headers.get("Last-Modified")
        if declared and int(declared)>MAX_BYTES:raise ValueError("extract exceeds one-region size limit")
        while True:
            b=r.read(1024*1024)
            if not b:break
            n+=len(b)
            if n>MAX_BYTES or time.monotonic()-t>180:raise ValueError("download size/time bound exceeded")
            md5.update(b);sha.update(b);f.write(b)
    if md5.hexdigest()!=expected:raise ValueError("rolling extract checksum mismatch")
    with osmium.io.Reader(str(pbf)) as reader:
        header=reader.header()
        stamp=header.get("osmosis_replication_timestamp")
    return {"source_url":u,"publisher_checksum_url":u+".md5","publisher_md5":expected,"sha256":sha.hexdigest(),"bytes":n,"download_seconds":round(time.monotonic()-t,3),"last_modified":modified,"snapshot_timestamp":stamp,"verified":True}
def scan(pbf,sites):
    found={s["id"]:[] for s in sites}
    unresolved={s["id"]:[] for s in sites}
    patterns={s["id"]:re.compile(s["pattern"],re.I) for s in sites}
    t=time.monotonic()
    # First pass selects named objects with a native name-key filter; locations
    # are filled only on the selected ways from a shared in-run node cache.
    for o in osmium.FileProcessor(str(pbf)).with_locations("flex_mem").with_filter(osmium.filter.KeyFilter(*KEYS)):
        if time.monotonic()-t>240:raise TimeoutError("scan exceeds time limit")
        tags=o.tags
        hits=[s for s in sites if any(patterns[s["id"]].search(tags.get(k,"")) for k in KEYS)]
        if not hits:continue
        kind="node" if o.is_node() else "way" if o.is_way() else "relation"
        base={"osm_type":kind,"osm_id":int(o.id),"osm_version":int(o.version),"osm_object_timestamp":str(o.timestamp),"object_url":"https://www.openstreetmap.org/"+kind+"/"+str(o.id),"name":tags.get("name") or tags.get("name:ja") or tags.get("name:en"),"feature_class":{k:tags[k] for k in ("historic","tourism","amenity","building","landuse","memorial","religion") if k in tags},"approved":False}
        point=None;point_kind=None
        if kind=="node" and o.location.valid():
            point=[o.lat,o.lon];point_kind="mapped_node"
        elif kind=="way":
            # Do not derive an arbitrary centre from an open/invalid/incomplete geometry.
            if o.is_closed() and len(o.nodes)>=4 and all(n.location.valid() for n in o.nodes):
                poly=Polygon([(n.lon,n.lat) for n in o.nodes])
                if poly.is_valid and not poly.is_empty and poly.area>0:
                    p=poly.representative_point()
                    if poly.covers(p):point=[p.y,p.x];point_kind="closed_way_interior_representative_point"
        for s in hits:
            if point is None:
                if len(unresolved[s["id"]])<20:unresolved[s["id"]].append({**base,"reason":"name match within regional extract only; geometry or geographic scope not verified","latitude":None,"longitude":None})
                continue
            if not all(math.isfinite(v) for v in point) or not(20<=point[0]<=46 and 122<=point[1]<=154):continue
            dist=distance(s["anchor"],point)
            if dist>s["radius"]:continue
            if len(found[s["id"]])>=20:raise ValueError("candidate cap exceeded")
            found[s["id"]].append({**base,"latitude":point[0],"longitude":point[1],"point_kind":point_kind,"distance_from_address_reference_m":dist,"precision_candidate":"requires_identity_review" if kind=="node" else "approximate_only","license":"ODbL-1.0"})
    return found,unresolved,round(time.monotonic()-t,3)
def run_region(region,sites):
    pbf=pathlib.Path("/tmp")/(region+".osm.pbf")
    rec={"region":region,"checked_at":now(),"license":"ODbL-1.0","attribution":ATTR,"license_url":"https://opendatacommons.org/licenses/odbl/1-0/","copyright_url":"https://www.openstreetmap.org/copyright","status":"started"}
    try:
        rec.update(region_download(region,pbf))
        found,unresolved,elapsed=scan(pbf,sites)
        rec.update(status="completed",scan_seconds=elapsed)
        for s in sites:
            xs=found[s["id"]]
            write(ROOT/(s["id"]+".json"),{"site":s["name"],"site_identity_source":s["source"],"search_anchor_address_reference":s["anchor"],"radius_m":s["radius"],"source_extract":rec,"candidates":xs,"unresolved_named_features":unresolved[s["id"]],"candidate_count":len(xs),"status":"candidates_for_independent_review" if xs else "no_coordinate_candidate_in_bounded_scan","approved":False,"pin_decision":None,"crs":"WGS84","attribution":ATTR})
    except Exception as e:
        rec.update(status="lookup_failure",failure_reason=type(e).__name__+": "+str(e)[:300])
        for s in sites:write(ROOT/(s["id"]+".json"),{"site":s["name"],"source_extract":rec,"status":"lookup_failure","candidates":[],"candidate_count":0,"approved":False,"failure_reason":rec["failure_reason"],"attribution":ATTR})
    finally:pbf.unlink(missing_ok=True)
    write(ROOT/(region+"-metadata.json"),rec)
    print(region,rec["status"],rec.get("bytes"),rec.get("download_seconds"),rec.get("scan_seconds"),rec.get("failure_reason"),flush=True)
    return rec
if __name__=="__main__":
    regions=[run_region("kanto",SITES[:1]),run_region("chubu",SITES[1:])]
    results=[json.loads((ROOT/(s["id"]+".json")).read_text()) for s in SITES]
    write(ROOT/"summary.json",{"run_id":os.getenv("GITHUB_RUN_ID"),"regions":regions,"results":[{"site":x["site"],"status":x["status"],"candidate_count":x["candidate_count"],"failure_reason":x.get("failure_reason")} for x in results],"approved":False,"attribution":ATTR,"license":"ODbL-1.0","scope":"three specific public sites; no nationwide scan, no full regional DB redistribution"})
