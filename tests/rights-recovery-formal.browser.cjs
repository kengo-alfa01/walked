'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {webkit,chromium}=require('playwright'),q=require('../docs/rights-recovery/20261207-approved-position-scope.json'),root=path.resolve(__dirname,'..');
for(const [label,engine,opts] of [['PC',chromium,{viewport:{width:1332,height:717}}],['iPhone',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]])test('formal rights recovery '+label,{timeout:180000},async()=>{
 const browser=await engine.launch({headless:true}),ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 await page.route('**/municipalities.topojson',r=>r.fulfill({path:path.join(root,'.qa-assets/municipalities.topojson'),contentType:'application/json'}));
 await page.route('**/topojson-client@3/dist/topojson-client.min.js',r=>r.fulfill({path:path.join(root,'.qa-assets/topojson-client.min.js'),contentType:'application/javascript'}));
 await page.route('**/leaflet@1.9.4/dist/leaflet.js',r=>r.fulfill({path:path.join(root,'node_modules/leaflet/dist/leaflet.js'),contentType:'application/javascript'}));
 await page.route('**/leaflet@1.9.4/dist/leaflet.css',r=>r.fulfill({path:path.join(root,'node_modules/leaflet/dist/leaflet.css'),contentType:'text/css'}));
 await page.route('**/prefectures.topojson',r=>r.abort());
 // Synthetic prior earned data only, not the user's actual visits.
 const oldId='sg2hist-katsuyori-1562-takato',oldRecord={at:'2020-01-01',basis:'approved'};
 await page.addInitScript(({oldId,oldRecord})=>{localStorage.setItem('walked_municipal_v2','{}');localStorage.setItem('walked_sengoku_cards_v1',JSON.stringify({[oldId]:oldRecord}))},{oldId,oldRecord});
 try{
  await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof municipalRepData!=='undefined'&&municipalRepData&&sengokuV2Catalog?.version==='v2-approved-c-20261207-rights-recovery-95'&&state.featureById.has('13209'));
  await page.locator('[data-collection-mode="sengoku"]').click();
  await page.waitForFunction(()=>municipalRepUI.markers.length===46);
  const result=await page.evaluate(({targets,excludedGrey,oldId})=>{
   const groups=[...municipalRepUI.groups.values()],siteIds=new Set(groups.flatMap(g=>g.sites.map(s=>s.id)));
   return {counts:[sengokuV2Catalog.people.size,sengokuV2Catalog.histories.size,sengokuV2Catalog.sites.size,sengokuPins.getLayers().length,sengokuPinHalos.getLayers().length,groups.length,siteIds.size],valid:targets.every(t=>{const s=sengokuV2Catalog.sites.get(t.siteId);return s.publicPin===false&&s.point===null&&!s.pinReview&&!s.pinApproval&&!s.pinApprovalText&&s.approval.sheetRow===t.approval.sheetRow&&s.approval.version===t.approval.version&&municipalRepUI.groups.get(t.code).sites.some(x=>x.id===t.siteId)}),excluded:excludedGrey.every(id=>!siteIds.has(id)),old:sengokuFound[oldId],related:[...sengokuV2Catalog.sites.values()].filter(s=>s.relatedOnly).length,storage:JSON.stringify(Object.entries(localStorage).sort()),backup:JSON.stringify({...currentBackup(),createdAt:null})};
  },{targets:q.targets,excludedGrey:q.excludedGrey,oldId});
  a.deepEqual(result.counts,[95,1699,606,554,554,46,47]);a.equal(result.valid,true);a.equal(result.excluded,true);a.equal(result.related,103);a.deepEqual(result.old,oldRecord);
  for(const t of q.targets){
   a.equal(await page.evaluate(c=>municipalRepUI.openGroup(c),t.code),true);
   a.match(await page.locator('#sengokuPinSheet').textContent(),/概略的な代表点です。史跡や役場の正確な所在地を示すものではありません。/);
   await page.locator('#sengokuPinSheet [data-site-id="'+t.siteId+'"]').click();
   a.match(await page.locator('#sengokuPinSheetTitle').textContent(),new RegExp(t.name.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')));
   a.doesNotMatch(await page.locator('#sengokuPinSheet').textContent(),/緯度|経度|100m接近|現在地から|MapFan/i);
   await page.getByRole('button',{name:'一覧に戻る'}).click();
   await page.locator('#sengokuPinSheet .sps-close').click();
  }
  // No visit, ownership, or backup mutation from eleven site detail views.
  a.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),result.storage);
  a.equal(await page.evaluate(()=>JSON.stringify({...currentBackup(),createdAt:null})),result.backup);
  // Exercise real map pointer for Kurokawa's new display-only representative.
  const t=q.targets.find(x=>x.managementRow===52);
  await page.locator('[data-mode="municipal"]').click();
  await page.waitForFunction(()=>state.mode==='municipal'&&state.featureById.size>=1892);
  const title=await page.evaluate(c=>municipalRepUI.groups.get(c).office.name,t.code);
  const marker=page.locator('.mpin-icon[title^="'+title+'の位置非表示史跡"]');
  // Fit after the asynchronous mode load. Use the actual map centre and a real
  // pointer/touch action, not a direct invocation of the marker's click handler.
  await page.locator('#map').scrollIntoViewIfNeeded();
  for(let n=0;n<3;n++){
   await page.evaluate(code=>{const g=municipalRepUI.groups.get(code);document.querySelector('#map').scrollIntoView({block:'center',behavior:'instant'});map.stop();map.invalidateSize({pan:false});map.setView([g.office.point[1],g.office.point[0]],14,{animate:false});},t.code);
   try{await page.waitForFunction(title=>{const m=[...document.querySelectorAll('.mpin-icon')].find(e=>e.title.startsWith(title+'の位置非表示史跡'));if(!m)return false;const r=m.getBoundingClientRect(),b=document.querySelector('#map').getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=Math.max(0,b.left)&&r.right<=Math.min(innerWidth,b.right)&&r.top>=Math.max(0,b.top)&&r.bottom<=Math.min(innerHeight,b.bottom)},title,{timeout:5000});break;}catch(e){if(n===2)throw e;}
  }
  if(label==='iPhone')await marker.tap();else await marker.click();
  if((await page.locator('#sengokuPinSheetTitle').textContent())==='ピンを選択')await page.locator('#sengokuPinSheet .mpin-choice').filter({hasText:title+'の位置非表示史跡'}).click();
  a.equal(await page.locator('#sengokuPinSheet [data-site-id="'+t.siteId+'"]').count(),1);
  const style=await marker.locator('.mpin-number').evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.borderTopColor,s.borderTopWidth]});
  a.deepEqual(style,['rgb(96, 96, 96)','rgb(255, 255, 255)','2px']);
  fs.mkdirSync('.qa-artifacts',{recursive:true});await page.screenshot({path:'.qa-artifacts/rights-'+label+'-grey.png'});
  await page.locator('#sengokuPinSheet .sps-close').click();
  const personFilter=await page.evaluate(t=>{state.visited[t.code]={first:'2020-01-01',last:'2020-01-01',source:'QA-only'};reconcileSengokuVisits();if(countOwned(t.approval.personId)===0&&!collectedRelatedSengokuSites(t.approval.personId).length)throw Error('QA fixture requires an earned card or related site');showSengokuPerson({id:t.approval.personId,name:sengokuV2Catalog.people.get(t.approval.personId).name});return municipalRepUI.groups.get(t.code)?.sites.some(s=>s.id===t.siteId)&&[...municipalRepUI.groups.values()].every(g=>g.sites.every(s=>MunicipalRepresentativePins.relatedPeople(sengokuV2Catalog,sengokuV2Catalog.sites.get(s.id)).includes(t.approval.personId)))},t);
  a.equal(personFilter,true);
  await page.evaluate(()=>{selectedSengokuPersonId=null;refreshSengokuPins()});
  await page.locator('[data-collection-mode="regional"]').click();
  a.equal(await page.evaluate(()=>municipalRepUI.markers.length),0);
  // Regional content must stay locked before a visit. The synthetic Kurokawa
  // visit above is not Machida and only a persisted record unlocks this mode.
  await page.waitForFunction(()=>window.regionEncyclopedia?.previewArea('13209').status==='locked');
  a.equal(await page.evaluate(()=>regionEncyclopedia.openArea('13209')),'locked');
  const visitSaved=await page.evaluate(()=>{const added=mark('13209','QA-only','2020-01-01');persist();return added&&!!JSON.parse(localStorage.getItem('walked_municipal_v2')||'{}')['13209']});
  a.equal(visitSaved,true);
  await page.waitForFunction(()=>window.regionEncyclopedia?.previewArea('13209').status==='open');
  const regional=await page.evaluate(()=>({items:regionEncyclopedia.previewArea('13209').items.length,open:regionEncyclopedia.openArea('13209')}));
  a.ok(regional.items>0);a.equal(regional.open,'open');
  await page.locator('[data-collection-mode="sengoku"]').click();
  a.equal(await page.evaluate(()=>municipalRepUI.markers.length),46);
  a.equal(await page.evaluate(()=>sengokuPins.getLayers().length),554);
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+4),false);
  a.ok(requests.some(x=>x.includes('/approved-c-20261207-rights-recovery-95.json')));
  a.ok(!requests.some(x=>x.includes('/approved-c-20261206-normal-soma-95.json')||x.includes('/site-approval-review.json')));
  a.deepEqual(errors,[]);
  console.log('RIGHTS_FORMAL_BROWSER_PASS',label,JSON.stringify({ordinary:554,grey:46,greySites:47,checkedNew:11,regional,backupPreserved:true}));
 }finally{await browser.close();}
});
