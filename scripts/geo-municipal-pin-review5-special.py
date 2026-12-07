"""Review5 targeted official GIS research. Read only public official office data;
no promotion until current main-office identity, source licence and CRS are verified."""
import io,zipfile,hashlib,json,re,unicodedata,urllib.request,urllib.parse
from pathlib import Path
from pyproj import CRS,Transformer
import shapefile
from bs4 import BeautifulSoup
R=Path("geo-municipal-review")
def get(u):
    req=urllib.request.Request(u,headers={"User-Agent":"NihonKenfuroku public office research/1.0","Accept":"*/*"})
    with urllib.request.urlopen(req,timeout=25) as f:return f.read(),f.geturl(),f.headers.get("Last-Modified")
def norm(s):return re.sub(r"[\s　]","",unicodedata.normalize("NFKC",str(s)))
def parse_shapes(raw,match):
    z=zipfile.ZipFile(io.BytesIO(raw));res={"archiveNames":z.namelist()[:60],"layers":[],"matched":[]}
    # Handle nested ZIPs when publisher wraps individual layer archives.
    def examine(z,depth=0):
        names={n.lower():n for n in z.namelist()}
        for n in z.namelist():
            if n.lower().endswith(".zip") and depth<2:
                examine(zipfile.ZipFile(io.BytesIO(z.read(n))),depth+1)
            if not n.lower().endswith(".shp"):continue
            stem=n[:-4].lower();dbf=names.get(stem+".dbf");prj=names.get(stem+".prj")
            if not dbf:continue
            crs=CRS.from_wkt(z.read(prj).decode("utf-8-sig")) if prj else None
            tr=Transformer.from_crs(crs,4326,always_xy=True) if crs else None
            shx=names.get(stem+".shx");cpg=names.get(stem+".cpg")
            enc=z.read(cpg).decode().strip() if cpg else "cp932"
            if enc in ("932","ANSI 932"):enc="cp932"
            def reader(e):
                return shapefile.Reader(shp=io.BytesIO(z.read(n)),dbf=io.BytesIO(z.read(dbf)),shx=io.BytesIO(z.read(shx)) if shx else None,encoding=e)
            try:r=reader(enc);r.record(0)
            except UnicodeDecodeError:r=reader("utf8")
            res["layers"].append({"path":n,"crs":crs.to_string() if crs else None,"fields":[x[0] for x in r.fields[1:]],"count":len(r)})
            for sr in r.iterShapeRecords():
                d=sr.record.as_dict();public={k:str(v) for k,v in d.items() if not re.search(r"電話|FAX|メール|担当|個人|備考",k,re.I)}
                if not match(public):continue
                q=list(tr.transform(*sr.shape.points[0])) if tr and sr.shape.shapeType in (1,11,21) and len(sr.shape.points)==1 else None
                res["matched"].append({"path":n,"properties":public,"point":q,"shapeType":sr.shape.shapeType,"crs":crs.to_string() if crs else None})
    examine(z)
    return res
out={"schema":"GEO-MUNICIPAL-REVIEW5-SPECIAL-RESEARCH-v1","checkedAt":"2026-12-07","sources":[]}
# Exact official catalog from public dataset listing.
landing="https://www.open-data-portal.jp/opendata/id/dataset/administrative"
kar={"code":"41202","datasetPage":landing,"officePage":"https://www.city.karatsu.lg.jp/page/2190.html","address":"唐津市西城内1番1号","attempts":[]}
out["sources"].append(kar)
for root in ("https://www.open-data-portal.jp/opendata/api/3/action/package_show?id=administrative","https://www.open-data-portal.jp/opendata/id/api/3/action/package_show?id=administrative"):
    try:
        b,u,lm=get(root);j=json.loads(b);assert j["success"] and j["result"]["name"]=="administrative"
        p=j["result"];kar["catalog"]={k:p.get(k) for k in ("id","name","title","license_id","license_title","license_url","metadata_modified","notes")};kar["catalog"]["url"]=u;kar["catalog"]["sha256"]=hashlib.sha256(b).hexdigest();kar["catalog"]["resources"]=[{k:r.get(k) for k in ("id","name","url","format","last_modified","created")} for r in p.get("resources",[])]
        break
    except Exception as e:kar["attempts"].append({"url":root,"error":str(e)})
if "catalog" not in kar:
    try:
        b,u,lm=get(landing);s=BeautifulSoup(b,"html.parser");kar["htmlPage"]={"url":u,"sha256":hashlib.sha256(b).hexdigest(),"title":s.title.get_text(strip=True) if s.title else None}
        kar["htmlPage"]["downloadLinks"]=[{"title":a.get_text(" ",strip=True),"url":urllib.parse.urljoin(u,a.get("href",""))} for a in s.find_all("a",href=True) if re.search(r"download|\.zip$|\.shp$",a["href"],re.I)][:15]
    except Exception as e:kar["attempts"].append({"url":landing,"error":str(e)})
resources=kar.get("catalog",{}).get("resources",[])
if kar.get("catalog",{}).get("license_id") in ("cc-by","cc-by-4.0","cc-by-2.1-jp","cc-by-jp"):
    kar["downloads"]=[]
    for r in resources:
        if str(r.get("format","")).upper() not in ("SHP","ZIP") and ".zip" not in str(r.get("url","")).lower():continue
        x={"url":r["url"],"resource":r}
        try:
            b,u,lm=get(r["url"]);x.update({"url":u,"sha256":hashlib.sha256(b).hexdigest(),"lastModified":lm})
            x.update(parse_shapes(b,lambda d:any("唐津市役所" in v or v in ("本庁舎","本庁","唐津市本庁舎") for v in d.values())))
        except Exception as e:x["error"]=str(e)
        kar["downloads"].append(x)
# Examine city GIS archive structure; previous flat search found no named record.
asi={"code":"01204","sourcePage":"https://www.city.asahikawa.hokkaido.jp/700/735/755/756/d083431.html","url":"https://www.city.asahikawa.hokkaido.jp/700/735/755/756/d083431_d/fil/012041_GIS_010101.zip","licensePage":"https://www.city.asahikawa.hokkaido.jp/700/jouhouseisaku/jouhouseisaku004/d054760.html"}
try:
    b,u,lm=get(asi["url"]);asi.update({"url":u,"sha256":hashlib.sha256(b).hexdigest(),"lastModified":lm})
    asi.update(parse_shapes(b,lambda d:any("旭川市役所" in v or "総合庁舎" in v or "市庁舎" in v or "7条通9" in norm(v) or "七条通九" in v for v in d.values())))
except Exception as e:asi["error"]=str(e)
out["sources"].append(asi)
(R/"review5-special-official-gis-research.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("GEO_SPECIAL_REVIEW5",json.dumps(out,ensure_ascii=False)[:12000])
