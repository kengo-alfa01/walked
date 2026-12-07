'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),crypto=require('crypto');
const M=require('../municipal-representative-pins.js'),S=require('../sengoku-v2-core.js');
const doc=require('../sengoku/v2/approved-c-20261206-normal-soma-95.json'),reg=require('../data/title-registry.json');
const R=require('../geo-municipal-review/site-approval-review.json'),P=require('../geo-municipal-review/prototype-office-points.json'),N=require('../geo-municipal-review/national-office-master.json');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),index=S.validate(doc,new Set(reg.areas.map(x=>x.code)),sha);
const groups=(r=R,p=P,selected=null,owned=new Set(),idx=index)=>M.build(idx,r,p,selected,owned);
test('fixed production input bytes and nationwide inventory',()=>{
 a.equal(sha(fs.readFileSync('sengoku/v2/approved-c-20261206-normal-soma-95.json')),'bb2dcd87b0788ee46fac88ef2ed7659d083f53064655d88f53e05c4f092fe0f0');
 a.deepEqual([index.people.size,index.histories.size,index.sites.size,[...index.sites.values()].filter(x=>x.publicPin).length],[95,1699,606,565]);
 a.deepEqual([N.rows.length,new Set(N.rows.map(x=>x.code)).size],[1892,1892]);a.equal(P.entries.length,31);
 a.equal(N.version,'20261207-review2');a.deepEqual(N.counts,{hold:1842,missing:19,'verified-prototype':31});
});
test('actual reviewed sites, grouping and missing office fallback',()=>{
 const g=groups(),display=[...g.values()].filter(x=>x.office);a.equal(g.size,35);a.equal(display.length,31);
 a.equal(new Set(display.flatMap(x=>x.sites.map(s=>s.id))).size,32);
 a.equal(new Set([...g.values()].flatMap(x=>x.sites.map(s=>s.id))).size,36);
 for(const c of ['07209','37201','40203','41202'])a.equal(g.get(c).office,null);
 for(const x of g.values())a.equal(new Set(x.sites.map(s=>s.id)).size,x.sites.length);
 for(const r of R.entries.filter(x=>x.disposition==='hold'))a.ok(![...g.values()].some(x=>x.sites.some(s=>s.id===r.siteId)));
});
test('selected approved persons only, ownership derived without changing inputs',()=>{
 const g=groups(),one=[...g.values()].find(x=>x.office&&x.sites.length>1),site=index.sites.get(one.sites[0].id),pid=M.relatedPeople(index,site)[0];
 const selected=groups(R,P,pid,S.acquiredSiteIds(index,{[one.code]:{first:'2020-01-01',last:'2020-01-01',source:'QA'}},{}));
 a.ok(selected.get(one.code).sites.every(x=>x.acquired));
 for(const x of selected.values())for(const s of x.sites)a.ok(M.relatedPeople(index,index.sites.get(s.id)).includes(pid));
 a.equal(groups().get(one.code).sites.filter(x=>x.acquired).length,0);
 a.equal(groups(R,P,'invalid').size,0);
});
test('fail closed: stale version, altered approval, coordinates, duplicate code, location approval',()=>{
 a.equal(groups({...R,catalogVersion:'stale'}).size,0);
 a.equal(groups(R,{...P,prototypeOnly:false}).size,0);
 const e=R.entries.find(r=>r.disposition==='candidate'&&P.entries.some(p=>r.codes.includes(p.code)));
 const r={...R,entries:[{...e,approvalRow:e.approvalRow+1}]};a.equal(groups(r).size,0);
 a.equal(groups({...R,entries:[e,e]}).size,0);
 const code=e.codes.find(c=>P.entries.some(p=>p.code===c)),p=P.entries.find(x=>x.code===code);
 a.equal(groups(R,{...P,entries:[p,p]}).get(code).office,null);
 a.equal(groups(R,{...P,entries:[{...p,point:[p.point[1],p.point[0]]}]}).get(code).office,null);
 const sites=new Map(index.sites),s=sites.get(e.siteId);sites.set(e.siteId,{...s,publicPin:true});a.equal(groups({...R,entries:[e]},P,null,new Set(),{...index,sites}).size,0);
});
test('pixel overlap preserves every candidate and excludes separated targets',()=>{
 const targets=[{id:'grey-A',latlng:{x:0,y:0}},{id:'grey-B',latlng:{x:0,y:0}},{id:'ordinary',latlng:{x:20,y:0}},{id:'far',latlng:{x:100,y:0}}];
 a.deepEqual(M.nearby(targets,targets[0].latlng,x=>x,34).map(t=>t.id),['grey-A','grey-B','ordinary']);
});

test('every office corresponds to an exact verified master row; hold codes fail closed',()=>{
 const verified=N.rows.filter(x=>x.status==='verified-prototype');
 a.deepEqual(P.entries.map(x=>x.code).sort(),verified.map(x=>x.code).sort());
 const rows=new Map(N.rows.map(x=>[x.code,x]));
 for(const p of P.entries){const r=rows.get(p.code);a.deepEqual(p.point,r.representativePoint);a.equal(p.officialEvidence,r.officialEvidence.sourceURL);a.equal(r.officeChecks.filter(c=>c.insideBoundary&&c.nameClassMatch&&c.address===r.officialEvidence.address).length,1);a.equal(p.sourceSHA256,N.sourceSHA256);}
 for(const c of ['07209','37201','40203','41202']){a.equal(rows.get(c).representativePoint,null);a.equal(rows.get(c).status,'hold');}
});
test('single, multiple and 123-site count; partial acquisition never changes totals',()=>{
 const base=R.entries.find(r=>r.disposition==='candidate'&&P.entries.some(p=>r.codes.includes(p.code))),s=index.sites.get(base.siteId),code=base.codes.find(c=>P.entries.some(p=>p.code===c));
 const sites=new Map(index.sites),entries=[];
 // Synthetic records stay in memory only; actual approved catalogue is unchanged.
 for(let i=0;i<123;i++){const id='qa-only-'+i;sites.set(id,{...s,siteId:id});entries.push({...base,siteId:id});}
 for(const count of [0,1,2,123]){const review={...R,entries:entries.slice(0,count)},owned=new Set(entries.slice(0,Math.floor(count/2)).map(x=>x.siteId));const g=groups(review,P,null,owned,{...index,sites});if(!count){a.equal(g.size,0);continue;}a.equal(g.get(code).sites.length,count);a.equal(g.get(code).sites.filter(s=>s.acquired).length,Math.floor(count/2));}
 a.equal(index.sites.size,606);
});
