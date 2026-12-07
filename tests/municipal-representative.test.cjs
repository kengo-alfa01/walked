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
 a.deepEqual([N.rows.length,new Set(N.rows.map(x=>x.code)).size],[1892,1892]);a.equal(P.entries.length,358);
 a.equal(N.version,'20261207-review9');a.deepEqual(N.counts,{"hold":1530,"verified-prototype":358,"missing":4});
});
test('actual reviewed sites, grouping and missing office fallback',()=>{
 const g=groups(),display=[...g.values()].filter(x=>x.office);a.equal(g.size,35);a.equal(display.length,34);
 a.equal(new Set(display.flatMap(x=>x.sites.map(s=>s.id))).size,35);
 a.equal(new Set([...g.values()].flatMap(x=>x.sites.map(s=>s.id))).size,36);
 for(const c of ['41202'])a.equal(g.get(c).office,null);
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
 for(const p of P.entries){const r=rows.get(p.code);a.deepEqual(p.point,r.representativePoint);if(r.supplementReview){a.equal(p.officialEvidence,r.supplementReview.currentOfficeEvidence);a.equal(r.supplementReview.insideBoundary,true);a.equal(p.sourceSHA256,r.selectedSource.sourceSHA256);a.equal(p.sourceURL,r.selectedSource.sourceURL);a.equal(p.license,r.selectedSource.license);}else{a.equal(p.officialEvidence,r.officialEvidence.sourceURL);a.equal(r.officeChecks.filter(c=>c.insideBoundary&&c.nameClassMatch&&c.address===r.officialEvidence.address).length,1);a.equal(p.sourceSHA256,N.sourceSHA256);}}
 for(const c of ['41202']){a.equal(rows.get(c).representativePoint,null);a.equal(rows.get(c).status,'hold');}
});
test('single, multiple and 123-site count; partial acquisition never changes totals',()=>{
 const base=R.entries.find(r=>r.disposition==='candidate'&&P.entries.some(p=>r.codes.includes(p.code))),s=index.sites.get(base.siteId),code=base.codes.find(c=>P.entries.some(p=>p.code===c));
 const sites=new Map(index.sites),entries=[];
 // Synthetic records stay in memory only; actual approved catalogue is unchanged.
 for(let i=0;i<123;i++){const id='qa-only-'+i;sites.set(id,{...s,siteId:id});entries.push({...base,siteId:id});}
 for(const count of [0,1,2,123]){const review={...R,entries:entries.slice(0,count)},owned=new Set(entries.slice(0,Math.floor(count/2)).map(x=>x.siteId));const g=groups(review,P,null,owned,{...index,sites});if(!count){a.equal(g.size,0);continue;}a.equal(g.get(code).sites.length,count);a.equal(g.get(code).sites.filter(s=>s.acquired).length,Math.floor(count/2));}
 a.equal(index.sites.size,606);
});

test('review3 supplemental provenance, bounded coverage, and no unreviewed site pins',()=>{
 const rows=new Map(N.rows.map(x=>[x.code,x])),offices=new Map(P.entries.map(x=>[x.code,x]));
 a.deepEqual(N.supplementSummary.addedCodes,['37201','40203','22138','22139','22140']);
 a.deepEqual(N.supplementSummary.heldCodes,[]);
 a.deepEqual(offices.get('37201').point,[134.046553,34.343092]);a.equal(offices.get('37201').license,'CC BY 4.0');
 a.deepEqual(offices.get('40203').point,[130.50835,33.319294]);a.equal(offices.get('40203').sourceSHA256,N.sourceSHA256);a.equal(rows.get('40203').supplementReview.apparentDistanceMeters,13.78);
 for(const c of ['22138','22139','22140']){const e=rows.get(c).supplementReview;a.equal(e.matchedWardCode,c);a.equal(e.publisherCode,'221309');a.equal(e.sourceCRS,'EPSG:6668');a.equal(e.formatEvidence.datumBasis,'standard-ODS-GIF-default-not-file-declared');a.equal(offices.get(c).license,'CC BY 2.1 JP');a.equal(groups().has(c),false);}
 for(const c of ['41202','46303','46304','47381'])a.equal(offices.has(c),false);
});

test('review4 exact corroboration, frozen earlier points, and outside-office exclusions',()=>{
 const rows=new Map(N.rows.map(x=>[x.code,x])),offices=new Map(P.entries.map(x=>[x.code,x]));
 const prior=JSON.parse(require('node:child_process').execFileSync('git',['show','594b688fda59b65a48bfbc9edd024b4925dffe5b:geo-municipal-review/prototype-office-points.json'],{encoding:'utf8',maxBuffer:32*1024*1024}));
 a.equal(prior.entries.length,36);
 for(const p of prior.entries)a.deepEqual(offices.get(p.code),p);
 const summary=N.review4Summary;
 a.equal(summary.gsiAdded.length,10);a.equal(summary.bulkAdded.length,75);a.equal(summary.bulkAddressMatches,106);
 const added=[...summary.gsiAdded,...summary.bulkAdded];
 a.equal(new Set(added.map(x=>x.code)).size,85);
 for(const x of added){
  const r=rows.get(x.code),p=offices.get(x.code),e=r.supplementReview;
  a.equal(r.status,'verified-prototype');a.equal(e.insideBoundary,true);a.ok(e.apparentDistanceMeters<=25);a.equal(e.maximumPrototypeDistanceMeters,25);a.match(e.corroborationSHA256,/^[a-f0-9]{64}$/);a.match(e.corroborationURL,/experimental_bvmap/);
  if(x.method==='GSI'){a.equal(e.sourceCode,x.code);a.match(p.sourceURL,/experimental_pfpt/);a.match(p.license,/PDL1.0/);a.match(p.attribution,/国土地理院/);}
  else{a.equal(p.sourceSHA256,N.sourceSHA256);a.ok(e.prefectureDateEvidence[0]>='2025-01-01');a.match(e.prefectureSHA256,/^[a-f0-9]{64}$/);a.equal(r.officeChecks.filter(v=>v.insideBoundary&&v.nameClassMatch&&v.address===e.p05Address).length,1);}
 }
 a.deepEqual(offices.get('07209').point,[140.918936,37.79726]);a.equal(rows.get('07209').supplementReview.sourceAddress,'相馬市中村字北町63-3');a.notDeepEqual(rows.get('07209').officeChecks[0].point,offices.get('07209').point);
 a.deepEqual(summary.outsideOfficeCodes,['46303','46304','47381']);
 for(const c of summary.outsideOfficeCodes){a.equal(rows.get(c).status,'missing');a.equal(rows.get(c).representativePoint,null);a.match(rows.get(c).reason,/区域外/);}
 a.equal(rows.get('41202').status,'hold');a.equal(groups().get('41202').office,null);
});

const read7=name=>JSON.parse(require('node:child_process').execFileSync('git',['show','14d9f028a3ca15b39abfc2fe02151c2f9d50cf67:geo-municipal-review/'+name],{encoding:'utf8',maxBuffer:32*1024*1024}));
const N7=read7('national-office-master.json'),P7=read7('prototype-office-points.json');

test('review5 strict three-source verification and all 121 prior points preserved',()=>{
 const rows=new Map(N7.rows.map(x=>[x.code,x])),offices=new Map(P7.entries.map(x=>[x.code,x]));
 const prior=JSON.parse(require('node:child_process').execFileSync('git',['show','80820effdef901b3b6c04002ee467e6fef26c81c:geo-municipal-review/prototype-office-points.json'],{encoding:'utf8',maxBuffer:32*1024*1024}));
 a.equal(prior.entries.length,121);
 for(const p of prior.entries)a.deepEqual(offices.get(p.code),p);
 const v=require('../geo-municipal-review/review5-validation-results.json'),s=N7.review5Summary;
 a.equal(s.officialAddressMatches,348);a.equal(s.previouslyCheckedSkipped,31);a.equal(s.newChecked,317);a.equal(s.vectorSurvivors,219);a.equal(s.bulkAdded.length,189);a.equal(s.specialAdded.length,0);a.equal(s.held.length,128);
 a.equal(v.previous121Preserved,true);a.equal(v.targetVerified,34);a.equal(v.targetSiteCoverage,35);a.deepEqual(v.remainingTargetCodes,['41202']);
 const checked=new Map(v.bulkChecks.map(x=>[x.code,x]));a.equal(checked.size,317);
 const added=new Set(s.bulkAdded.map(x=>x.code));a.equal(added.size,189);
 for(const x of s.bulkAdded){
   const r=rows.get(x.code),p=offices.get(x.code),e=r.supplementReview,b=checked.get(x.code),h=e.facilityEvidence;
   a.equal(b.decision,'verified-prototype');a.equal(r.status,'verified-prototype');a.equal(e.insideBoundary,true);a.equal(e.method,'P05-official-prefecture-address-GSI-code-address-recent-vector');
   a.ok(e.apparentDistanceMeters<=25);a.ok(h.distanceMeters<=25);a.equal(h.matchedFeature.code,x.code);a.equal(h.matchedFeature.name,p.facility);a.equal(b.vector.matchedFeature.name,p.facility);
   a.ok(Date.parse(e.corroborationLastModified)>=Date.parse('2026-07-01T00:00:00Z'));a.ok(Date.parse(e.corroborationLastModified)<Date.parse('2026-12-08T00:00:00Z'));
   for(const hash of [e.prefectureSHA256,e.corroborationSHA256,h.sha256])a.match(hash,/^[a-f0-9]{64}$/);
   a.equal(p.sourceSHA256,N7.sourceSHA256);a.equal(r.officeChecks.filter(z=>z.insideBoundary&&z.nameClassMatch&&z.address===e.p05Address&&JSON.stringify(z.point)===JSON.stringify(p.point)).length,1);
 }
 const historicN=JSON.parse(require('node:child_process').execFileSync('git',['show','55a9817d06b9a024c8b222c34486d76246e47fdd:geo-municipal-review/national-office-master.json'],{encoding:'utf8',maxBuffer:32*1024*1024}));
 const historicP=JSON.parse(require('node:child_process').execFileSync('git',['show','55a9817d06b9a024c8b222c34486d76246e47fdd:geo-municipal-review/prototype-office-points.json'],{encoding:'utf8',maxBuffer:32*1024*1024}));
 const oldRows=new Map(historicN.rows.map(x=>[x.code,x])),oldOffices=new Set(historicP.entries.map(x=>x.code)),recovered=new Set(N7.review7Summary.addedCodes);
 for(const x of s.held){a.ok(!added.has(x.code));a.equal(oldRows.get(x.code).status,'hold');a.equal(oldRows.get(x.code).representativePoint,null);a.equal(oldOffices.has(x.code),false);if(!recovered.has(x.code)){a.deepEqual(rows.get(x.code),oldRows.get(x.code));a.equal(offices.has(x.code),false);}}
 a.equal(v.specialChecks[0].matched.length,0); // original flat GIS extraction was incomplete; review5b independently resolved it
});

test('review5b city GIS coordinate and Karatsu conflicting buildings remain fail-closed',()=>{
 const rows=new Map(N7.rows.map(x=>[x.code,x])),offices=new Map(P7.entries.map(x=>[x.code,x]));
 const old=JSON.parse(require('node:child_process').execFileSync('git',['show','0137f56b6ffcca871244041bace4128018957b4d:geo-municipal-review/prototype-office-points.json'],{encoding:'utf8',maxBuffer:32*1024*1024}));
 a.equal(old.entries.length,310);for(const x of old.entries)a.deepEqual(offices.get(x.code),x);
 const s=N7.review5bSummary; a.deepEqual(s.addedCodes,['01204']);a.equal(s.previous310Preserved,true);
 const v=require('../geo-municipal-review/review5b-validation-results.json');
 a.equal(v.targetVerified,34);a.equal(v.targetSiteCoverage,35);a.deepEqual(v.remainingTargetCodes,['41202']);
 const x=rows.get('01204'),p=offices.get('01204');a.equal(x.status,'verified-prototype');a.equal(p.facility,'旭川市役所総合庁舎');a.equal(p.license,'CC BY 2.1 JP');a.match(x.supplementReview.sourceCRS,/EPSG:6680/);a.equal(x.supplementReview.apparentDistanceMeters,30.43);a.equal(x.supplementReview.insideBoundary,true);a.deepEqual(p.point,v.results.find(x=>x.code==='01204').matched[0].point);
 const k=v.results.find(x=>x.code==='41202');a.equal(rows.get('41202').status,'hold');a.equal(rows.get('41202').representativePoint,null);a.equal(offices.has('41202'),false);a.equal(k.recentOfficeLabel.distanceMeters,53.9);
 const b=k.buildingChecks.flatMap(x=>x.relevantBuildingPolygons??[]);a.ok(b.some(x=>x.cityPointInside&&!x.recentOfficeLabelInside));a.ok(b.some(x=>!x.cityPointInside&&x.recentOfficeLabelInside));a.ok(!b.some(x=>x.cityPointInside&&x.recentOfficeLabelInside));a.match(k.reason,/共通建物/);
});


test('review7 alternate GSI evidence and exact six-row delta; all 311 prior entries preserved',()=>{
 const cp=require('node:child_process'),oldN=JSON.parse(cp.execFileSync('git',['show','55a9817d06b9a024c8b222c34486d76246e47fdd:geo-municipal-review/national-office-master.json'],{encoding:'utf8',maxBuffer:32*1024*1024})),oldP=JSON.parse(cp.execFileSync('git',['show','55a9817d06b9a024c8b222c34486d76246e47fdd:geo-municipal-review/prototype-office-points.json'],{encoding:'utf8',maxBuffer:32*1024*1024}));
 const v=require('../geo-municipal-review/review7-validation-results.json'),prior=require('../geo-municipal-review/review5-validation-results.json'),oldRows=new Map(oldN.rows.map(x=>[x.code,x])),rows=new Map(N7.rows.map(x=>[x.code,x])),points=new Map(P7.entries.map(x=>[x.code,x]));
 const expected=["13102","30383","30424","31384","31401","36203"],added=new Set(v.addedCodes);a.deepEqual(v.addedCodes,expected);a.equal(oldP.entries.length,311);for(const p of oldP.entries)a.deepEqual(points.get(p.code),p);
 a.equal(v.pairedAudit.length,18);a.equal(v.remainingReview5Held,122);a.equal(v.targetVerified,34);a.equal(v.targetSiteCoverage,35);
 const d=(p,q)=>{const r=Math.PI/180;return 2*6371008.8*Math.asin(Math.sqrt(Math.sin((q[1]-p[1])*r/2)**2+Math.cos(p[1]*r)*Math.cos(q[1]*r)*Math.sin((q[0]-p[0])*r/2)**2));};
 for(const [c,row] of rows){if(!added.has(c)){a.deepEqual(row,oldRows.get(c));continue;}const e=row.supplementReview,b=prior.bulkChecks.find(x=>x.code===c),p=points.get(c),r=v.results.find(x=>x.code===c);a.equal(oldRows.get(c).status,'hold');a.equal(row.status,'verified-prototype');a.equal(e.sourceCode,c);a.equal(e.sourceAddress,e.officialAddress);a.equal(e.insideBoundary,true);a.deepEqual(p.point,b.facilityEvidence.matchedFeature.point);a.equal(p.sourceSHA256,b.facilityEvidence.sha256);a.equal(e.corroborationSHA256,b.vector.sha256);a.ok(d(p.point,b.vector.matchedFeature.point)<=25);a.equal(r.facilityVectorMeters,Math.round(d(p.point,b.vector.matchedFeature.point)*100)/100);a.equal(r.sourceInsideBoundary,true);a.match(p.license,/PDL1.0/);a.equal(groups().has(c),false);}
 a.deepEqual(v.counts,N7.counts);a.deepEqual(N7.review7Summary,v);
});

const read8=name=>JSON.parse(require('node:child_process').execFileSync('git',['show','7f7c83a9bd4799a9684db195b4fab36fb535b0a8:geo-municipal-review/'+name],{encoding:'utf8',maxBuffer:32*1024*1024}));
const N8=read8('national-office-master.json'),P8=read8('prototype-office-points.json');

test('review8 exact verified delta, historical master unchanged outside added codes',()=>{
 const v=require('../geo-municipal-review/review8-validation-results.json'),input=require('../geo-municipal-review/review8-selected-input.json');
 a.deepEqual(v,N8.review8Summary);a.equal(v.candidatePairs,45);a.equal(v.selectedCount,14);a.equal(input.allPairs.length,45);
 const add=new Set(v.addedCodes),old=new Map(N7.rows.map(x=>[x.code,x])),rows=new Map(N8.rows.map(x=>[x.code,x])),entries=new Map(P8.entries.map(x=>[x.code,x]));
 a.equal(N7.rows.length,1892);a.equal(P7.entries.length,317);a.equal(rows.size,1892);a.equal(entries.size,317+add.size);
 a.deepEqual(v.addedCodes,v.results.filter(x=>x.decision==='verified-prototype').map(x=>x.code).sort());a.equal(v.unchangedOtherRows,1892-add.size);
 for(const p of P7.entries)a.deepEqual(entries.get(p.code),p);
 for(const [c,r] of rows){if(!add.has(c)){a.deepEqual(r,old.get(c));continue;}const x=v.results.find(y=>y.code===c),p=entries.get(c),q=input.selected.find(y=>y.code===c);a.ok(['hold','missing'].includes(old.get(c).status));a.equal(r.status,'verified-prototype');a.equal(x.officialAddressMatched,true);a.equal(x.insideBoundary,true);a.equal(x.vectorInsideBoundary,true);a.equal(x.sourceCode,c);a.deepEqual(p.point,q.point);a.deepEqual(r.representativePoint,p.point);a.equal(p.sourceSHA256,q.source.sha256);a.equal(x.vectorSource.sha256,q.vector.sha256);a.equal(x.officialURL,q.official[0]);a.ok(x.distanceMeters<=25);a.match(p.license,/PDL1.0/);}
 a.equal(N8.counts['verified-prototype'],317+add.size);a.equal(v.targetVerified,34);a.deepEqual(v.remainingTargetCodes,['41202']);for(const c of ['41202','32206','46303','46304','47381'])a.equal(entries.has(c),false);
});

test('review9 remaining-candidate exact delta and all 329 prior entries preserved',()=>{
 const v=require('../geo-municipal-review/review9-validation-results.json'),input=require('../geo-municipal-review/review9-selected-input.json');
 a.deepEqual(v,N.review9Summary);a.equal(v.candidatePairsRemainingBefore,33);a.equal(v.selectedCount,30);a.equal(input.deferred.length,3);
 const add=new Set(v.addedCodes),old=new Map(N8.rows.map(x=>[x.code,x])),rows=new Map(N.rows.map(x=>[x.code,x])),entries=new Map(P.entries.map(x=>[x.code,x]));
 a.equal(N8.rows.length,1892);a.equal(P8.entries.length,329);a.equal(rows.size,1892);a.equal(entries.size,329+add.size);
 a.deepEqual(v.addedCodes,v.results.filter(x=>x.decision==='verified-prototype').map(x=>x.code).sort());a.equal(v.unchangedOtherRows,1892-add.size);
 for(const p of P8.entries)a.deepEqual(entries.get(p.code),p);
 for(const [c,r] of rows){if(!add.has(c)){a.deepEqual(r,old.get(c));continue;}const x=v.results.find(y=>y.code===c),p=entries.get(c),q=input.selected.find(y=>y.code===c);a.ok(['hold','missing'].includes(old.get(c).status));a.equal(r.status,'verified-prototype');a.equal(x.officialAddressMatched,true);a.equal(x.insideBoundary,true);a.equal(x.vectorInsideBoundary,true);a.equal(x.sourceCode,c);a.deepEqual(p.point,q.point);a.deepEqual(r.representativePoint,p.point);a.equal(p.sourceSHA256,q.source.sha256);a.equal(x.vectorSource.sha256,q.vector.sha256);a.equal(x.officialURL,q.official[0]);a.ok(x.distanceMeters<=25);a.match(p.license,/PDL1.0/);}
 a.equal(N.counts['verified-prototype'],329+add.size);a.equal(v.targetVerified,34);a.deepEqual(v.remainingTargetCodes,['41202']);for(const c of ['41202','32206','46303','46304','47381',...input.deferred.map(x=>x.code)])a.equal(entries.has(c),false);
});

test('v2 nationwide display-only points and strict evidence preservation',()=>{
  const d=require('../geo-municipal-review/municipal-display-points.json'),old=new Map(P.entries.map(e=>[e.code,e]));
  a.equal(d.displayPolicy,'GEO-MUNICIPAL-PIN-20261207-v2');a.equal(d.entries.length,1892);a.deepEqual(d.entries.map(e=>e.code).sort(),reg.areas.map(e=>e.code).sort());
  a.equal(d.entries.filter(e=>e.state==='verified-prototype').length,358);
  for(const e of d.entries){if(old.has(e.code))a.deepEqual(e,old.get(e.code));else{a.equal(e.state,'approximate-prototype');a.ok(['approximate-p05','approximate-boundary'].includes(e.sourceKind));a.ok(e.attribution&&e.license&&e.sourceSHA256);}}
  for(const c of ['41202','32206','46303','46304','47381'])a.equal(d.entries.find(e=>e.code===c).sourceKind,'approximate-boundary');
  const g=groups(R,d);a.equal(g.size,35);a.equal([...g.values()].filter(x=>x.office).length,35);a.equal(new Set([...g.values()].flatMap(x=>x.sites.map(s=>s.id))).size,36);
  a.equal(groups(R,{...d,displayPolicy:'wrong'}).get('41202').office,null);
  for(const r of R.entries.filter(r=>r.disposition==='hold'))a.ok(![...g.values()].some(x=>x.sites.some(s=>s.id===r.siteId)));
  a.equal(index.sites.size,606);a.equal([...index.sites.values()].filter(s=>s.publicPin).length,565);
});
