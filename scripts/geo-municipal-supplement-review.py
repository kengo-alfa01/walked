"""Official supplementary source inspection, not a promotion to production."""
import csv, io, json, urllib.request, hashlib, unicodedata
from pathlib import Path
from shapely.geometry import Point, shape
from shapely.ops import unary_union
import re
ROOT=Path("geo-municipal-review")
def fetch(url):
    req=urllib.request.Request(url,headers={"User-Agent":"NihonKenfuroku municipal data validation/1.0"})
    with urllib.request.urlopen(req,timeout=30) as r:return r.read()
def decode(raw):
    for enc in ('utf-8-sig','cp932'):
        try:return raw.decode(enc)
        except UnicodeDecodeError:pass
    raise ValueError("unknown encoding")
sources=[
    ("Fukushima","https://www.pref.fukushima.lg.jp/uploaded/attachment/200136.csv","https://www.pref.fukushima.lg.jp/sec/11045a/open-data-kikan.html","2017-02-06","CC BY 2.1 JP (official page applicability to be checked)",["相馬市役所","浪江町役場","飯舘村役場"]),
    ("Hamamatsu","https://opendata.pref.shizuoka.jp/dataset/10980/resource/84483/221309_public_facility.csv","https://opendata.pref.shizuoka.jp/dataset/10980.html","2024-02-28","CC BY (exact version to be checked)",["中央区役所","浜名区役所","天竜区役所"])
]
out=[]
for name,url,landing,date,license,targets in sources:
    item={"name":name,"url":url,"landing":landing,"sourceDate":date,"license":license,"status":"supplement-review","matches":[]}
    try:
        raw=fetch(url);item["sha256"]=hashlib.sha256(raw).hexdigest();rows=list(csv.reader(io.StringIO(decode(raw))));item["header"]=rows[0]
        for row in rows[1:]:
            if any(t in cell for cell in row for t in targets):
                # Keep only office name/address and explicit lat/lon, never other private fields.
                allowed={}
                for i,k in enumerate(rows[0]):
                    if i<len(row) and re.search(r"名称|施設名|施設名称|所在地|住所|市町村|緯度|経度|Latitude|Longitude|lat|lon",k,re.I):
                        allowed[k]=row[i]
                if allowed:item["matches"].append(allowed)
    except Exception as e:item["error"]=str(e)
    out.append(item)
print("SUPPLEMENT_RESULT",json.dumps(out,ensure_ascii=False))
(ROOT/"supplement-official-source-review.json").write_text(json.dumps({"schema":"GEO-MUNICIPAL-SUPPLEMENT-REVIEW-v1","status":"inspection only; verify current address, office type, source rights, CRS and boundary before promotion","sources":out},ensure_ascii=False,indent=2)+"\n")
