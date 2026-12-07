"""Build isolated candidate from fixed 99-file production allowlist; no deployment."""
import hashlib,json,pathlib,subprocess
P=pathlib.Path
base="da7bf11f49c3bf1a938794c7c2b102d1fb2d6a08"
paths={"index.html","municipal-representative-pins.js","municipal-representative-pins.css"}
lock=P("docs/rights-recovery/20261207-pages-allowlist-lock.json")
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(lock.read_bytes())=="45278ff7d492c630f9e5513b1a4f50e2515da0cd5c1da91cf416722a49c87a6d"
m=json.loads(lock.read_bytes());assert len(m["files"])==99
stage=P(".ui-pin-priority-stage");stage.mkdir()
proof=P(".ui-pin-priority-proof");proof.mkdir()
changed=[]
for x in m["files"]:
 p=x["path"];b=P(p).read_bytes();before=subprocess.check_output(["git","show",base+":"+p])
 assert sha(before)==x["sha256"],"fixed production mismatch "+p
 if p in paths:
  assert b!=before
  changed.append({"path":p,"beforeSHA256":x["sha256"],"afterSHA256":sha(b),"bytes":len(b)})
  x.update(sha256=sha(b),bytes=len(b))
 else:assert b==before,"unapproved content difference "+p
 dst=stage/p;dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes(b)
assert len(changed)==3 and len(list(p for p in stage.rglob("*") if p.is_file()))==99
assert all(not (stage/p).exists() for p in m["excluded"])
out={"schema":"UI-PIN-PRIORITY-20261208-v1","baseMain":base,"candidateCommit":subprocess.check_output(["git","rev-parse","HEAD"]).decode().strip(),"files":m["files"],"excluded":m["excluded"],"required":m["required"],"changed":changed,"permissionToPublish":False,"dataFilesChanged":0}
(proof/"candidate-lock.json").write_text(json.dumps(out,indent=2,ensure_ascii=False)+"\n")
print("PIN_STAGE_PASS: 3 UI-only changes; 96 unchanged files; 99 exact files; 21 excluded; no deploy")
