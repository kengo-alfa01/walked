'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const m=require('../docs/c-release/20261206-recovery-v2-manifest.json'),a=require('../sengoku/v2/approved-c-20261128-cv3-94.json'),b=require('../sengoku/v2/approved-c-20261206-recovery-v2-94.json'),core=require('../sengoku-v2-core.js');
const known=new Set(require('../data/title-registry.json').areas.map(x=>x.code));
test('restricted exact candidate, old approval and acquisition graph preservation',()=>{
 assert.equal(sha(fs.readFileSync(m.candidatePath)),m.candidateJSONSHA256);assert.equal(sha(JSON.stringify(b)),m.candidateRuntimeSHA256);assert.equal(sha(fs.readFileSync('data/c-release/records.csv')),m.recordsSHA256);assert.equal(sha(fs.readFileSync('data/c-release/status.csv')),m.statusSHA256);
 const old=core.validate(a,known,sha),now=core.validate(b,known,sha);assert.deepEqual([now.people.size,now.histories.size,now.sites.size,[...now.sites.values()].filter(s=>s.publicPin).length],[94,1682,594,556]);
 const changes=[];for(const [f,k] of [['people','personId'],['histories','historyId'],['sites','siteId']]){assert.equal(a[f].length,b[f].length);for(let i=0;i<a[f].length;i++)if(JSON.stringify(a[f][i])!==JSON.stringify(b[f][i]))changes.push([f,b[f][i][k]]);}
 assert.deepEqual(changes,[["people","sg-added-kono-michinobu-20261126"],["histories","sg2hist-a-kono-succession-20261126"],["sites","sg2site-a-ujiteru-hachioji-20261113"]]);for(const k of Object.keys(a))if(!['version','people','histories','sites'].includes(k))assert.deepEqual(a[k],b[k]);
 const s=now.sites.get("sg2site-a-ujiteru-hachioji-20261113"),oldS=old.sites.get(s.siteId),h=now.histories.get("sg2hist-a-kono-succession-20261126"),p=now.people.get("sg-added-kono-michinobu-20261126");
 assert.deepEqual(s.personIds,oldS.personIds);assert.deepEqual(s.codes,oldS.codes);assert.deepEqual(s.point,oldS.point);assert.equal(s.pinReview.accessStatus,'red');assert.equal(s.pinApproval.sheetRow,4860);
 assert.equal(h.approval.sheetRow,4859);assert.equal(h.kind,'nonplace');assert.equal(p.story.approval.sheetRow,4874);assert.deepEqual(p.story.unlock,old.people.get(p.personId).story.unlock);
 for(const x of m.subjects){let v=x.kind==='史跡'?now.sites.get(x.id):x.kind==='経歴'?now.histories.get(x.id):now.people.get(x.id).story;assert.equal(v.approval.sheetRow,x.newRow);assert.equal(v.approval.version,x.newVersion);assert.equal(v.approval.sha256,x.newSHA256);}
});
