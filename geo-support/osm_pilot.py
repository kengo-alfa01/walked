"""Three bounded public-site lookups. Never copy results into the game."""
import datetime as dt, hashlib, json, math, os, pathlib, time, urllib.parse, urllib.request
OUT=pathlib.Path("geo-support/osm-candidates")
OUT.mkdir(parents=True,exist_ok=True)
ENDPOINT="https://overpass-api.de/api/interpreter"
LICENSE="https://opendatacommons.org/licenses/odbl/1-0/"
SITES=[
 {"id":"yoshinobu","name":"徳川慶喜の墓","source":"https://t-navi.city.taito.lg.jp/spot/1282","anchor":[35.723588,139.771950],"pattern":"徳川慶喜|Tokugawa Yoshinobu|Yoshinobu Tokugawa","radius":600},
 {"id":"unshoji","name":"運正寺","source":"https://otera.jodo.or.jp/temple/27-010/","anchor":[36.060102994,136.209263861],"pattern":"運正寺|Unshoji|Unshōji","radius":500},
 {"id":"sekigahara","name":"岐阜関ケ原古戦場記念館","source":"https://sekigahara.pref.gifu.lg.jp/guide/","anchor":[35.367093,136.465561],"pattern":"関[ケヶ]原古戦場記念館|Sekigahara.*(Museum|Memorial)","radius":1000},
]
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2,sort_keys=True)+"\n",encoding="utf-8")
def now():return dt.datetime.now(dt.timezone.utc).isoformat()
def distance(a,b):
    y,x=map(math.radians,a); yy,xx=map(math.radians,b)
    h=math.sin((yy-y)/2)**2+math.cos(y)*math.cos(yy)*math.sin((xx-x)/2)**2
    return round(2*6371000*math.asin(min(1,math.sqrt(h))),1)
def query(s):
    lat,lon=s["anchor"]
    parts=[]
    for k in ["name","name:ja","name:en","alt_name","official_name"]:
        parts.append('nwr(around:%d,%s,%s)["%s"~"%s",i];'%(s["radius"],lat,lon,k,s["pattern"]))
    return "[out:json][timeout:25][maxsize:16777216];("+ "".join(parts)+");out meta center 20;"
def call(s):
    q=query(s)
    row={"test_only":True,"site":s["name"],"site_key":s["id"],"site_identity_source":s["source"],"search_anchor_address_reference":s["anchor"],"radius_m":s["radius"],"endpoint":ENDPOINT,"query":q,"checked_at_utc":now(),"attribution":"© OpenStreetMap contributors","copyright_url":"https://www.openstreetmap.org/copyright","data_license":"ODbL 1.0","license_url":LICENSE,"approval":False,"pin_decision":None,"candidate_coordinate_system":"WGS84 (OSM longitude/latitude)","candidate_count":0,"candidates":[]}
    t=time.monotonic()
    try:
        body=urllib.parse.urlencode({"data":q}).encode()
        req=urllib.request.Request(ENDPOINT,data=body,headers={"User-Agent":"NihonKenpuroku-research/1.0 (https://github.com/kengo-alfa01/walked; bounded public historic site research)","Content-Type":"application/x-www-form-urlencoded","Accept":"application/json"})
        with urllib.request.urlopen(req,timeout=65) as r:
            row["http_status"]=r.status
            raw=r.read(1024*1024+1)
        if len(raw)>1024*1024:raise ValueError("response exceeds bounded 1 MiB")
        d=json.loads(raw)
        row["response_bytes"]=len(raw)
        row["response_sha256"]=hashlib.sha256(raw).hexdigest()
        row["osm_base_timestamp"]=d.get("osm3s",{}).get("timestamp_osm_base")
        if d.get("remark"):raise ValueError("Overpass returned remark: "+str(d["remark"])[:300])
        elements=d.get("elements")
        if not isinstance(elements,list):raise ValueError("missing elements")
        row["raw_count"]=len(elements)
        if len(elements)>=20:raise ValueError("result cap reached; no completeness claim")
        for e in elements:
            tags=e.get("tags",{})
            kind=e.get("type")
            xy=e if kind=="node" else e.get("center",{})
            lat,lon=xy.get("lat"),xy.get("lon")
            if kind not in ("node","way","relation") or not all(isinstance(v,(float,int)) and math.isfinite(v) for v in (lat,lon)):continue
            if not(20<=lat<=46 and 122<=lon<=154):continue
            # Only named public historical candidates, not arbitrary surrounding objects.
            name=tags.get("name") or tags.get("name:ja") or tags.get("name:en")
            if not name:continue
            import re
            if not any(re.search(s["pattern"],str(tags.get(k,"")),re.I) for k in ["name","name:ja","name:en","alt_name","official_name"]):continue
            point=[lat,lon]
            row["candidates"].append({"osm_type":kind,"osm_id":e["id"],"osm_version":e.get("version"),"osm_object_timestamp":e.get("timestamp"),"object_url":"https://www.openstreetmap.org/"+kind+"/"+str(e["id"]),"name":name,"name_ja":tags.get("name:ja"),"feature_class":{k:tags[k] for k in ["historic","tourism","amenity","building","landuse","memorial","religion"] if k in tags},"latitude":lat,"longitude":lon,"point_kind":"mapped_node" if kind=="node" else "overpass_bounding_box_center_not_verified_inside","distance_from_address_reference_m":distance(s["anchor"],point),"precision_candidate":"requires_identity_review" if kind=="node" else "approximate_only_if_appropriate","approval":False,"license":"ODbL-1.0"})
        row["candidate_count"]=len(row["candidates"])
        row["status"]="candidates_for_independent_review" if row["candidates"] else "no_named_feature_returned"
    except Exception as e:
        row.update(status="lookup_failure",failure_reason=type(e).__name__+": "+str(e)[:300],candidates=[],candidate_count=0)
        if hasattr(e,"code"):row["http_status"]=e.code
    row["elapsed_seconds"]=round(time.monotonic()-t,3)
    write(OUT/(s["id"]+".json"),row)
    print(s["id"],row["status"],row["candidate_count"],row["elapsed_seconds"],flush=True)
    return row
if __name__=="__main__":
    # One single call per target; no retry/failover storm. Do not use public instance for nationwide sweep.
    rows=[]
    for i,s in enumerate(SITES):
        if i:time.sleep(3)
        rows.append(call(s))
    write(OUT/"summary.json",{"run_id":os.getenv("GITHUB_RUN_ID"),"checked_at":now(),"scope":"three named publicly documented historic-site lookups; not a comprehensive geographic search","license":"ODbL-1.0 for OSM-derived candidate data","attribution":"© OpenStreetMap contributors","source":"https://www.openstreetmap.org/copyright","results":[{"site_key":x["site_key"],"status":x["status"],"count":x["candidate_count"],"http_status":x.get("http_status"),"failure_reason":x.get("failure_reason")} for x in rows],"approved":False})
