'use strict';
// Owner-approved public output only; no private source input or execution right.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),gitBlob=x=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(x)+'\0').update(x).digest('hex');
const rd=p=>fs.readFileSync(p,'utf8');
function rebase(cat,index,core,rep,delta,sha,gitBlob){
 const need=(x,m)=>{if(!x)throw Error(m)},eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y),one=(s,x,y)=>{need(s.split(x).length===2,"anchor "+x.slice(0,65));return s.replace(x,y)};
 const oldV="v2-approved-c-20261209-shigisan-red-95",v="v2-approved-c-20261210-usui-geo-95",oldP="sengoku/v2/approved-c-20261209-shigisan-red-95.json",newP="sengoku/v2/approved-c-20261210-usui-geo-95.json",uid="sg2site-a-yoshihiro-usui-20261125";
 const doc=JSON.parse(cat),prev=doc.sites.find(x=>x.siteId===uid),site=delta.site;
 need(doc.version===oldV&&prev.approval.sheetRow===4513&&prev.approval.version==="v1"&&site.siteId===uid&&site.approval.sheetRow===4937&&site.approval.version==="v3"&&site.pinReview.accessStatus==="yellow"&&eq(prev.point,site.point)&&eq(prev.personIds,site.personIds)&&eq(prev.approvedPersonIds,site.approvedPersonIds)&&eq(prev.pinPersonIds,site.pinPersonIds)&&eq(prev.municipalityCodes,site.municipalityCodes)&&prev.description===site.description&&prev.publicPin===site.publicPin&&doc.relations.filter(x=>x.siteId===uid).length===1,"single-site scope");
 const sg=doc.sites.find(x=>x.siteId==="sg2site-a-junkei-shigisan-20261112");need(sg.approval.sheetRow===4925&&sg.pinReview.accessStatus==="red"&&sg.personIds.length===2,"Shigisan preserved");
 doc.sites[doc.sites.indexOf(prev)]=site;doc.version=v;
 const logical=sha(JSON.stringify(doc)),catalog=JSON.stringify(doc,null,2)+"\n";need(logical==="b599ca8b387f08037e0d2f696870899d7b32166893a6fa4de22bf3b0c317e374"&&gitBlob(catalog)==="fa73ac6957af4751356ff27dc7eecdb0bd3c149a","catalog scope");
 const uMeta=JSON.stringify({[uid]:[4937,577,site.point[0],site.point[1],"yellow","2026-12-07","v3"]}),sgGuard=core.split("\n").find(x=>x.includes("優先ロット固定史跡・承認不一致")),uGuard="      if(doc.version===USUI_REBASE_VERSION&&s.siteId==="+JSON.stringify(uid)+")check(sha256(JSON.stringify(s))==="+JSON.stringify(sha(JSON.stringify(site)))+",'優先ロット固定史跡・承認不一致');";
 core=one(core,"  const isRightsVersion=v=>v===RIGHTS_VERSION||v===FINITE_PRIORITY_VERSION;","  const USUI_REBASE_VERSION="+JSON.stringify(v)+";\n  const isRightsVersion=v=>v===RIGHTS_VERSION||v===FINITE_PRIORITY_VERSION||v===USUI_REBASE_VERSION;");
 core=one(core,"...(doc.version===FINITE_PRIORITY_VERSION?","...((doc.version===FINITE_PRIORITY_VERSION||doc.version===USUI_REBASE_VERSION)?");
 core=one(core,'}:{}),"sg2site-a-ujiteru-hachioji-20261113":','}:{}),...(doc.version===USUI_REBASE_VERSION?'+uMeta+':{}),"sg2site-a-ujiteru-hachioji-20261113":');
 core=one(core,sgGuard,sgGuard.replace("doc.version===FINITE_PRIORITY_VERSION&&","(doc.version===FINITE_PRIORITY_VERSION||doc.version===USUI_REBASE_VERSION)&&")+"\n"+uGuard);
 const re=/const geoPrecisionManifest=(\{[^\n]+\});/,geo=JSON.parse(re.exec(index)[1]);need(geo.entries.length===1&&delta.geoEntry.siteId===uid&&delta.geoEntry.classification==="approximate","GEO scope");geo.catalogVersion=v;geo.catalogSHA256=logical;geo.entries.push(delta.geoEntry);
 const rp=JSON.parse(rep);rp.catalogVersion=v;rp.catalogSHA256=logical;const repText=JSON.stringify(rp,null,2)+"\n";
 index=index.replaceAll(oldV,v).replaceAll(oldP,newP).replaceAll("7a06535ad036e5c5e2648a9ce34e9fbeba31190252637c723c2bc953e93a5552",logical).replace(re,"const geoPrecisionManifest="+JSON.stringify(geo)+";").replace(/const geoPrecisionManifestSHA="[a-f0-9]{64}";/,"const geoPrecisionManifestSHA="+JSON.stringify(sha(JSON.stringify(geo)))+";").replace(/const municipalRepRelease=(\{[^\n]+\});/,(m,z)=>{let x=JSON.parse(z);x.catalogSHA256=logical;x.manifestSHA256=sha(repText);return "const municipalRepRelease="+JSON.stringify(x)+";"}).replace("sengoku-v2-core.js?v=shigisan20261209-1","sengoku-v2-core.js?v=usui20261210-1");
 const csv=t=>t.map(row=>row.map(v=>{let s=String(v??"");if(/^[=+\-@]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(",")).join("\n")+"\n";
 const rows=[],seen=new Set();const add=(k,i,n,p,owners,pin)=>{need(p.user==="公開OK"&&p.sourceMatch==="一致"&&p.sheetRow&&p.version&&p.sha256&&!seen.has(k+"|"+i),"ledger approval/duplicate");seen.add(k+"|"+i);rows.push([k,i,n,p.sheetRow,p.version,p.sha256,(Array.isArray(owners)?owners:[owners]).filter(Boolean).join(";"),pin?1:0,v]);};
 for(const p of doc.people){add("人物紹介",p.personId,p.name,p.introduction.approval,p.personId,false);if(p.story)add("完成版ストーリー",p.personId,p.name,p.story.approval,p.personId,false)}
 for(const h of doc.histories)add("経歴",h.historyId,h.title,h.approval,h.personId,false);for(const s of doc.sites)add("史跡",s.siteId,s.name,s.approval,s.personIds,s.publicPin);need(rows.length===2495,"ledger size");
 const records=csv([["kind","content_id","name","approval_row","approval_version","approval_sha256","person_ids","public_pin","release_version"],...rows]),status=csv([["release_version","source_path","source_blob_sha","people","histories","sites","published_pins","ledger_rows"],[v,newP,gitBlob(catalog),doc.people.length,doc.histories.length,doc.sites.length,doc.sites.filter(s=>s.publicPin).length,rows.length]]);
 return {[newP]:catalog,"index.html":index,"sengoku-v2-core.js":core,"data/municipal-representative-release.json":repText,"data/c-release/records.csv":records,"data/c-release/status.csv":status};
}
const oldLockRaw=rd('docs/release-prep/20261210-shigisan-red-allowlist.json'),lockRaw=rd('docs/release-prep/20261211-usui-allowlist.json'),deltaRaw=rd('docs/release-prep/20261211-usui-public-output.json');
a.equal(sha(oldLockRaw),'3f79e067dff5ff6dbf84c72c6efaf495fab04512d0dac6eb25959bbbdc4c37c0');a.equal(sha(lockRaw),"45da7b67d230ba0caf1d7d597112d8720c4cb8edf3a68e690e9d40f77d9ab2b7");a.equal(sha(deltaRaw),"9854acd7697ab87a1728cc49b6f3cb1e3e524957691588a193b17fc74e30a629");
const old=JSON.parse(oldLockRaw),lock=JSON.parse(lockRaw),oldP='sengoku/v2/approved-c-20261209-shigisan-red-95.json';
for(const f of old.files){const b=fs.readFileSync(f.path);a.equal(b.length,f.bytes);a.equal(sha(b),f.sha256)}
const payload=rebase(rd(oldP),rd('index.html'),rd('sengoku-v2-core.js'),rd('data/municipal-representative-release.json'),JSON.parse(deltaRaw),sha,gitBlob);
a.equal(Object.keys(payload).length,6);a.equal(lock.files.length,99);a.equal(lock.excluded.length,23);
for(const f of lock.files){const b=Object.hasOwn(payload,f.path)?Buffer.from(payload[f.path]):fs.readFileSync(f.path);a.equal(b.length,f.bytes);a.equal(sha(b),f.sha256)}
for(const [p,t] of Object.entries(payload)){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,t)}fs.unlinkSync(oldP);
console.log('USUI_PUBLIC_OUTPUT_REBUILD_PASS 99 fixed bytes; 6 changed/93 unchanged; 23 excluded; Shigisan preserved; no publication authority');
