"""Inspect official coordinate-format documentation and discover additional municipal CSV datasets.
No source may be adopted solely from catalogue search results.
"""
import urllib.request, urllib.parse, hashlib, json, io, re
from pathlib import Path
from openpyxl import load_workbook
R=Path("geo-municipal-review")
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"NihonKenfuroku source audit/1.0"})
    with urllib.request.urlopen(req,timeout=35) as f:
        return f.read(),f.geturl()
def h(b):return hashlib.sha256(b).hexdigest()
out={"schema":"GEO-MUNICIPAL-SUPPLEMENT-DOCS-v1","checkedAt":"2026-12-07","specification":{},"catalogues":[]}
u="https://www.digital.go.jp/assets/contents/node/basic_page/field_ref_resources/5345f63e-62aa-4ef5-b979-287b6f343e2a/9ba1a134/20260801_resources_open_data_municipal-standard-open-dataset_table_a.xlsx"
try:
    raw,final=get(u)
    w=load_workbook(io.BytesIO(raw),read_only=True,data_only=True)
    rows=[]
    for s in w:
        if "公共施設" not in s.title and not any(k in s.title for k in ("共通","特記事項","ルール")):continue
        for i,row in enumerate(s.iter_rows(values_only=True),1):
            vals=[str(v)[:500] for v in row if v is not None]
            if any(re.search(r"測地系|WGS.?84|JGD.?2011|緯度|経度",v,re.I) for v in vals):
                rows.append({"sheet":s.title,"row":i,"cells":vals})
    out["specification"]={"url":final,"sha256":h(raw),"version":"2026-08-01","sheets":w.sheetnames,"coordinateRows":rows[:50]}
except Exception as e:out["specification"]={"url":u,"error":str(e)}
for code,name in [("072095","相馬市"),("412023","唐津市"),("012041","旭川市"),("052118","潟上市"),("052159","仙北市"),("075477","浪江町"),("075647","飯舘村"),("092151","那須烏山市"),("204528","筑北村"),("232343","北名古屋市"),("244725","南伊勢町"),("322067","安来市"),("325058","吉賀町")]:
    record={"code":code,"name":name}
    u="https://data.bodik.jp/api/3/action/package_search?"+urllib.parse.urlencode({"q":"organization:"+code+" AND (公共施設 OR 庁舎 OR 市役所 OR 役場)","rows":50})
    try:
        raw,final=get(u);j=json.loads(raw)
        record.update({"url":final,"sha256":h(raw),"count":j["result"]["count"],"datasets":[{"id":p["name"],"title":p.get("title"),"license":p.get("license_id"),"updated":p.get("metadata_modified"),"resources":[{"name":x.get("name"),"url":x.get("url"),"format":x.get("format")} for x in p.get("resources",[]) if str(x.get("format","")).upper() in ("CSV","GEOJSON","JSON")]} for p in j["result"]["results"]]})
    except Exception as e:record["error"]=str(e)
    out["catalogues"].append(record)
(R/"supplement-review3-format-and-catalogue.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("GEO_REVIEW3_FORMAT",json.dumps(out["specification"],ensure_ascii=False))
print("GEO_REVIEW3_CATALOGUES",[(x["name"],x.get("count"),x.get("error")) for x in out["catalogues"]])
