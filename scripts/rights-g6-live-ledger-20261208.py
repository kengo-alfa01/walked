"""Read the actual current production catalogue and CSV, no write/deploy.
Export only audit rows and hashes; no coordinate fields or historical text."""
import csv, hashlib, io, json, pathlib, subprocess, urllib.request
ROOT=pathlib.Path(__file__).resolve().parent.parent
P=ROOT/".g6-proof";P.mkdir(exist_ok=True)
lock=json.loads((ROOT/"docs/rights-recovery/20261207-pages-allowlist-lock.json").read_text())
want={x["path"]:x for x in lock["files"]}
origin=lock["origin"]
def sha(b):return hashlib.sha256(b).hexdigest()
def get(f):
    with urllib.request.urlopen(urllib.request.Request(origin+f,headers={"Cache-Control":"no-cache","Accept-Encoding":"identity"}),timeout=60) as r:
        b=r.read()
    x=want[f]
    assert len(b)==x["bytes"] and sha(b)==x["sha256"],"live asset digest mismatch "+f
    assert b==(ROOT/f).read_bytes(),"checkout/live byte mismatch "+f
    return b
def rows(b):return list(csv.DictReader(io.StringIO(b.decode("utf-8"))))
status=rows(get("data/c-release/status.csv"))[0]
catalog_path=status["source_path"]
catalog=get(catalog_path);doc=json.loads(catalog)
assert status["source_blob_sha"]==hashlib.sha1(b"blob "+str(len(catalog)).encode()+b"\0"+catalog).hexdigest()
rec=rows(get("data/c-release/records.csv"))
assert len(rec)==2495 and len({(r["kind"],r["content_id"]) for r in rec})==2495
assert len(doc["people"])==95 and len(doc["histories"])==1699 and len(doc["sites"])==606 and len(doc["relations"])==931
assert sum(s["publicPin"] is True for s in doc["sites"])==554
assert not b"mapfan.com" in catalog.lower()
scope=json.loads((ROOT/"docs/rights-recovery/20261207-approved-position-scope.json").read_text())
ids={x["siteId"]:x for x in scope["targets"]}
sites={x["siteId"]:x for x in doc["sites"]}
hist={x["historyId"]:x for x in doc["histories"]}
key={(x["kind"],x["content_id"]):x for x in rec}
checks=[]
for id,t in ids.items():
    s=sites[id];r=key["史跡",id]
    assert s["publicPin"] is False and s["point"] is None and all(k not in s for k in ("pinReview","pinApproval","pinApprovalText","pinPersonIds","pinOwnerEvidence","pinPrecision","locationAccuracy"))
    assert r["approval_row"]==str(t["approval"]["sheetRow"]) and r["approval_version"]==t["approval"]["version"] and r["approval_sha256"]==s["approval"]["sha256"] and r["public_pin"]=="0"
    checks.append({"id":id,"row":int(r["approval_row"]),"version":r["approval_version"],"approvalSHA256":r["approval_sha256"],"none":True,"code":t["code"]})
m=json.loads((ROOT/"docs/rights-recovery/20261207-g4-six-links-candidate-manifest.json").read_text())
for t in m["removedDisplayLinks"]:
    h=hist[t["historyId"]];r=key["経歴",h["historyId"]]
    assert len(h["sourceUrls"])==t["retainedUrls"] and t["sourceId"] in h["sourceIds"] and r["approval_row"]==str(t["approvalRow"]) and r["approval_version"]==t["version"] and r["approval_sha256"]==h["approval"]["sha256"]
    checks.append({"id":h["historyId"],"row":int(r["approval_row"]),"version":r["approval_version"],"approvalSHA256":r["approval_sha256"],"retainedUrls":len(h["sourceUrls"])})
assert len(checks)==17 and sum(x.get("retainedUrls",0) for x in checks)==26
grey=json.loads(get("data/municipal-representative-release.json"))
assert len(grey["entries"])==47 and len({c for e in grey["entries"] for c in e["codes"]})==46
assert not {e["siteId"] for e in grey["entries"]}&set(scope["excludedGrey"])
points=get("geo-municipal-review/municipal-display-points.json")
# No old data catalogue or coordinates are retrieved.
out={"origin":origin,"catalogBlob":status["source_blob_sha"],"catalogSHA256":sha(catalog),"recordsSHA256":want["data/c-release/records.csv"]["sha256"],"statusSHA256":want["data/c-release/status.csv"]["sha256"],"status":status,"uniqueLedgerRecords":len(rec),"targetChecks":checks,"relations":len(doc["relations"]),"grey":47,"greyMunicipalities":46,"ordinary":554,"pointsSHA256":sha(points),"noDeploy":True}
(P/"live-ledger-proof.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
(P/"records-verified.csv").write_bytes((ROOT/"data/c-release/records.csv").read_bytes())
print("G6_LIVE_LEDGER_PASS: 2495 unique, 17 target rows, 11 none, 26 retained links; exact actual CSV/catalogue SHA; no coordinate export")
