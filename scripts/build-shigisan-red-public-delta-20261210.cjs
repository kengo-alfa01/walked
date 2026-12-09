'use strict';
// Public-output delta only; no private approval input or authority to deploy.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const gitBlob=x=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(x)+'\0').update(x).digest('hex');
const rd=f=>fs.readFileSync(f,'utf8'),eq=(x,y)=>a.deepEqual(x,y),one=(s,x,y)=>{eq(s.split(x).length,2);return s.replace(x,y)};
const old='sengoku/v2/approved-c-20261207-rights-recovery-95.json',target='sengoku/v2/approved-c-20261209-shigisan-red-95.json',oldVersion='v2-approved-c-20261207-rights-recovery-95',version='v2-approved-c-20261209-shigisan-red-95',id='sg2site-a-junkei-shigisan-20261112';
const baseLock=rd('docs/release-prep/20261208-ui-pin-priority-allowlist-lock.json'),lock=rd('docs/release-prep/20261210-shigisan-red-allowlist.json');
eq(sha(baseLock),'48cc55162625c8ba2b5c81b31dc84ac0952353051304705950203f6f4328b901');eq(sha(lock),'3f79e067dff5ff6dbf84c72c6efaf495fab04512d0dac6eb25959bbbdc4c37c0');
const before=JSON.parse(baseLock),after=JSON.parse(lock);
eq(before.files.length,99);eq(after.files.length,99);eq(after.excluded.length,22);
for(const f of before.files){let b=fs.readFileSync(f.path);eq(b.length,f.bytes);eq(sha(b),f.sha256);}
const oldRaw=rd(old),doc=JSON.parse(oldRaw);eq(doc.version,oldVersion);eq(gitBlob(oldRaw),'d57b7573771b4692abfc0f60bb13c5bb8e8c5110');
const site=JSON.parse(rd('docs/release-prep/20261210-shigisan-red-public-site-delta.json'));
eq(sha(JSON.stringify(site)),'be82af7c51f72543460d19482cade0e02eb01915176ff12366e5d5113de8737d');eq(site.siteId,id);eq(site.approval.sheetRow,4925);eq(site.approval.version,'v5');eq(site.pinReview.accessStatus,'red');
const ix=doc.sites.findIndex(x=>x.siteId===id),prev=doc.sites[ix];a.ok(ix>=0);eq(prev.approval.sheetRow,3575);for(const k of ['point','personIds','approvedPersonIds','pinPersonIds','municipalityCodes','description','publicPin'])eq(prev[k],site[k]);eq(doc.relations.filter(x=>x.siteId===id).length,4);eq(site.personIds.length,2);
doc.sites[ix]=site;doc.version=version;
const logical=sha(JSON.stringify(doc)),cat=JSON.stringify(doc,null,2)+'\n';eq(logical,'7a06535ad036e5c5e2648a9ce34e9fbeba31190252637c723c2bc953e93a5552');eq(gitBlob(cat),'ccf27d77676f1fb74f9d86658e4cfcf0bf6fed5c');
let core=one(rd('sengoku-v2-core.js'),'  const isSomaVersion=v=>v===NORMAL_SOMA_VERSION||v===RIGHTS_VERSION;','  const FINITE_PRIORITY_VERSION='+JSON.stringify(version)+';\n  const isRightsVersion=v=>v===RIGHTS_VERSION||v===FINITE_PRIORITY_VERSION;\n  const isSomaVersion=v=>v===NORMAL_SOMA_VERSION||isRightsVersion(v);');
core=core.replaceAll('doc.version===RIGHTS_VERSION','isRightsVersion(doc.version)');
core=one(core,'?Object.freeze({"sg2site-a-ujiteru-hachioji-20261113":','?Object.freeze({...(doc.version===FINITE_PRIORITY_VERSION?'+JSON.stringify({[id]:[4925,378,site.point[0],site.point[1],'red','2026-12-08','v5']})+':{}),"sg2site-a-ujiteru-hachioji-20261113":');
core=one(core,'      uniqueApproval(s.approval);','      if(doc.version===FINITE_PRIORITY_VERSION&&s.siteId==='+JSON.stringify(id)+')check(sha256(JSON.stringify(s))==='+JSON.stringify(sha(JSON.stringify(site)))+",'優先ロット固定史跡・承認不一致');\n      uniqueApproval(s.approval);");
const i0=rd('index.html'),re=/const geoPrecisionManifest=(\{[^\n]+\});/,geo=JSON.parse(re.exec(i0)[1]);geo.catalogVersion=version;geo.catalogSHA256=logical;
const rep=JSON.parse(rd('data/municipal-representative-release.json'));rep.catalogVersion=version;rep.catalogSHA256=logical;const repText=JSON.stringify(rep,null,2)+'\n';
let index=i0.replace(re,'const geoPrecisionManifest='+JSON.stringify(geo)+';');
index=index.replace(/const geoPrecisionManifestSHA="[a-f0-9]{64}";/,'const geoPrecisionManifestSHA='+JSON.stringify(sha(JSON.stringify(geo)))+';');
index=index.replace(/const municipalRepRelease=(\{[^\n]+\});/,(m,p)=>{const r=JSON.parse(p);r.catalogSHA256=logical;r.manifestSHA256=sha(repText);return'const municipalRepRelease='+JSON.stringify(r)+';'});
index=one(index,"fetch('./"+old+"'","fetch('./"+target+"'");
index=one(index,'doc.version!=="'+oldVersion+'"||PublicationRuntime.sha256(JSON.stringify(doc))!=="f1beeb8e4ffa65f1e4fa484de037b99bc4b4bef893476ae1e793da3cf1e8ddce"','doc.version!=="'+version+'"||PublicationRuntime.sha256(JSON.stringify(doc))!=="'+logical+'"');
index=one(index,'sengoku-v2-core.js?v=rights20261207-1','sengoku-v2-core.js?v=shigisan20261209-1');
const csv=t=>t.map(row=>row.map(v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(',')).join('\n')+'\n';
const rows=[],seen=new Set();const add=(k,i,n,p,owners,pin)=>{a.ok(p.user==='公開OK'&&p.sourceMatch==='一致'&&p.sheetRow&&p.version&&p.sha256);const key=k+'|'+i;a.ok(!seen.has(key));seen.add(key);rows.push([k,i,n,p.sheetRow,p.version,p.sha256,(Array.isArray(owners)?owners:[owners]).filter(Boolean).join(';'),pin?1:0,version]);};
for(const p of doc.people){add('人物紹介',p.personId,p.name,p.introduction.approval,p.personId,false);if(p.story)add('完成版ストーリー',p.personId,p.name,p.story.approval,p.personId,false);}
for(const h of doc.histories)add('経歴',h.historyId,h.title,h.approval,h.personId,false);
for(const s of doc.sites)add('史跡',s.siteId,s.name,s.approval,s.personIds,s.publicPin);
eq(rows.length,2495);
const rec=csv([['kind','content_id','name','approval_row','approval_version','approval_sha256','person_ids','public_pin','release_version'],...rows]),status=csv([['release_version','source_path','source_blob_sha','people','histories','sites','published_pins','ledger_rows'],[version,target,gitBlob(cat),doc.people.length,doc.histories.length,doc.sites.length,doc.sites.filter(s=>s.publicPin).length,rows.length]]);
const changes={[target]:cat,'sengoku-v2-core.js':core,'index.html':index,'data/municipal-representative-release.json':repText,'data/c-release/records.csv':rec,'data/c-release/status.csv':status};
eq(Object.keys(changes).length,6);
for(const f of after.files){const b=Object.hasOwn(changes,f.path)?Buffer.from(changes[f.path]):fs.readFileSync(f.path);eq(b.length,f.bytes);eq(sha(b),f.sha256);}
for(const [f,content] of Object.entries(changes)){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,content);}
fs.unlinkSync(old);
console.log('PUBLIC_OUTPUT_REBUILD_PASS approved output 6; entire 99 SHA/size; 93 unchanged; old catalog excluded; 2495 rows; no authority');
