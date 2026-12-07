"""GEO municipal review3: read public source data, keep only public office evidence.
Do not use coordinates from map services or privately licensed databases.
"""
import csv,io,json,re,hashlib,urllib.request,urllib.parse,zipfile,unicodedata
from pathlib import Path
R=Path("geo-municipal-review")
out={"schema":"GEO-MUNICIPAL-SUPPLEMENT-REVIEW3-v1","date":"2026-12-07","sources":[],"notes":[]}
def get(url):
    q=urllib.request.Request(url,headers={"User-Agent":"NihonKenfuroku municipal public data research/1.0"})
    with urllib.request.urlopen(q,timeout=35) as r:
        return r.read(),r.geturl()
def sha(b):return hashlib.sha256(b).hexdigest()
def dec(b):
    for e in ["utf-8-sig","cp932"]:
        try:return b.decode(e)
        except UnicodeError:pass
    raise ValueError("encoding")
def norm(s):return unicodedata.normalize("NFKC",str(s)).replace(" ","").replace("　","")
def capture(label,url,fn):
    rec={"name":label,"requestedURL":url}
    try:
        b,final=get(url);rec.update({"url":final,"sha256":sha(b),"bytes":len(b)})
        rec.update(fn(b))
    except Exception as e:rec["error"]=str(e)
    out["sources"].append(rec)
    print("SOURCE",label,json.dumps({k:v for k,v in rec.items() if k!="rows"},ensure_ascii=False)[:3000])
def geo(b):
    j=json.loads(b);rows=[]
    for f in j.get("features",[]):
        p=f.get("properties") or {}
        if f.get("geometry",{}).get("type")=="Point" and any("市役所" in str(v) for v in p.values()):
            rows.append({"properties":{k:v for k,v in p.items() if re.search("名|住所|所在地|更新|備考|分類|施設|name|address|date",k,re.I) and not re.search("電話|メール|担当|個人",k)},"point":f["geometry"]["coordinates"]})
    return {"type":j.get("type"),"crs":j.get("crs"),"rows":rows,"featureCount":len(j.get("features",[]))}
capture("Takamatsu official municipal GeoJSON","https://opendata.takamatsu-fact.com/citizen_service_center/data.geojson",geo)
def csv_hama(b):
    rows=list(csv.DictReader(io.StringIO(dec(b))))
    return {"rowCount":len(rows),"rows":[{k:v for k,v in r.items() if k in ["名称","所在地_全国地方公共団体コード","全国地方公共団体コード","所在地_連結表記","緯度","経度","備考","ID"]} for r in rows if r.get("名称") in ["中央区役所","浜名区役所","天竜区役所"]]}
capture("Hamamatsu official public facility CSV","https://opendata.pref.shizuoka.jp/dataset/10980/resource/84483/221309_public_facility.csv",csv_hama)
# CKAN catalogue explicitly identifies the organization; get only named public office CSV.
api="https://data.bodik.jp/api/3/action/package_search?"+urllib.parse.urlencode({"q":"organization:402036 庁舎","rows":100})
def bodik(b):
    j=json.loads(b);res=[]
    for p in j["result"]["results"]:
        if "庁舎" not in p.get("title","") or (p.get("organization") or {}).get("name")!="402036":continue
        rec={k:p.get(k) for k in ["id","name","title","license_id","license_title","license_url","metadata_modified","notes"]};rec["resources"]=[]
        for r in p.get("resources",[]):
            if r.get("format","").upper()!="CSV":continue
            rr={k:r.get(k) for k in ["id","name","url","last_modified","format"]}
            try:
                raw,actual=get(r["url"]);rr["sha256"]=sha(raw);rr["url"]=actual
                rows=list(csv.DictReader(io.StringIO(dec(raw))));rr["fields"]=list(rows[0]) if rows else []
                # Public main office only; no contacts or other private records.
                rr["rows"]=[{k:v for k,v in row.items() if re.search("名|住所|所在地|緯度|経度|latitude|longitude|lat|lon|備考|分類|ID",k,re.I) and not re.search("電話|メール|担当|個人",k)} for row in rows if any("久留米市役所" in str(v) or str(v) in ("本庁舎","市役所（本庁舎）") for v in row.values())]
            except Exception as e:rr["error"]=str(e)
            rec["resources"].append(rr)
        res.append(rec)
    return {"count":j["result"]["count"],"packages":res}
capture("Kurume official CKAN office catalogue",api,bodik)
# Source discovery only: HTML download route and terms. Do not transfer the private
# provider's office coordinates into this repository or use their Google-derived rows.
def asti(b):
    t=dec(b)
    return {"downloadLinks":[x for x in re.findall(r'(?:href|action|src)\s*=\s*["\']([^"\']+)["\']',t,re.I) if re.search(r"localgov|\.zip|download|\.js",x,re.I)][:60],"relevantHTML":[x.strip()[:500] for x in t.splitlines() if re.search(r'localgov|\.zip|ダウンロード|download',x,re.I)][:35],"decision":"source discovery; redistribution and underlying source rights not yet verified"}
capture("ASTI 2026 nationwide source terms discovery","https://amano-tec.com/data/localgovernments.html",asti)
out["notes"]=["All data in this review is candidate evidence only; no change to verified master.","Source retrieval failure, empty rows, current address mismatch and unconfirmed CRS or rights remain hold.","ASTI source discovery only; no private dataset coordinates stored."]
(R/"supplement-review3-source-results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
