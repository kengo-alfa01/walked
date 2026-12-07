"""Review4-bulk: compare original prefectural public office tables with validated P05.
Only strictly same office and address in a recently dated official table. No inferred points.
"""
import re,unicodedata,urllib.request,hashlib,json,datetime,collections
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup
R=Path("geo-municipal-review")
N=json.loads((R/"national-office-master.json").read_text());L=json.loads((R/"review4-prefecture-links.json").read_text())
def get(u):
    req=urllib.request.Request(u,headers={"User-Agent":"NihonKenfuroku public municipal office source verification/1.0"})
    with urllib.request.urlopen(req,timeout=30) as f:return f.read(),f.geturl(),f.headers.get("Last-Modified")
kanji={"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"〇":0,"零":0}
def num(m):
    s=m.group(1);n=0
    if "十" in s:
        a,b=s.split("十");n=(kanji.get(a,1) if a else 1)*10+(kanji.get(b,0) if b else 0)
    else:n=int("".join(str(kanji[x]) for x in s))
    return str(n)+m.group(2)
def norm(s):
    s=unicodedata.normalize("NFKC",str(s))
    s=re.sub(r"[\s　]","",s)
    s=re.sub(r"([一二三四五六七八九十〇零]+)(丁目|番地|番|号)",num,s)
    s=re.sub("[‐‑‒–—―−－ー]","-",s)
    s=re.sub(r"丁目|番地の|番地|番|号","-",s)
    s=re.sub(r"大字|字(?=[^\d])","",s)
    s=re.sub("-+","-",s)
    return s.strip("-")
def addr(s,name):
    a=norm(s);nn=norm(name);i=a.find(nn)
    if i>=0:a=a[i:]
    return a
def date_candidates(soup):
    candidates=[]
    # Explicit page publication/update date in headings and metadata, not dates
    # embedded in unrelated rows or copyright notice.
    for node in soup.find_all(["time","p","span","div"]):
        t=" ".join(node.stripped_strings)
        if len(t)>100 or not re.search(r"更新日|最終更新|掲載日|公開日|更新年月日|現在",t):continue
        m=re.search(r"(20\d{2})[年/.-]\s*(\d{1,2})[月/.-]\s*(\d{1,2})",t)
        if m:
            try:candidates.append((datetime.date(*map(int,m.groups())).isoformat(),t[:100]))
            except:pass
        m=re.search(r"令和\s*([元0-9０-９]+)年\s*([0-9０-９]+)月\s*([0-9０-９]+)日",t)
        if m:
            try:
                y,mo,d=[unicodedata.normalize("NFKC",x) for x in m.groups()];candidates.append((datetime.date(2018+(1 if y=="元" else int(y)),int(mo),int(d)).isoformat(),t[:100]))
            except:pass
    for node in soup.find_all("meta"):
        key=(node.get("property") or node.get("name") or "").lower()
        if key in ["article:modified_time","article:published_time","last-modified","date","dcterms.modified","dcterms.date","dc.date"]:
            c=node.get("content","");m=re.match(r"(20\d{2})-(\d\d)-(\d\d)",c)
            if m:candidates.append((m.group(0),key+" "+c[:80]))
    return sorted(set(candidates),reverse=True)
def inspect(item):
    code=item["code"];u=item["url"];result={"prefecture":item["pref"],"prefectureCode":code,"url":u,"rows":[],"matches":[],"held":[]}
    try:
        raw,final,lm=get(u);result.update({"url":final,"sha256":hashlib.sha256(raw).hexdigest(),"lastModified":lm})
        # Use only official pref/metro domain, including original subdomains.
        from urllib.parse import urlparse
        host=urlparse(final).hostname or ""
        if not (re.search(r"(?:^|\.)pref\.[a-z]+\.(?:lg\.jp|jp)$",host) or host.endswith(".metro.tokyo.lg.jp")):raise ValueError("non-official redirect "+host)
        soup=BeautifulSoup(raw,"html.parser");title=soup.title.get_text(" ",strip=True) if soup.title else ""
        result["title"]=title
        ds=date_candidates(soup);result["dateEvidence"]=ds[:12]
        recent=[x for x in ds if "2025-01-01"<=x[0]<="2026-12-07"]
        result["acceptedDate"]=recent[0] if recent else None
        # Use table rows only. Never infer from unrelated footer/neighbor rows.
        trs=[]
        for tr in soup.find_all("tr"):
            cs=[" ".join(c.stripped_strings) for c in tr.find_all(["td","th"],recursive=False)]
            if len(cs)>=2:trs.append(cs)
        result["tableRowCount"]=len(trs)
        for r in N["rows"]:
            if r["code"][:2]!=code or r["status"]!="hold" or r["structuralStatus"]!="unique-structural" or r.get("officialEvidence") or r.get("supplementReview"):continue
            cand=[x for x in r["officeChecks"] if x["insideBoundary"] and x["nameClassMatch"]]
            if len(cand)!=1:continue
            c=cand[0];n=r["name"];a=addr(c["address"],n)
            if len(a)<len(norm(n))+3:continue
            eligible=[]
            for i,cells in enumerate(trs):
                # Name must be present as a full separate table cell or office name.
                # Prefer full municipality name to avoid same ward/city confusion.
                allowed={norm(n),norm(c["facility"]),norm(n+"役所"),norm(n+"役場")}
                found=any(norm(v) in allowed for v in cells)
                if not found:continue
                # Match a whole normalized cell to the exact address, optionally
                # prefixing postal code/pref/county. No substring number matching.
                same=[]
                for v in cells:
                    v=re.sub(r"〒?\s*\d{3}[-－]\d{4}\s*","",v)
                    k=addr(v,n)
                    if k==a:same.append(v)
                if same:eligible.append({"tableRow":i+1,"name":n,"address":same[0]})
            if len(eligible)==1:
                e=eligible[0];e.update({"code":r["code"],"p05Address":c["address"],"facility":c["facility"],"p05SourceFile":c["sourceFile"]})
                if recent:result["matches"].append(e)
                else:e["reason"]="公式ページの2025年以降の明示更新日未確認";result["held"].append(e)
            elif len(eligible)>1:result["held"].append({"code":r["code"],"name":n,"reason":"複数行一致・要確認"})
        result["matchedCount"]=len(result["matches"]);result["heldCount"]=len(result["held"])
    except Exception as e:result["error"]=str(e)
    return result
with ThreadPoolExecutor(max_workers=4) as ex:results=list(ex.map(inspect,L["entries"]))
out={"schema":"GEO-MUNICIPAL-PREFECTURE-BULK-REVIEW-v1","checkedAt":"2026-12-07","baseVersion":N["version"],"rule":"Only explicit 2025/2026 official page update evidence + exact current-name and address same-table-row + prior P05 structure pass. No new coordinates. Same-address post-2022 rebuild risk remains a qualification.", "results":results}
(R/"review4-prefecture-bulk-results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("GEO_PREF_REVIEW4",json.dumps([{"code":r["prefectureCode"],"date":r.get("acceptedDate"),"n":r.get("matchedCount"),"held":r.get("heldCount"),"err":r.get("error")} for r in results],ensure_ascii=False))
