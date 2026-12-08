'use strict';
// Finite additional QA only: public baseline, synthetic new history text and
// receipt. No unpublished candidate prose or actual approval is stored here.
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const q=require('../scripts/operational-versioned-preview-20261208.cjs'),core=require('../sengoku-v2-core.js');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),root=path.resolve(__dirname,'..');
const raw=fs.readFileSync(path.join(root,'sengoku/v2/approved-c-20261207-rights-recovery-95.json')),base=JSON.parse(raw),blob=crypto.createHash('sha1').update(Buffer.from('blob '+raw.length+'\0')).update(raw).digest('hex');
a.equal(blob,'d57b7573771b4692abfc0f60bb13c5bb8e8c5110');
const before=JSON.stringify(base),idx=core.validate(base,new Set(require('../data/title-registry.json').areas.map(x=>x.code)),sha);
const person='sg-334f0ad961e2',id='sg2hist-a-kagekatsu-aizu-20261130',sid='sg2site-masamune-kurokawa',sk='史跡|'+sid+'|v5',rk='関係|'+[person,id,sid].join('>')+'|v4',hk='経歴|'+id+'|v4';
const site=base.sites.find(s=>s.siteId===sid),oldRelations=base.relations.filter(r=>r.siteId===sid).map(q.relationKey);
a.equal(site.approval.sheetRow,4896);a.equal(site.approval.version,'v5');a.equal(site.approval.personId,'sg-31e0e85d7a10');a.equal(site.publicPin,false);a.equal(site.point,null);a.equal(site.personIds.length,3);a.equal(oldRelations.length,6);
const shared={siteKey:sk,approvalRow:4896,approvalVersion:'v5',approvalSHA256:site.approval.sha256,approvalESHA256:site.noneApproval.approvalESHA256,approvalNSHA256:site.noneApproval.approvalNSHA256,approvedOwners:[site.approval.personId],legacyPersons:[...site.personIds],legacyRelationKeys:oldRelations,municipalityCode:'07202',precision:'none',engineer:person,relationVersionKey:rk,classification:'本人直接',bStatus:'合格',linkDecision:'関係上対象'};
const E=['【隔離模擬E｜共有既承認参照・経歴専用】','人物ID='+person,'経歴ID='+id+'｜版=v4','関係='+rk,'史跡参照='+sk+'｜旧⑥=4896','自治体OR=07202','通常経歴獲得=対象｜個別位置なし｜史跡再出力禁止'].join('\n');
const AN=['PUBLIC-v1',hk,q.pack([q.pack(['TEST-ONLY','TEST-ONLY','TEST-ONLY','TEST-ONLY','','',person,'']),[person,id,sid,'07202'].join('>')])].join('␝');
const plan={type:'history',key:hk,id,version:'v4',person,relations:[[person,id,sid].join('>')],relationVersions:[rk],E,N:'TEST-ONLY-SOURCE',sources:['TEST-ONLY-SOURCE'],AN,rights:true,fixed:true,sharedNoneReference:shared,formal:{actualRow:0,J:'停止',AO:'',publicationAuthorized:false}};
const receipt=q.mockReceipt(plan),p=q.projectRecord(base,plan,receipt),out=q.serializePreview(base,[p]);a.equal(out.rows,1);a.equal(p.record.approval,null);a.equal(p.relations.length,1);a.equal(p.relations[0].classification,'本人直接');a.equal(p.sharedReference.siteOutput,false);a.equal(p.sharedReference.personScopeChanged,false);a.equal(p.requiresUnpublishedPerson,true);a.ok(!out.csv.includes('史跡,'));
const fail=[];
function deny(label,f){a.throws(f);fail.push(label);}
for(const f of ['E','N','J','AN','AO','F','P','key'])deny(f,()=>q.projectRecord(base,plan,{...receipt,[f]:receipt[f]+'X'}));
deny('formal',()=>q.rejectFormal(plan));deny('testOnly',()=>q.projectRecord(base,plan,{...receipt,testOnly:false}));
for(const patch of [{approvalVersion:'v4',siteKey:sk.replace('v5','v4')},{approvalRow:2718},{point:[0,0]},{color:'yellow'},{approvedOwners:[...shared.approvedOwners,person]},{legacyPersons:[...shared.legacyPersons,person]},{legacyRelationKeys:oldRelations.slice(1)},{municipalityCode:'00000'},{approvalESHA256:'0'.repeat(64)},{approvalNSHA256:'0'.repeat(64)},{classification:'間接関連'},{bStatus:'不採用'},{linkDecision:'関係上対象外'}])deny(Object.keys(patch).join(','),()=>{const z={...plan,sharedNoneReference:{...shared,...patch}};q.projectRecord(base,z,q.mockReceipt(z))});
deny('missing shared reference',()=>{const z={...plan};delete z.sharedNoneReference;q.projectRecord(base,z,q.mockReceipt(z))});
deny('history coordinates',()=>{const z={...plan,point:[0,0]};q.projectRecord(base,z,q.mockReceipt(z))});
deny('old relation v3',()=>{const old=rk.replace(/\|v4$/,'|v3'),z={...plan,relationVersions:[old],sharedNoneReference:{...shared,relationVersionKey:old}};q.projectRecord(base,z,q.mockReceipt(z))});
deny('old history v3',()=>{const z={...plan,version:'v3',key:hk.replace(/\|v4$/,'|v3'),AN:AN.replace('|v4␝','|v3␝')};q.projectRecord(base,z,q.mockReceipt(z))});
deny('duplicate output',()=>q.serializePreview(base,[p,p]));
a.equal(fail.length,28);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'walked-kurokawa-finite-'));
try{
 const input=path.join(tmp,'input.json'),dest=path.join(tmp,'output');
 fs.writeFileSync(input,JSON.stringify({schema:'walked.sengoku.versioned-preview-input.qa.v1',publicationAuthorized:false,baseVersion:base.version,baseBlob:blob,entries:[{plan,receipt}]}),{mode:0o600});
 const run=cp.execFileSync(process.execPath,['scripts/export-c-release-ledger.cjs','--isolated-versioned-preview',input,dest],{cwd:root,encoding:'utf8'});
 a.match(run,/PRIVATE_VERSIONED_PREVIEW_PASS: 1 rows/);
 a.equal(fs.readFileSync(path.join(dest,'candidate.QA-ONLY.json'),'utf8'),out.json);
 a.equal(fs.readFileSync(path.join(dest,'records.QA-ONLY.csv'),'utf8'),out.csv);
 console.log('KUROKAWA_EXPORT_PASS: one history, one relation, zero site rows, private JSON/CSV exact readback; synthetic receipt only');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
const n={...idx,people:new Map(idx.people),histories:new Map(idx.histories),codes:new Map(idx.codes),linkSites:new Map(idx.linkSites)};
n.people.set(person,{personId:person,story:null});n.histories.set(id,p.record);n.codes.set(id,new Set(['07202']));n.linkSites.set(id,new Set([sid]));
const seed=Object.fromEntries(oldRelations.map(x=>[x.split('>')[1],{at:'2020-01-01',siteId:sid,basis:idx.version}])),seedBefore=JSON.stringify(seed),at='2026-12-09T00:00:00Z';
for(const [visits,expected] of [[{},0],[{'13209':true},0],[{'07202':true},1],[{'07202':true,'m:07202':true},1]]){
 const old=core.award(idx,visits,seed,[],at),next=core.award(n,visits,seed,[],at);
 a.equal(next.added.filter(x=>x===id).length,expected);
 a.deepEqual(next.added.filter(x=>x!==id),old.added);
 a.deepEqual(Object.fromEntries(Object.entries(next.records).filter(([k])=>k!==id)),old.records);
 a.deepEqual(core.acquiredSiteIds(idx,visits,seed),core.acquiredSiteIds(n,visits,seed));
 a.ok(!core.acquiredPinSiteIds(n,visits,next.records).has(sid));
 if(expected){a.equal(next.records[id].siteId,sid);a.deepEqual(core.earnedMunicipalities(n,id,visits,next.records),['07202']);a.ok(!core.award(n,visits,next.records,[],at).added.includes(id));}
}
a.equal(JSON.stringify(seed),seedBefore);a.equal(JSON.stringify(base),before);a.equal(n.sites,idx.sites);a.equal(n.municipalityAwards,idx.municipalityAwards);a.equal(core.canUnlockStory(n,person,seed,sha),false);
console.log('KUROKAWA_RUNTIME_PASS: four visit scenarios, one OR acquisition, no repeat; old 3 people / 6 relations, site none, records preserved; 28/28 negative tests rejected');
