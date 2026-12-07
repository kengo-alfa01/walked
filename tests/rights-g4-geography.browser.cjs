'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),p=require('node:path');
const {chromium,webkit}=require('playwright');
const {scope}=require('../scripts/project-rights-g4-six-links.cjs');
const root=p.resolve(__dirname,'..'),origin='http://127.0.0.1:8765';
for(const [label,engine,opts] of [['PC',chromium,{viewport:{width:1332,height:717}}],['iPhone',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]])test('G4 all geography modes '+label,{timeout:180000},async()=>{
 const browser=await engine.launch({headless:true});const context=await browser.newContext(opts);const page=await context.newPage(),errors=[],responses=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(origin))responses.push({path:new URL(r.url()).pathname,status:r.status()})});
 // Same pinned public boundary assets as the runtime, served locally for repeatable QA.
 for(const f of ['municipalities.topojson','prefectures.topojson'])await page.route('**/'+f,r=>r.fulfill({path:p.join(root,'.qa-assets',f),contentType:'application/json'}));
 await page.route('**/topojson-client@3/dist/topojson-client.min.js',r=>r.fulfill({path:p.join(root,'.qa-assets/topojson-client.min.js'),contentType:'application/javascript'}));
 for(const f of ['leaflet.js','leaflet.css'])await page.route('**/leaflet@1.9.4/dist/'+f,r=>r.fulfill({path:p.join(root,'node_modules/leaflet/dist',f),contentType:f.endsWith('.css')?'text/css':'application/javascript'}));
 // Local bundled town boundaries must work without the remote fallback. Raster tiles are outside this QA.
 await page.route('https://geoshape.ex.nii.ac.jp/**',r=>r.abort());
 await page.route('https://cyberjapandata.gsi.go.jp/**',r=>r.abort());
 const record={first:'2020-01-01',last:'2020-01-01',source:'QA-only'};
 const oldId='sg2hist-katsuyori-1562-takato',oldRecord={at:'2020-01-01',basis:'approved'};
 // This is a display regression, not an acquisition test. Seed valid synthetic previously-earned cards for the six approved IDs, without altering real data or award rules.
 const earnedIds=scope.map(t=>t.historyId);
 await page.addInitScript(({record,oldId,oldRecord,earnedIds})=>{
  localStorage.setItem('walked_municipal_v2',JSON.stringify({'13209':record,'14151':record,'22102':record,'04101':record,'26101':record,'07202':record}));
  localStorage.setItem('walked_sengoku_cards_v1',JSON.stringify(Object.fromEntries([oldId,...earnedIds].map(id=>[id,{...oldRecord}]))));
  localStorage.setItem('walked_home_base_v1',JSON.stringify('13209'));
 },{record,oldId,oldRecord,earnedIds});
 const result={label};
 try{
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>state.prefFeatures.length===47&&state.featureById.has('13201')&&state.featureById.has('13209')&&state.machida.length>=100&&state.sagamihara.length>=90&&titleRegistry?.areas?.length===1892&&sengokuV2Catalog?.version==='v2-approved-c-20261207-rights-recovery-95'&&municipalRepData,{timeout:60000});
  await page.waitForFunction(()=>window.regionEncyclopedia?.previewArea('13209').status==='open');
  const snapshot=()=>page.evaluate(()=>JSON.stringify({...currentBackup(),createdAt:null}));
  const baseline=await snapshot();
  for(const mode of ['prefecture','municipal','nearby']){
   await page.locator('[data-mode="'+mode+'"]').click();
   await page.waitForFunction(m=>state.mode===m&&state.activeGroup&&state.activeGroup.getLayers().length>0,mode);
   const v=await page.evaluate(m=>({count:state.activeGroup.getLayers().length,expected:m==='prefecture'?state.prefFeatures.length:m==='municipal'?state.features.length:state.machida.length+state.sagamihara.length,pressed:document.querySelector('[data-mode="'+m+'"]').getAttribute('aria-pressed'),machida:state.machida.length,sagamihara:state.sagamihara.length}),mode);
   a.equal(v.count,v.expected);a.equal(v.pressed,'true');
   if(mode==='prefecture')a.equal(v.count,47);
   if(mode==='municipal')a.ok(v.count>=1892);
   if(mode==='nearby'){a.ok(v.machida>=100);a.ok(v.sagamihara>=90);}
   result[mode]=v.count;
  }
  // Hachioji is a bundled nationwide-detail asset; exercise real loading and rendering.
  const n=await page.evaluate(async()=>{const f=await loadTownForCode('13201');return f.length;});
  a.ok(n>0);a.ok(responses.some(x=>x.path==='/town-data/13201.topojson'&&x.status===200));
  await page.locator('[data-mode="nationwideDetail"]').click();
  // On a mobile viewport, the mode click may scroll or resize the map while its
  // first asynchronous detail refresh is pending. Check actual rendered layers,
  // after settling the visible map and using the normal Leaflet move/zoom events.
  await page.locator('#map').scrollIntoViewIfNeeded();
  let rendered=false;
  for(let attempt=0;attempt<3;attempt++){
   await page.evaluate(i=>{document.querySelector('#map').scrollIntoView({block:'center',behavior:'instant'});map.stop();map.invalidateSize({pan:false});const f=state.nationCache.get('13201')[0];const b=bboxOfFeature(f);map.setView([(b[1]+b[3])/2,(b[0]+b[2])/2],i%2===0?13:14,{animate:false});},attempt);
   try{await page.waitForFunction(()=>state.mode==='nationwideDetail'&&state.detailGroup&&state.detailGroup.getLayers().some(l=>l.feature?.properties?.WALKED_MUNICIPAL_CODE==='13201'),null,{timeout:12000});rendered=true;break;}catch(e){if(e.name!=='TimeoutError')throw e;}
  }
  if(!rendered){const d=await page.evaluate(()=>{const f=state.nationCache.get('13201')?.[0],bounds=map.getBounds();return {mode:state.mode,zoom:map.getZoom(),mapSize:[map.getSize().x,map.getSize().y],targetInView:!!f&&intersectsBox(bboxOfFeature(f),bounds),targetCache:state.nationCache.get('13201')?.length||0,detailLayers:state.detailGroup?.getLayers().length||0,detailTargetLayers:state.detailGroup?.getLayers().filter(l=>l.feature?.properties?.WALKED_MUNICIPAL_CODE==='13201').length||0,targetError:state.nationErrors.has('13201')};});throw Error('Hachioji render not reached: '+JSON.stringify(d));}
  result.nationwideDetail=await page.evaluate(()=>state.detailGroup.getLayers().filter(l=>l.feature?.properties?.WALKED_MUNICIPAL_CODE==='13201').length);
  a.ok(result.nationwideDetail>0);
  // Both collection modes remain functional after switching all four map modes.
  await page.locator('[data-mode="municipal"]').click();
  await page.locator('[data-collection-mode="sengoku"]').click();
  await page.waitForFunction(()=>sengokuPins.getLayers().length===554&&municipalRepUI.markers.length===46);
  await page.locator('[data-collection-mode="regional"]').click();
  a.equal(await page.evaluate(()=>municipalRepUI.markers.length),0);
  a.equal(await page.evaluate(()=>regionEncyclopedia.previewArea('13209').status),'open');
  await page.locator('[data-collection-mode="sengoku"]').click();
  await page.waitForFunction(()=>sengokuPins.getLayers().length===554&&municipalRepUI.markers.length===46);
  // Read each actual earned history card's displayed sources (never follow the links).
  const checks=await page.evaluate(scope=>scope.map(t=>{
   const h=sengokuV2Catalog.histories.get(t.historyId);
   if(!h||!ownsSengokuCard(h.historyId))throw Error('six-link fixture missing earned history: '+t.historyId);
   const p=sengokuV2Catalog.people.get(h.personId);showSengokuPerson({id:p.personId,name:p.name});
   const rows=[...document.querySelectorAll('#sengokuDetail .sengoku-era')].filter(r=>r.textContent.includes(h.title)&&r.textContent.includes(h.text));
   if(rows.length!==1)throw Error('six-link history DOM not unique');
   const urls=[...rows[0].querySelectorAll('.sengoku-source-links a')].map(e=>e.getAttribute('href'));
   return {historyId:t.historyId,count:urls.length,match:JSON.stringify(urls)===JSON.stringify(h.sourceUrls),oldAbsent:urls.every(u=>!u.includes('mapfan.com')),sourceIdPreserved:h.sourceIds.includes(t.sourceId)};
  }),scope);
  a.equal(checks.length,6);a.ok(checks.every((x,i)=>x.count===scope[i].retainedUrls&&x.match&&x.oldAbsent&&x.sourceIdPreserved));
  result.linksChecked=checks.length;result.retainedLinks=checks.reduce((n,x)=>n+x.count,0);
  a.equal(result.retainedLinks,26);
  // Switching maps and collections must not write or discard ownership, visits, titles or home base.
  a.equal(await snapshot(),baseline);
  a.equal(await page.evaluate(()=>homeBaseCode),'13209');
  a.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+4),false);
  a.deepEqual(errors,[]);
  for(const f of ['machida-boundaries.topojson','sagamihara-14151.topojson','sagamihara-14152.topojson','sagamihara-14153.topojson'])a.ok(responses.some(x=>x.path==='/'+f&&x.status===200),'missing local boundary '+f);
  result.storagePreserved=true;result.collectionModes=2;result.bundledHachioji=n;result.rasterTilesTested=false;
  console.log('G4_GEOGRAPHY_PASS',JSON.stringify(result));
 }finally{await browser.close();}
});
