'use strict';
// Simulation only. Never writes release JSON, CSV, manifest, approval, or storage.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const S=require('../sengoku-v2-core.js'),M=require('../municipal-representative-pins.js');
const q=require('./fixtures/rights-recovery-scope-qa-only.json'),review=require('../geo-municipal-review/site-approval-review.json'),reg=require('../data/title-registry.json');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const bytes=fs.readFileSync('sengoku/v2/approved-c-20261206-normal-soma-95.json','utf8'),base=JSON.parse(bytes);
const points=fs.readFileSync('geo-municipal-review/municipal-display-points.json','utf8'),codes=new Set(reg.areas.map(x=>x.code));
const setEqual=(x,y)=>a.deepEqual([...x].sort(),[...y].sort());
const byId=new Map(q.targets.map(x=>[x.siteId,x]));
const strip=['pinApproval','pinReview','pinApprovalText','pinPersonIds','pinOwnerEvidence','pinPrecision','locationAccuracy'];
function simulation(){
 a.equal(q.notApproval,true);a.equal(q.officialApprovalRows,null);a.equal(q.targets.length,11);a.equal(byId.size,11);
 a.equal(sha(bytes),'bb2dcd87b0788ee46fac88ef2ed7659d083f53064655d88f53e05c4f092fe0f0');a.equal(sha(points),q.fixedPointSHA256);
 const old=S.validate(base,codes,sha),sim=structuredClone(base);
 for(const s of sim.sites){
  const t=byId.get(s.siteId);if(!t)continue;
  a.equal(s.publicPin,true);a.equal(s.approval.sheetRow,t.oldApprovalRow);a.equal(s.approval.version,t.oldVersion);a.equal(s.approval.personId,t.personId);a.equal(sha(s.description),t.bodySHA256);setEqual(s.personIds,t.personIds);setEqual(old.sites.get(s.siteId).codes,[t.code]);
  a.equal(base.relations.filter(r=>r.siteId===s.siteId).length,t.relationRows.length);
  // Old GPS fields are discarded without output, comparison, or reuse.
  s.publicPin=false;s.point=null;for(const k of strip)delete s[k];
  s.sourceIds=t.sourceIds.slice();s.sourceUrls=[]; // URL mapping deliberately absent: this is NOT a publishable payload.
  s.approval={...s.approval,sheetRow:100000+t.managementRow,version:t.plannedVersion,rights:'自治体確認済・権利OK',user:'公開OK',handoff:'C候補（別途公開承認）'};
 }
 // Keep actual catalogue version for the legacy fixed validator during this in-memory test.
 // New release version & actual ⑥ row evidence are still required in G3.
 const idx=S.validate(sim,codes,sha),catalogSHA256=sha(JSON.stringify(sim));
 const eligible=review.entries.filter(e=>e.disposition==='candidate').map(e=>idx.sites.get(e.siteId)).concat(q.targets.map(t=>idx.sites.get(t.siteId)));
 const entries=eligible.map(s=>({siteId:s.siteId,name:s.name,codes:s.codes.slice(),version:s.approval.version,approvalRow:s.approval.sheetRow,approvalSHA256:s.approval.sha256,reviewEvidenceSHA256:sha('QA only '+s.siteId),bDecision:'B合格',userDecision:'公開OK',approvalMatch:'一致',rights:'自治体確認済・権利OK',precision:'none'}));
 const manifest={schema:'GEO-MUNICIPAL-RELEASE-v1',prototypeOnly:false,catalogVersion:idx.version,catalogSHA256,pointsSHA256:sha(points),entries};
 const raw=JSON.stringify(manifest);
 const data=M.prepareRelease(idx,raw,points,{catalogSHA256,manifestSHA256:sha(raw),pointsSHA256:sha(points)},catalogSHA256,sha);
 return {old,sim,idx,data,manifest};
}
test('QA-only eleven none transitions preserve graph, 47 grey eligible and 554 ordinary',()=>{
 const {old,sim,idx,data}=simulation(),g=M.build(idx,data.review,data.points);
 a.deepEqual([idx.people.size,idx.histories.size,idx.sites.size,sim.relations.length,sim.sites.filter(s=>s.publicPin).length],[95,1699,606,931,554]);
 for(const k of ['people','histories','relations','municipalityAwards','retiredHistories'])a.deepEqual(sim[k],base[k]);
 const actualIds=new Set([...g.values()].flatMap(v=>v.sites.map(s=>s.id))),expectedIds=new Set(review.entries.filter(e=>e.disposition==='candidate').map(e=>e.siteId).concat(q.targets.map(t=>t.siteId)));
 setEqual(actualIds,expectedIds);a.equal(actualIds.size,47);a.ok([...g.values()].every(v=>v.office&&new Set(v.sites.map(s=>s.id)).size===v.sites.length));
 a.equal(sim.sites.filter(s=>s.publicPin===false).length,52);
 for(const r of review.entries.filter(e=>e.disposition==='hold'))a.equal(actualIds.has(r.siteId),false);
 for(const t of q.targets){const s=idx.sites.get(t.siteId);a.ok(strip.every(k=>!(k in s)));a.deepEqual(s.sourceIds,t.sourceIds);a.equal(s.point,null);a.equal(s.publicPin,false);a.ok(g.get(t.code).sites.some(x=>x.id===t.siteId));setEqual(M.relatedPeople(old,old.sites.get(t.siteId)),M.relatedPeople(idx,s));}
 // Compare immutable non-position fields for every target and full unrelated records.
 for(let i=0;i<base.sites.length;i++){const x=base.sites[i],y=sim.sites[i];if(byId.has(x.siteId)){for(const k of ['siteId','name','description','personIds','approvedPersonIds','municipalityCodes','municipalityCode'])a.deepEqual(y[k],x[k]);}else a.deepEqual(y,x);}
 for(const [id,v] of old.codes)setEqual(v,idx.codes.get(id));
 const before=base.people.length+base.people.filter(x=>x.story).length+base.histories.length+base.sites.length;
 a.equal(before,2495);a.equal(sim.people.length+sim.people.filter(x=>x.story).length+sim.histories.length+sim.sites.length,before);
 const visited=Object.fromEntries(q.targets.map(t=>[t.code,{first:'2020-01-01',last:'2020-01-01',source:'QA-only'}]));
 setEqual(S.acquiredSiteIds(old,visited,{}),S.acquiredSiteIds(idx,visited,{}));
 for(const t of q.targets){for(const pid of M.relatedPeople(idx,idx.sites.get(t.siteId))){const filtered=M.build(idx,data.review,data.points,pid);a.ok(filtered.get(t.code).sites.some(s=>s.id===t.siteId));}}
 console.log('RIGHTS_COMPOSITE_QA_ONLY',JSON.stringify({targets:11,greySites:actualIds.size,greyMunicipalities:g.size,ordinaryPins:554,hiddenSites:52,excluded:5,relations:931,ledgerRows:2495,sourceIdsOnly:true,noPublishableFiles:true}));
});
test('QA-only release contract rejects a single missing approval/old version/pin field',()=>{
 const {idx,manifest}=simulation();const t=q.targets[0],e=manifest.entries.find(x=>x.siteId===t.siteId);
 for(const change of [{userDecision:'未承認'},{version:t.oldVersion},{approvalRow:t.oldApprovalRow},{rights:'保留'}]){
  const m={...manifest,entries:manifest.entries.map(x=>x===e?{...x,...change}:x)},raw=JSON.stringify(m);
  a.throws(()=>M.prepareRelease(idx,raw,points,{catalogSHA256:m.catalogSHA256,manifestSHA256:sha(raw),pointsSHA256:sha(points)},m.catalogSHA256,sha));
 }
});
