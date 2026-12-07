'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {webkit,chromium}=require('playwright');const root=path.resolve(__dirname,'..');
for(const [label,engine,opts] of [['PC',chromium,{viewport:{width:1332,height:717}}],['iPhone',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]])test('municipal representative actual '+label,{timeout:180000},async()=>{
 const browser=await engine.launch({headless:true}),ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/municipalities.topojson',r=>r.fulfill({path:path.join(root,'.qa-assets/municipalities.topojson'),contentType:'application/json'}));
 await page.route('**/topojson-client@3/dist/topojson-client.min.js',r=>r.fulfill({path:path.join(root,'.qa-assets/topojson-client.min.js'),contentType:'application/javascript'}));
 await page.route('**/leaflet@1.9.4/dist/leaflet.js',r=>r.fulfill({path:path.join(root,'node_modules/leaflet/dist/leaflet.js'),contentType:'application/javascript'}));
 await page.route('**/leaflet@1.9.4/dist/leaflet.css',r=>r.fulfill({path:path.join(root,'node_modules/leaflet/dist/leaflet.css'),contentType:'text/css'}));
 await page.route('**/prefectures.topojson',r=>r.abort());
 await page.addInitScript(()=>{localStorage.setItem('walked_municipal_v2','{}');localStorage.setItem('walked_sengoku_cards_v1','{}')});
 try{
  await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof municipalRepData!=='undefined'&&municipalRepData&&sengokuV2Catalog?.sites.size===606&&state.featureById.has('13209'));
  await page.locator('[data-collection-mode="sengoku"]').click();
  await page.waitForFunction(()=>municipalRepUI.markers.length===35);
  // Use the nationwide municipality view before focusing the office. Late asynchronous nearby-boundary loads must not refit the map.
  await page.locator('[data-mode="municipal"]').click();
  await page.locator('#map').scrollIntoViewIfNeeded();
  await page.evaluate(()=>{document.querySelector('#map').scrollIntoView({block:'center',behavior:'instant'});map.invalidateSize({pan:false});});
  const initial=await page.evaluate(()=>{
    const g=[...municipalRepUI.groups.values()].filter(g=>g.office&&g.sites.length>1)[0];
    map.stop();map.setView([g.office.point[1],g.office.point[0]],15,{animate:false});
    return {code:g.code,site:g.sites[0].id,total:g.sites.length,all:municipalRepUI.groups.size,normal:sengokuPins.getLayers().length,markers:municipalRepUI.markers.length,before:JSON.stringify({...currentBackup(),createdAt:null}),storage:JSON.stringify(Object.entries(localStorage).sort()),old:JSON.stringify([...sengokuV2Catalog.sites.values()].map(s=>[s.siteId,s.publicPin,s.point]))}
  });a.equal(initial.all,35);a.equal(initial.normal,565);a.equal(initial.markers,35);
  a.equal(await page.evaluate(()=>municipalRepUI.openGroup('41202')),true);
  a.match(await page.locator('#sengokuPinSheet').textContent(),/概略的な代表点です。史跡や役場の正確な所在地を示すものではありません。/);
  a.match(await page.locator('#sengokuPinSheet').textContent(),/区域内の代表点/);
  await page.locator('#sengokuPinSheet .sps-close').click();
  // New official source and corroborated P05 point must be display-only.
  for(const code of ['37201','40203','07209']){
   a.equal(await page.evaluate(c=>municipalRepUI.openGroup(c),code),true);
   a.match(await page.locator('#sengokuPinSheet').textContent(),code==='37201'?/高松市「市役所・市民サービスセンター」/:code==='07209'?/国土地理院「地名情報（公共施設）」/:/国土交通省「国土数値情報/);
   await page.locator('#sengokuPinSheet .sps-close').click();
  }
  a.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),initial.storage);
  // Source-credit sheet opens and closes can move the viewport. Recenter the real map immediately before the pointer test; do not alter runtime state or bypass a pointer.
  await page.locator('#map').scrollIntoViewIfNeeded();
  await page.evaluate(code=>{const g=municipalRepUI.groups.get(code);document.querySelector('#map').scrollIntoView({block:'center',behavior:'instant'});map.stop();map.invalidateSize({pan:false});map.setView([g.office.point[1],g.office.point[0]],15,{animate:false});},initial.code);
  // Test real pointer activation at the office, including an overlap chooser if necessary.
  const officeTitle=await page.evaluate(code=>municipalRepUI.groups.get(code).office.name,initial.code);
  const marker=page.locator('.mpin-icon').filter({hasText:String(initial.total)}).and(page.locator('[title^="'+officeTitle+'の位置非表示史跡"]'));
  await marker.scrollIntoViewIfNeeded();
  await page.waitForFunction(title=>{const e=[...document.querySelectorAll('.mpin-icon')].find(x=>x.title.startsWith(title+'の'));if(!e)return false;const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight},officeTitle);
  if(label==='iPhone')await marker.tap();else await marker.click();
  if((await page.locator('#sengokuPinSheetTitle').textContent())==='ピンを選択')await page.locator('#sengokuPinSheet .mpin-choice').filter({hasText:officeTitle+'の位置非表示史跡'}).click();
  a.match(await page.locator('#sengokuPinSheetTitle').textContent(),new RegExp(officeTitle));
  a.match(await page.locator('#sengokuPinSheet').textContent(),/このピンは自治体を示す概略的な代表点です。史跡や役場の正確な所在地を示すものではありません。/);
  a.equal(await page.locator('#sengokuPinSheet [data-site-id]').count(),initial.total);
  a.match(await page.locator('#sengokuPinSheet').textContent(),new RegExp('獲得済み 0 / '+initial.total));
  const visual=await marker.locator('.mpin-number').evaluate(el=>{const s=getComputedStyle(el);return [el.textContent,s.backgroundColor,s.borderTopColor,s.borderTopWidth,s.color]});
  a.deepEqual(visual,[String(initial.total),'rgb(96, 96, 96)','rgb(255, 255, 255)','2px','rgb(255, 255, 255)']);
  fs.mkdirSync('.qa-artifacts',{recursive:true});await page.screenshot({path:'.qa-artifacts/'+label+'-list.png'});
  await page.locator('#sengokuPinSheet [data-site-id]').first().click();
  a.match(await page.locator('#sengokuPinSheet').textContent(),/一覧に戻る/);
  a.doesNotMatch(await page.locator('#sengokuPinSheet').textContent(),/緯度|経度|現在地から|100m接近/);
  await page.getByRole('button',{name:'一覧に戻る'}).click();a.equal(await page.locator('#sengokuPinSheet [data-site-id]').count(),initial.total);
  await page.locator('#sengokuPinSheet .sps-close').click();
  a.equal(await page.evaluate(()=>JSON.stringify({...currentBackup(),createdAt:null})),initial.before);
  a.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),initial.storage);
  const stateAfter=await page.evaluate(({code,site})=>{
    state.visited[code]={first:'2020-01-01',last:'2020-01-01',source:'QA'};reconcileSengokuVisits();
    const g=municipalRepUI.groups.get(code),s=sengokuV2Catalog.sites.get(site),pid=MunicipalRepresentativePins.relatedPeople(sengokuV2Catalog,s)[0];
    municipalRepUI.openGroup(code);
    return {owned:g.sites.filter(x=>x.acquired).length,total:g.sites.length,style:municipalRepUI.markers.find(m=>m.options.title.startsWith(g.office.name+'の')).getElement().querySelector('.mpin-number').textContent,pid}
  },initial);
  a.equal(stateAfter.owned,initial.total);a.equal(stateAfter.total,initial.total);a.equal(stateAfter.style,String(initial.total));a.match(await page.locator('#sengokuPinSheet').textContent(),new RegExp('獲得済み '+initial.total+' / '+initial.total));
  await page.locator('#sengokuPinSheet .sps-close').click();
  const filter=await page.evaluate(({pid})=>{showSengokuPerson({id:pid,name:sengokuV2Catalog.people.get(pid).name});return selectedSengokuPersonId===pid&&municipalRepUI.groups.size>0&&[...municipalRepUI.groups.values()].every(g=>g.sites.every(x=>MunicipalRepresentativePins.relatedPeople(sengokuV2Catalog,sengokuV2Catalog.sites.get(x.id)).includes(pid)))},stateAfter);
  a.ok(filter);
  // Partial acquisition is a display-only in-memory fixture; do not mutate visits or storage.
  const partial=await page.evaluate(()=>{selectedSengokuPersonId=null;refreshSengokuPins();const g=[...municipalRepUI.groups.values()].find(g=>g.office&&g.sites.length>1),before=JSON.stringify(Object.entries(localStorage).sort());municipalRepUI.refresh(sengokuV2Catalog,municipalRepData.review,municipalRepData.points,null,new Set([g.sites[0].id]),[]);municipalRepUI.openGroup(g.code);const marker=municipalRepUI.markers.find(m=>m.options.title.startsWith(g.office.name+'の'));const el=marker.getElement().querySelector('.mpin-number'),s=getComputedStyle(el);return {total:g.sites.length,number:el.textContent,background:s.backgroundColor,border:s.borderTopColor,storage:before===JSON.stringify(Object.entries(localStorage).sort())}});
  a.deepEqual([partial.number,partial.background,partial.border,partial.storage],[String(partial.total),'rgb(96, 96, 96)','rgb(255, 255, 255)',true]);a.match(await page.locator('#sengokuPinSheet').textContent(),new RegExp('獲得済み 1 / '+partial.total));await page.locator('#sengokuPinSheet .sps-close').click();
  // Synthetic coincident office points in memory only; test chooser and both choices.
  const overlap=await page.evaluate(()=>{
   selectedSengokuPersonId=null;refreshSengokuPins();
   const eligible=municipalRepData.points.entries.filter(o=>municipalRepUI.groups.has(o.code)).slice(0,2);if(eligible.length!==2)throw Error('overlap fixture needs two displayed groups');const entries=eligible.map(o=>({...o,point:eligible[0].point.slice()}));
   municipalRepUI.refresh(sengokuV2Catalog,municipalRepData.review,{...municipalRepData.points,entries},null,new Set(),[]);
   municipalRepUI.markers[0].fire('click');return {title:sitePinSheet.element.querySelector('.sps-title').textContent,choices:sitePinSheet.element.querySelectorAll('.mpin-choice').length};
  });
  a.deepEqual(overlap,{title:'ピンを選択',choices:2});
  await page.locator('#sengokuPinSheet .mpin-choice').nth(1).click();a.notEqual(await page.locator('#sengokuPinSheetTitle').textContent(),'ピンを選択');
  await page.locator('#sengokuPinSheet .sps-close').click();await page.evaluate(()=>refreshSengokuPins());
  await page.locator('[data-collection-mode="regional"]').click();a.equal(await page.evaluate(()=>municipalRepUI.markers.length),0);
  await page.locator('[data-collection-mode="sengoku"]').click();a.equal(await page.evaluate(()=>municipalRepUI.markers.length),35);
  a.equal(await page.evaluate(()=>JSON.stringify([...sengokuV2Catalog.sites.values()].map(s=>[s.siteId,s.publicPin,s.point]))),initial.old);
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+4),false);
  a.deepEqual(errors,[]);console.log('MUNICIPAL_REP_BROWSER_PASS',label,JSON.stringify({markers:initial.markers,groups:initial.all,ordinary:initial.normal,siteTotal:initial.total,overlap:overlap.choices,ownership:stateAfter.owned}));
 }finally{await browser.close();}
});
