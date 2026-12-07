"""Review5: re-read official prefecture originals, preserve exact address identity.
A current 2026 GSI named office feature is required later; a HTTP modification
date alone is not evidence of a current office. No address centroids used.
"""
import re,unicodedata,urllib.request,hashlib,json,datetime
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup
from urllib.parse import urlparse
R=Path("geo-municipal-review")
N=json.loads((R/"national-office-master.json").read_text())
L=json.loads((R/"review4-prefecture-links.json").read_text())
assert N["version"]=="20261207-review4"
kanji={"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"〇":0,"零":0}
def number(m):
    s=m.group(1)
    if "十" in s:
        a,b=s.split("十");n=(kanji.get(a,1) if a else 1)*10+(kanji.get(b,0) if b else 0)
    else:n=int("".join(str(kanji[x]) for x in s))
    return str(n)+m.group(2)
def norm(s):
    s=unicodedata.normalize("NFKC",str(s));s=re.sub(r"[\s　]","",s)
    s=re.sub(r"([一二三四五六七八九十〇零]+)(丁目|番地|番|号)",number,s)
    s=re.sub("[‐‑‒–—―−－]","-",s)
    s=re.sub(r"丁目|番地の|番地|番(?=[0-9]|$)|号$","-",s)
    s=re.sub(r"大字|字(?=[^\d])","",s);s=re.sub("-+","-",s)
    return s.strip("-")
def address_variants(s,name):
    s=unicodedata.normalize("NFKC",s)
    s=re.sub(r"〒?\s*\d{3}[-－]\d{4}\s*","",s)
    s=re.sub(r"^(所在地|住所|本庁所在地|役場所在地|市役所所在地)[：:]","",s)
    a=norm(s);nn=norm(name)
    i=a.find(nn)
    if i>=0:return {a[i:]}
    # If the separate cell explicitly identifies the municipality, permit
    # address cells that omit the municipality name. Never substring-match a number.
    if len(a)>=3 and re.search(r"\d",a) and not re.search(r"電話|FAX|https?[:/]|庁舎|役所|役場",a,re.I) and not re.match(r"^\d",a):
        return {nn+a}
    return set()
def table_rows(soup):
    out=[]
    for ti,t in enumerate(soup.find_all("table"),1):
        for ri,tr in enumerate(t.find_all("tr"),1):
            cells=[" ".join(c.stripped_strings) for c in tr.find_all(["th","td"],recursive=False)]
            if len(cells)>=2:out.append((ti,ri,cells))
    return out
def get(u):
    req=urllib.request.Request(u,headers={"User-Agent":"NihonKenfuroku public municipal office verification/1.0"})
    with urllib.request.urlopen(req,timeout=30) as f:return f.read(),f.geturl(),f.headers.get("Last-Modified")
def inspect(item):
    code=item["code"];u=item["url"];out={"prefectureCode":code,"prefecture":item["pref"],"url":u,"matches":[],"held":[]}
    try:
        raw,final,lm=get(u);host=urlparse(final).hostname or ""
        if not (re.search(r"(?:^|\.)pref\.[a-z]+\.(?:lg\.jp|jp)$",host) or host.endswith(".metro.tokyo.lg.jp")):raise ValueError("nonofficial host")
        soup=BeautifulSoup(raw,"html.parser");title=soup.title.get_text(" ",strip=True) if soup.title else ""
        out.update({"url":final,"sha256":hashlib.sha256(raw).hexdigest(),"lastModified":lm,"title":title})
        ds=[]
        for node in soup.find_all(["time","p","span","div"]):
            t=" ".join(node.stripped_strings);t=unicodedata.normalize("NFKC",t)
            if len(t)>100 or not re.search(r"更新日|最終更新|掲載日|公開日|更新年月日|現在",t):continue
            for pat,era in [(r"(20\d{2})[年/.-]\s*(\d{1,2})[月/.-]\s*(\d{1,2})",False),(r"令和\s*([元0-9]+)年\s*([0-9]+)月\s*([0-9]+)日",True)]:
                m=re.search(pat,t)
                if m:
                    try:
                        y,mo,d=m.groups();date=datetime.date(2018+(1 if y=="元" else int(y)) if era else int(y),int(mo),int(d)).isoformat()
                        if "2025-01-01"<=date<="2026-12-07":ds.append((date,t[:100]))
                    except ValueError:pass
        out["dateEvidence"]=sorted(set(ds),reverse=True)[:5]
        trs=table_rows(soup);out["rowCount"]=len(trs)
        # Evidence of table extraction structure only, not unrelated contact data.
        out["tableSamples"]=[{"table":t,"row":i,"cellCount":len(c),"firstCell":c[0][:80]} for t,i,c in trs[:3]]
        for r in N["rows"]:
            if r["code"][:2]!=code or r["status"]!="hold" or r["structuralStatus"]!="unique-structural" or r.get("officialEvidence") or r.get("supplementReview"):continue
            cs=[x for x in r["officeChecks"] if x["insideBoundary"] and x["nameClassMatch"]]
            if len(cs)!=1:continue
            c=cs[0];n=r["name"];nn=norm(n);a=address_variants(c["address"],n)
            if not a:continue
            allowed={nn,norm(c["facility"]),norm(n+"役所"),norm(n+"役場")}
            # The exact name can also be followed by a reading in parentheses,
            # or by a separate 5/6-digit municipal code within the same name cell.
            eligible=[]
            for ti,ri,cells in trs:
                def matches_name(v):
                    v=unicodedata.normalize("NFKC",v).strip()
                    v=re.sub(r"\([ぁ-んァ-ヶー\s]+\)$","",v).strip()
                    v=re.sub(r"^(?:\d{5,6})\s+","",v)
                    v=re.sub(r"\s+\d{5,6}$","",v)
                    return norm(v) in allowed
                names=[v for v in cells if matches_name(v)]
                if not names:continue
                same=[v for v in cells if address_variants(v,n)&a]
                if same:
                    eligible.append({"code":r["code"],"name":n,"facility":c["facility"],"p05Address":c["address"],"address":same[0],"nameCell":names[0],"table":ti,"tableRow":ri,"p05SourceFile":c["sourceFile"]})
            if len(eligible)==1:out["matches"].append(eligible[0])
            elif len(eligible)>1:
                out["held"].append({"code":r["code"],"name":n,"reason":"multiple exact table rows; retain hold"})
        out["matchedCount"]=len(out["matches"])
    except Exception as e:out["error"]=str(e)
    return out
with ThreadPoolExecutor(max_workers=4) as ex:results=list(ex.map(inspect,L["entries"]))
out={"schema":"GEO-MUNICIPAL-PREFECTURE-BULK-REVIEW5-v1","baseVersion":N["version"],"checkedAt":"2026-12-07","rule":"Direct original official table; exact municipality name or office name in same row and normalized full address, no fuzzy number matches. Missing explicit recent page date requires recent GSI evidence before adoption. HTTP Last-Modified alone never sufficient.","results":results}
(R/"review5-prefecture-address-matches.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("REVIEW5_ADDRESS_MATCHES",json.dumps([{"code":r["prefectureCode"],"count":len(r["matches"]),"date":bool(r.get("dateEvidence")),"error":r.get("error")} for r in results],ensure_ascii=False))
