"""Research-only queue. Never reads or edits canonical Sheets or game publication."""
import datetime as dt, hashlib, json, math, os, pathlib, re, shutil, sys, time
import dictionary as dic
ROOT=pathlib.Path("geo-support")
REQUESTS=ROOT/"requests"
RESULTS=ROOT/"results"
TERMINAL={"research_reference_only","rejected","invalid_request"}
VERSION="GEO-QUEUE-20261203-v2"
ATTR=[
 {"source":"国土交通省「位置参照情報」を加工","url":"https://nlftp.mlit.go.jp/cgi-bin/isj/dls/_choose_method.cgi"},
 {"source":"国土地理院「電子国土基本図住居表示住所」を加工","url":"https://www.gsi.go.jp/kihonjohochousa/jukyo_jusho.html"},
 {"source":"Geolonia Inc.「Geolonia 住所データ」を加工","url":"https://geolonia.github.io/japanese-addresses/"},
 {"source":"「アドレス・ベース・レジストリ」を加工","url":"https://www.digital.go.jp/policies/base_registry_address"},
 {"source":"「登記所備付地図データ」をデジタル庁が加工したデータを再加工","url":"https://front.geospatial.jp/moj-chizu-xml-readme/"}]
def sha(d):return hashlib.sha256(json.dumps(d,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()).hexdigest()
def validate(d,stem):
    if not isinstance(d,dict):return "request must be an object"
    if not re.fullmatch(r"GEO-[A-Za-z0-9_-]{1,90}",stem) or d.get("request_id")!=stem:return "invalid ID or filename mismatch"
    dept=d.get("department")
    if dept not in {"sengoku","bakumatsu","region","test"}:return "department not allowed"
    roles={"sengoku":{"A","B"},"bakumatsu":{"alpha","beta"},"region":{"A","N","review"},"test":{"test"}}
    if d.get("role") not in roles[dept]:return "role invalid"
    if d.get("public_address_confirmed") is not True:return "nonpublic or unconfirmed address prohibited"
    for k,maxlen in [("site_id",150),("site_version",80),("address",180),("expected_pref",20),("expected_city",50),("source_url",1200)]:
        v=d.get(k)
        if not isinstance(v,str) or not v.strip() or len(v)>maxlen or any(ord(c)<32 for c in v):return "invalid "+k
    if not d["source_url"].startswith("https://"):return "published source URL required"
    if not isinstance(d.get("municipality_code"),str) or not re.fullmatch(r"\d{5}",d["municipality_code"]):return "five digit municipality code required"
    if dept!="test" and d.get("test_control"):return "test controls restricted"
    return None
def pending():
    result=[];conflicts=[]
    for p in sorted(REQUESTS.glob("*.json")):
        try:d=json.loads(p.read_text(encoding="utf-8"));h=sha(d)
        except Exception:
            h=hashlib.sha256(p.read_bytes()).hexdigest();d=None
        dst=RESULTS/(p.stem+".json")
        old=json.loads(dst.read_text(encoding="utf-8")) if dst.exists() else None
        if old:
            if old.get("request_sha256")!=h:
                cp=ROOT/"conflicts"/p.stem/(h+".json")
                recorded=json.loads(cp.read_text(encoding="utf-8")) if cp.exists() else {}
                if recorded.get("request_sha256")!=h or recorded.get("existing_request_sha256")!=old.get("request_sha256"):
                    conflicts.append((p.stem,h,old.get("request_sha256")))
                continue
            if old.get("status") in TERMINAL:continue
        result.append((p.stem,d,h,dst))
    return result,conflicts
def stamp(stem,h):
    return {"request_id":stem,"request_sha256":h,"queue_version":VERSION,"processed_at_utc":dic.now(),"run_id":dic.run_id(),"engine":"jageocoder 2.2.1.1","dictionary_date":"2026-04-17","dictionary_sha256":dic.SHA,"dictionary_url":dic.URL,"license_readme_sha256":dic.README_SHA,"terms_url":dic.TERMS,"attribution":ATTR,"latitude":None,"longitude":None,"address_match_level":None,"coordinates_level":None,"approved":False,"pin_decision":None,"status":"infrastructure_failure"}
def bounded(lat,lon):
    return all(isinstance(x,(int,float)) and math.isfinite(x) for x in (lat,lon)) and 20<=lat<=46 and 122<=lon<=154
def gate(d,result,original):
    matched=result.get("matched") or ""
    cand=result.get("candidates") or []
    c=cand[0] if len(cand)==1 else {}
    full=c.get("fullname") or []
    reason=None
    if not matched.strip():reason="empty_match"
    elif not d["address"].startswith(matched):reason="match_not_exact_input_prefix"
    elif len(cand)!=1:reason="no_unique_candidate"
    elif d.get("test_control")=="negative":reason="negative_control"
    elif not full or full[0]!=d["expected_pref"] or d["expected_city"] not in full[:4]:reason="municipality_name_mismatch"
    elif not original:reason="original_record_unavailable"
    elif original.get("city_code")!=d["municipality_code"]:reason="municipality_code_mismatch"
    elif not isinstance(c.get("level"),int) or c["level"]<5:reason="coarse_address_match"
    elif not bounded(c.get("y"),c.get("x")):reason="invalid_coordinate"
    elif not bounded(original.get("y"),original.get("x")):reason="original_record_has_no_coordinate"
    elif original["y"]!=c["y"] or original["x"]!=c["x"]:reason="returned_coordinate_differs_from_original_record"
    elif original.get("level")!=c.get("level"):reason="original_level_mismatch"
    out={"matched":matched,"unmatched_address":d["address"][len(matched):] if d["address"].startswith(matched) else None,"candidate_count":len(cand),"address_match_level":c.get("level"),"coordinate_origin_level":original.get("level") if original else None,"coordinate_origin_verified":False}
    if reason:out.update(status="rejected",failure_reason=reason)
    else:
        out.update(status="research_reference_only",failure_reason="unmatched_suffix_requires_review" if out["unmatched_address"] else "address_reference_only; site_identity_and_actual_precision_require_independent_review",latitude=c["y"],longitude=c["x"],normalized_address="".join(full),coordinate_origin_verified=True,actual_municipality_code=original["city_code"],candidate_id=c.get("id"),source_priority=original.get("priority"),source_dataset=original.get("dataset"),source_note=original.get("note"),datum_status="source_specific_confirmation_required",location_kind="address_reference",precision_candidate="approximate")
    return out
def get_original(jageocoder,c):
    if not c:return None
    tree=jageocoder.get_module_tree()
    node=tree.get_node_by_id(c["id"])
    datasets=tree.datasets
    if callable(datasets):datasets=datasets()
    source=None
    if isinstance(datasets,dict):
        source=datasets.get(node.priority,datasets.get(str(node.priority)))
    return {"x":node.x,"y":node.y,"level":node.level,"city_code":node.get_city_jiscode(),"priority":node.priority,"dataset":source,"note":node.note}
def lookup(jageocoder,address):
    # Preserve the longest textual match separately from a coordinate-bearing match.
    modes=[]
    for required in (False,True):
        jageocoder.set_search_config(require_coordinates=required,best_only=True)
        r=jageocoder.search(address)
        candidates=r.get("candidates") or []
        # Never save coordinates of rejected or unrelated candidates to a public result.
        pairs=[(c,get_original(jageocoder,c)) for c in candidates]
        modes.append((required,r,pairs))
    return modes
def choose(d,modes):
    attempts=[];acceptable=[]
    for required,r,pairs in modes:
        evaluated=[]
        for c,original in pairs:
            out=gate(d,{"matched":r.get("matched") or "","candidates":[c]},original)
            evaluated.append((out,c,original))
        if not pairs:
            evaluated=[(gate(d,r,None),{},None)]
        valid=[x[0] for x in evaluated if x[0]["status"]=="research_reference_only"]
        # Multiple truly valid candidates are ambiguous; do not select the nearest by guess.
        attempts.append({"require_coordinates":required,"matched":r.get("matched") or "","raw_candidate_count":len(pairs),"valid_candidate_count":len(valid),"candidate_checks":[{"id":c.get("id"),"level":c.get("level"),"municipality_code":orig.get("city_code") if orig else None,"reason":o["failure_reason"],"status":o["status"]} for o,c,orig in evaluated]})
        acceptable.extend(valid)
    if acceptable:
        longest=max(len(x["matched"]) for x in acceptable)
        best=[x for x in acceptable if len(x["matched"])==longest]
        ids={(x["candidate_id"],x["latitude"],x["longitude"]) for x in best}
        if len(ids)==1:
            o=best[0].copy()
            o["search_attempts"]=attempts
            o["text_match_longest"]=max((x["matched"] for x in attempts),key=len)
            o["text_match_unmatched_address"]=d["address"][len(o["text_match_longest"]):] if d["address"].startswith(o["text_match_longest"]) else None
            o["coordinate_match_shorter_than_text"]=len(o["matched"])<len(o["text_match_longest"])
            o["candidate_count"]=len(ids)
            return o
        reason="multiple_distinct_best_verified_candidates"
    else:
        reason="no_verified_coordinate_candidate"
    longest=max((x["matched"] for x in attempts),key=len,default="")
    return {"status":"rejected","failure_reason":reason,"matched":longest,"unmatched_address":d["address"][len(longest):] if d["address"].startswith(longest) else None,"candidate_count":max((x["raw_candidate_count"] for x in attempts),default=0),"coordinate_origin_verified":False,"search_attempts":attempts,"address_match_level":None,"coordinate_origin_level":None}
def write_result(dst,out):
    if dst.exists():
        old=json.loads(dst.read_text(encoding="utf-8"))
        # Retain evidence of previous infrastructure attempt, not overwrite terminal results.
        if old.get("request_sha256")!=out["request_sha256"] or old.get("status") in TERMINAL:raise RuntimeError("refuse result overwrite")
        dic.save(ROOT/"attempts"/dst.stem/(str(old.get("run_id","unknown"))+".json"),old)
    dic.save(dst,out)
def process():
    import jageocoder
    p,conflicts=pending()
    for stem,new,old in conflicts:
        dic.save(ROOT/"conflicts"/stem/(new+".json"),{"request_id":stem,"request_sha256":new,"existing_request_sha256":old,"status":"rejected_modified_request_id","approved":False,"reason":"create a new request ID; original result preserved"})
    m={"run_id":dic.run_id(),"queue_version":VERSION,"pending":len(p),"conflicts":len(conflicts),"started_at":dic.now(),"status":"started"}
    todo=[]
    for stem,d,h,dst in p:
        reason=validate(d,stem)
        if reason:
            out=stamp(stem,h);out.update(status="invalid_request",failure_reason=reason)
            write_result(dst,out)
        else:todo.append((stem,d,h,dst))
    if not todo:
        m.update(status="complete",lookup_count=0,results=[])
        dic.metric("queue",m);return
    if len(todo)>100:raise ValueError("more than 100 pending valid requests; split into bounded batches")
    t=time.monotonic()
    jageocoder.install_dictionary(str(dic.ZIP),db_dir=str(dic.DB),skip_confirmation=True)
    if hashlib.sha256((dic.DB/"README.md").read_bytes()).hexdigest()!=dic.README_SHA:raise ValueError("installed README hash mismatch")
    jageocoder.init(db_dir=str(dic.DB),mode="r",best_only=True,require_coordinates=False)
    m["install_init_seconds"]=round(time.monotonic()-t,3)
    tree=jageocoder.get_module_tree()
    datasets=tree.datasets
    if callable(datasets):datasets=datasets()
    m["dictionary_datasets"]=datasets
    memo={};done=[]
    for stem,d,h,dst in todo:
        out=stamp(stem,h)
        # Only validated public research addresses are echoed into the result.
        out["request"]={k:d[k] for k in ("request_id","department","role","site_id","site_version","address","municipality_code","expected_pref","expected_city","source_url")}
        t=time.monotonic()
        try:
            key=d["address"]
            reused=key in memo
            if not reused:
                memo[key]=lookup(jageocoder,key)
            out.update(choose(d,memo[key]))
            out["reused_in_run"]=reused
        except Exception as e:
            out.update(status="infrastructure_failure",failure_reason=type(e).__name__+": "+str(e)[:300])
        out["elapsed_ms"]=round((time.monotonic()-t)*1000,3)
        write_result(dst,out)
        done.append({k:out.get(k) for k in ("request_id","status","failure_reason","address_match_level","actual_municipality_code","coordinate_origin_verified","source_priority","reused_in_run")})
    m.update(status="complete",lookup_count=len(memo),results=done)
    dic.metric("queue",m)
    print(json.dumps(m,ensure_ascii=False))
    if any(x["status"]=="infrastructure_failure" for x in done):raise SystemExit(2)
def failure():
    # Failed setup never fabricates a point; retry the same immutable request later.
    p,_=pending()
    for stem,d,h,dst in p:
        out=stamp(stem,h)
        reason=validate(d,stem)
        if reason:out.update(status="invalid_request",failure_reason=reason)
        else:out.update(status="infrastructure_failure",failure_reason="setup or execution failed; see run evidence; immutable ID can be retried")
        write_result(dst,out)
def verify_fixtures():
    outcomes={}
    for p in REQUESTS.glob("GEO-TEST2-*.json"):
        d=json.loads(p.read_text());dst=RESULTS/(p.stem+".json")
        if not dst.exists():continue
        r=json.loads(dst.read_text());outcomes[p.stem]=r
    if not outcomes:return
    if len(outcomes)!=7:raise RuntimeError("incomplete v2 fixtures")
    y=outcomes["GEO-TEST2-YOSHINOBU"];dup=outcomes["GEO-TEST2-YOSHINOBU-DUP"]
    neg=outcomes["GEO-TEST2-NEGATIVE"];wrong=outcomes["GEO-TEST2-WRONG-CITY"];suffix=outcomes["GEO-TEST2-SUFFIX"]
    u=outcomes["GEO-TEST2-UNSHOJI"];sec=outcomes["GEO-TEST2-SEKIGAHARA"]
    tests={"all_have_no_approval":all(not x["approved"] and x["pin_decision"] is None for x in outcomes.values()),"valid_yoshinobu":y["status"]=="research_reference_only","valid_unshoji":u["status"]=="research_reference_only","sekigahara_partial_or_rejected":sec["status"] in ("research_reference_only","rejected"),"duplicate_equal":y["latitude"]==dup["latitude"] and y["longitude"]==dup["longitude"] and y["status"]==dup["status"],"duplicate_reused":bool(y.get("reused_in_run") or dup.get("reused_in_run")),"empty_match_rejected":neg["status"]=="rejected" and neg["latitude"] is None,"wrong_municipality_rejected":wrong["status"]=="rejected" and wrong["latitude"] is None,"unmatched_preserved":bool(suffix["unmatched_address"]),"original_coordinates_verified":all(x.get("coordinate_origin_verified") is True for x in outcomes.values() if x["status"]=="research_reference_only")}
    dic.metric("fixture-check",{"checks":tests,"pass":all(tests.values()),"count":len(outcomes)})
    if not all(tests.values()):raise SystemExit(2)
def selftest():
    d={"request_id":"GEO-TEST-X","department":"test","role":"test","site_id":"X","site_version":"test","address":"東京都台東区谷中7-2","municipality_code":"13106","expected_pref":"東京都","expected_city":"台東区","source_url":"https://example.org/","public_address_confirmed":True}
    assert validate(d,d["request_id"]) is None
    assert validate({**d,"public_address_confirmed":False},d["request_id"])
    c={"level":7,"x":139.77,"y":35.72,"fullname":["東京都","台東区","谷中","七丁目","2番"],"id":1}
    orig={"level":7,"x":139.77,"y":35.72,"city_code":"13106","priority":3,"dataset":{"title":"test"}}
    r={"matched":d["address"],"candidates":[c]}
    assert gate(d,r,orig)["status"]=="research_reference_only"
    assert gate(d,{**r,"matched":""},orig)["failure_reason"]=="empty_match"
    assert gate(d,r,{**orig,"city_code":"13101"})["failure_reason"]=="municipality_code_mismatch"
    assert gate(d,r,{**orig,"x":999})["failure_reason"]=="original_record_has_no_coordinate"
    assert gate(d,r,{**orig,"x":139.78})["failure_reason"]=="returned_coordinate_differs_from_original_record"
    assert gate(d,{**r,"candidates":[c,c]},orig)["failure_reason"]=="no_unique_candidate"
    assert gate({**d,"address":d["address"]+" 追加"},r,orig)["unmatched_address"]==" 追加"
    print("8 local gate tests passed")
if __name__=="__main__":
    mode=sys.argv[1]
    if mode=="count":
        p,c=pending()
        dic.metric("preflight",{"run_id":dic.run_id(),"pending":len(p),"unrecorded_conflicts":len(c),"pending_ids":[x[0] for x in p],"conflict_ids":[x[0] for x in c]})
        dic.output("pending",str(len(p)+len(c)));print("pending",len(p),"conflicts",len(c))
    else:{"run":process,"failure":failure,"fixtures":verify_fixtures,"selftest":selftest}[mode]()
