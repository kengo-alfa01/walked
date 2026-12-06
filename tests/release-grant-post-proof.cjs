'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),read=p=>fs.readFileSync(p,'utf8');
const m=require('../docs/c-release/20261206-recovery-v2-manifest.json'),old=JSON.parse(read('sengoku/v2/approved-c-20261128-cv3-94.json')),actual=JSON.parse(read(m.candidatePath));
assert.equal(sha(fs.readFileSync(m.candidatePath)),m.candidateJSONSHA256);
assert.equal(sha(fs.readFileSync('data/c-release/records.csv')),m.recordsSHA256);
assert.equal(sha(fs.readFileSync('data/c-release/status.csv')),m.statusSHA256);
const core=require('../sengoku-v2-core.js'),known=new Set(require('../data/title-registry.json').areas.map(a=>a.code));
const idx=core.validate(actual,known,sha);
assert.deepEqual([idx.people.size,idx.histories.size,idx.sites.size,[...idx.sites.values()].filter(s=>s.publicPin).length],[94,1682,594,556]);
const lookup=(d,k,id)=>k==='史跡'?d.sites.find(x=>x.siteId===id):k==='経歴'?d.histories.find(x=>x.historyId===id):d.people.find(x=>x.personId===id).story;
const pack=xs=>xs.map(x=>{const s=String(x??'');return s.length+':'+s}).join('␞');
function packet(k,id){
 const r=lookup(actual,k,id),p=k==='完成版ストーリー'?idx.people.get(id):k==='経歴'?idx.people.get(r.personId):null;
 assert(r&&r.approval);
 let body;
 if(k==='史跡')body=pack([r.name,r.description,r.municipalityCode,r.municipalityCodes.join(','),r.point[1],r.point[0],r.publicPin?'公開ピン可':'ピンなし獲得可',({red:'赤',yellow:'黄',green:'緑'})[r.pinReview.accessStatus]]);
 else if(k==='完成版ストーリー')body=pack([p.name,r.text]);
 else{
  const inner=pack([p.name,r.yearText,r.title,r.text,r.eventYear,r.eventYearEnd,r.personId,r.displayOrder]);
  const rel=actual.relations.filter(x=>x.historyId===id).map(x=>x.personId+'>'+x.historyId+'>'+x.siteId+'>'+idx.sites.get(x.siteId).codes.join(',')).sort().join('\n');
  body=pack([inner,rel]);
 }
 return ['PUBLIC-v1',k+'|'+id+'|'+r.approval.version,body].join('␝');
}
const rows=[['史跡','sg2site-a-ujiteru-hachioji-20261113',1626],['経歴','sg2hist-a-kono-succession-20261126',1597],['完成版ストーリー','sg-added-kono-michinobu-20261126',1598],['完成版ストーリー','sg-added-matsumae-yoshihiro-20261125',297],['完成版ストーリー','sg-added-anegakoji-yoritsuna-20261125',298],['経歴','sg2hist-a-hirotsuna-father1549-20261125',292],['経歴','sg2hist-a-hirotsuna-flight1549-20261125',293]];
for(const x of m.subjects){const r=lookup(actual,x.kind,x.id),o=lookup(old,x.kind,x.id);assert.equal(r.approval.sheetRow,x.newRow);assert.equal(r.approval.version,x.newVersion);assert.equal(r.approval.sha256,x.newSHA256);assert.equal(sha(r.text||r.description),x.newSHA256);if(x.disposition==='既存版照合復旧')assert.deepEqual(r,o);console.log('SUBJECT_LIVE_PASS '+JSON.stringify({id:x.id,kind:x.kind,row:r.approval.sheetRow,version:r.approval.version,hash:r.approval.sha256,disposition:x.disposition}));}
for(const [k,id,row] of rows){const r=lookup(actual,k,id),p=packet(k,id);if(row<300)assert.deepEqual(r,lookup(old,k,id));console.log('PUBLIC_PACKET '+JSON.stringify({row,kind:k,id,approvalRow:r.approval.sheetRow,version:r.approval.version,sourceOrder:r.sourceOrder,sha256:sha(p),packet:p,hash:r.approval.sha256}));}
for(const [id,bodyRow,pinRow,n] of [['sg2site-hideyoshi-tottori',4129,490,10],['sg2site-a-junkei-koriyama-20261112',4165,2190,2]]){const s=lookup(actual,'史跡',id),o=lookup(old,'史跡',id);assert.deepEqual(s,o);assert.equal(s.approval.sheetRow,bodyRow);assert.equal(s.pinApproval.sheetRow,pinRow);assert.equal(sha(s.pinApprovalText||s.description),s.pinApproval.sha256);assert.equal(actual.relations.filter(r=>r.siteId===id).length,n);console.log('SHARED_RESTORED_LIVE_PASS '+JSON.stringify({id,bodyRow,pinRow,bodySHA:s.approval.sha256,pinSHA:s.pinApproval.sha256,personIds:s.personIds,relations:n,point:s.point,color:s.pinReview.accessStatus}));}
for(const [k,id] of [['経歴','sg2hist-a51-yamana-death-1626-20261121'],['史跡','sg2site-a-junkei-shigisan-20261112']]){const o=lookup(old,k,id),r=lookup(actual,k,id);assert.deepEqual(r,o);console.log('OTHER_PRESERVED_LIVE_PASS '+JSON.stringify({id,kind:k,row:r.approval.sheetRow,version:r.approval.version,hash:r.approval.sha256}));}
const h=lookup(actual,'史跡','sg2site-a-ujiteru-hachioji-20261113'),orig=lookup(old,'史跡',h.siteId);for(const k of ['personIds','approvedPersonIds','pinPersonIds','municipalityCodes','point'])assert.deepEqual(h[k],orig[k]);assert.equal(h.pinApproval.sheetRow,4860);assert.equal(h.pinReview.accessStatus,'red');assert.equal(h.pinReview.locationKind,'城域参照点');const input=require('../docs/c-release/20261206-recovery-v2-input.json');assert.equal(h.pinReview.approvedE,input.records.site.approvedConditions);console.log('HACHIOJI_E_LIVE_PASS '+JSON.stringify({sha256:sha(h.pinReview.approvedE),row:4860,version:'v4',personIds:h.personIds,point:h.point,precision:'approximate',positionType:h.pinReview.locationKind,color:h.pinReview.accessStatus,relations:actual.relations.filter(x=>x.siteId===h.siteId).length}));
const changes=[];for(const [f,k] of [['people','personId'],['histories','historyId'],['sites','siteId']]){assert.equal(actual[f].length,old[f].length);actual[f].forEach((v,i)=>{if(JSON.stringify(v)!==JSON.stringify(old[f][i]))changes.push([f,v[k]])})}
assert.deepEqual(changes,[['people','sg-added-kono-michinobu-20261126'],['histories','sg2hist-a-kono-succession-20261126'],['sites','sg2site-a-ujiteru-hachioji-20261113']]);for(const k of Object.keys(old))if(!['version','people','histories','sites'].includes(k))assert.deepEqual(actual[k],old[k]);
assert.equal(actual.relations.length,922);
cp.execFileSync(process.execPath,['scripts/export-c-release-ledger.cjs','--check'],{stdio:'inherit'});
console.log('POST_FULL_SCOPE_PASS '+JSON.stringify({commit:'6d1f89e265f3497b6a536bef19d6677703e2d0d6',blob:m.candidateBlob,version:actual.version,counts:[94,1682,594,556,2464],relations:922,subjects:5,inherited:4,other:2,packets:7,changedRecords:3}));
