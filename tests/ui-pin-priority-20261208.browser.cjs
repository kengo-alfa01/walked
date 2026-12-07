'use strict';
// Real candidate browser rendering. No old coordinate files; synthetic visit/ownership only.
const {test}=require('node:test'),a=require('node:assert/strict'),p=require('node:path');
const {chromium,webkit}=require('playwright');
const root=p.resolve(__dirname,'..'),origin='http://127.0.0.1:8765';
for(const [label,engine,opts] of [['PC',chromium,{viewport:{width:1332,height:717}}],['iPhone',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]])test('pin size and priority '+label,{timeout:180000},async()=>{
 const browser=await engine.launch({headless:true}),ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const f of ['municipalities.topojson','prefectures.topojson'])await page.route('**/'+f,r=>r.fulfill({path:p.join(root,'.qa-assets',f),contentType:'application/json'}));
 await page.route('**/topojson-client@3/dist/topojson-client.min.js',r=>r.fulfill({path:p.join(root,'.qa-assets/topojson-client.min.js'),contentType:'application/javascript'}));
 for(const f of ['leaflet.js','leaflet.css'])await page.route('**/leaflet@1.9.4/dist/'+f,r=>r.fulfill({path:p.join(root,'node_modules/leaflet/dist',f),contentType:f.endsWith('.css')?'text/css':'application/javascript'}));
 await page.route('https://cyberjapandata.gsi.go.jp/**',r=>r.abort());
 await page.route('https://geoshape.ex.nii.ac.jp/**',r=>r.abort());
 const oldId='sg2hist-katsuyori-1562-takato';
 await page.addInitScript(oldId=>{localStorage.setItem('walked_municipal_v2',JSON.stringify({'13209':{first:'2020-01-01',last:'2020-01-01',source:'QA-only'}}));localStorage.setItem('walked_sengoku_cards_v1',JSON.stringify({[oldId]:{at:'2020-01-01',basis:'approved'}}));},oldId);
 try{
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>sengokuV2Catalog?.version==='v2-approved-c-20261207-rights-recovery-95'&&municipalRepData&&state.prefFeatures.length===47&&state.featureById.has('13209')&&window.regionEncyclopedia?.previewArea('13209').status==='open',null,{timeout:60000});
  await page.locator('[data-collection-mode="sengoku"]').click();
  await page.waitForFunction(()=>sengokuPins.getLayers().length===554&&municipalRepUI.markers.length===46);
  const snapshot=()=>page.evaluate(()=>JSON.stringify({...currentBackup(),createdAt:null}));
  const before=await snapshot();
  const read=()=>page.evaluate(()=>{
   const normal=sengokuPins.getLayers(),halos=sengokuPinHalos.getLayers();
   const parent=normal[0]._path.parentNode,order=[...parent.children],rank={'#ca3a3a':1,'#edb42d':2,'#21864e':3};
   const centers=normal.map(m=>({order:order.indexOf(m._path),rank:rank[m.options.fillColor]})).sort((a,b)=>a.order-b.order);
   const byColor=[1,2,3].map(n=>centers.filter(c=>c.rank===n).length);
   const haloBefore=halos.every(m=>order.indexOf(m._path)>=0&&order.indexOf(m._path)<centers[0].order);
   const grey=document.querySelector('.mpin-number'),icon=grey.closest('.mpin-icon'),style=getComputedStyle(grey),legend=document.querySelector('.sengoku-pin-legend');
   const legendOrder=[...legend.querySelectorAll('b')].filter(b=>b.matches('.pin-green,.pin-yellow,.pin-red')||b.closest('#municipalRepLegend')).map(b=>b.closest('#municipalRepLegend')?'grey':b.className);
   return {normal:normal.length,halo:halos.length,grey:municipalRepUI.markers.length,greySites:new Set([...municipalRepUI.groups.values()].flatMap(g=>g.sites.map(s=>s.id))).size,greyMemberships:[...municipalRepUI.groups.values()].reduce((n,g)=>n+g.sites.length,0),
    orderCorrect:centers.every((c,i)=>c.order>=0&&c.rank&&(!i||centers[i-1].rank<=c.rank)),byColor,haloBefore,
    ordinaryZ:Number(map.getPane('sengoku-pins').style.zIndex),greyZ:Number(map.getPane('municipal-representatives').style.zIndex),
    greyWidth:grey.getBoundingClientRect().width,greyHeight:grey.getBoundingClientRect().height,hitWidth:icon.getBoundingClientRect().width,hitHeight:icon.getBoundingClientRect().height,
    font:style.fontSize,border:style.borderTopWidth,background:style.backgroundColor,legendOrder,
    precision:normal.filter(m=>m.options.geoPrecision==='approximate').length,acquired:halos.filter(m=>m.options.fillColor==='#151515').length};
  });
  const check=v=>{a.deepEqual([v.normal,v.halo,v.grey,v.greySites],[554,554,46,47]);a.ok(v.orderCorrect&&v.haloBefore);a.ok(v.byColor.every(n=>n>0));a.ok(v.ordinaryZ>v.greyZ&&v.greyZ>600);a.equal(v.greyHeight,23);a.ok(v.greyWidth>=23&&v.greyWidth<29);a.deepEqual([v.hitWidth,v.hitHeight],[44,44]);a.equal(v.font,'12px');a.equal(v.border,'2px');a.equal(v.background,'rgb(96, 96, 96)');a.deepEqual(v.legendOrder,['pin-green','pin-yellow','pin-red','grey']);a.equal(v.precision,1);};
  const v=await read();console.log('PIN_PRIORITY_METRICS',JSON.stringify({label,...v}));check(v);
  // Choose an actual ordinary/grey overlap in the nationwide view. Test the real sheet ordering;
  // use identifiers only and never print the geographic values.
  const overlap=await page.evaluate(()=>{
   map.setView([36,137],5,{animate:false});
   const project=ll=>map.latLngToContainerPoint(ll),all=sengokuPins.getLayers();
   const ordinary=[...sengokuV2Catalog.sites.values()].filter(s=>s.publicPin&&Array.isArray(s.point));
   const groups=[...municipalRepUI.groups.values()].filter(g=>g.office);
   const nearby=(a,b)=>{const p=project(a),q=project(b);return Math.hypot(p.x-q.x,p.y-q.y)<=34;};
   const grey=groups.map(g=>({kind:'grey',label:g.office.name+'の位置非表示史跡（'+g.sites.length+'件）',latlng:L.latLng(g.office.point[1],g.office.point[0]),rank:3,code:g.code}));
   const colors=ordinary.map(s=>({kind:'ordinary',label:s.name,latlng:L.latLng(s.point[1],s.point[0]),rank:({green:0,yellow:1,red:2})[SengokuPinDisplay.statusFor(s,SengokuPinApprovedV2)],site:s}));
   const center=colors.find(c=>grey.some(g=>nearby(c.latlng,g.latlng))&&new Set([...colors,...grey].filter(x=>nearby(c.latlng,x.latlng)).map(x=>x.rank)).size===4);
   if(!center)return {found:false};
   municipalRepUI.openOrdinary(center.site,center.latlng);
   const expected=[...grey,...colors].filter(x=>nearby(center.latlng,x.latlng)).sort((a,b)=>a.rank-b.rank);
   const labels=[...document.querySelectorAll('#sengokuPinSheet .mpin-choice')].map(e=>e.textContent);
   return {found:true,ordered:JSON.stringify(labels)===JSON.stringify(expected.map(x=>x.label)),allFour:new Set(expected.map(x=>x.rank)).size===4,greyCode:expected.find(x=>x.kind==='grey')?.code,greyLabel:expected.find(x=>x.kind==='grey')?.label};
  });
  a.ok(overlap.found&&overlap.ordered&&overlap.allFour);
  await page.locator('#sengokuPinSheet .mpin-choice').filter({hasText:overlap.greyLabel}).first().click();
  a.match(await page.locator('#sengokuPinSheet').textContent(),/概略的な代表点です/);
  a.ok(await page.locator('#sengokuPinSheet [data-site-id]').count()>0);
  await page.locator('#sengokuPinSheet [data-site-id]').first().click();
  a.match(await page.locator('#sengokuPinSheet').textContent(),/概略的な代表点です/);
  await page.locator('#sengokuPinSheet .sps-close').click();
  a.equal(await snapshot(),before);
  await page.locator('[data-collection-mode="regional"]').click();
  a.equal(await page.evaluate(()=>sengokuPins.getLayers().length+municipalRepUI.markers.length),0);
  await page.locator('[data-collection-mode="sengoku"]').click();
  check(await read());
  await page.evaluate(()=>{map.setZoom(7,{animate:false});refreshSengokuPins()});
  check(await read());
  a.equal(await snapshot(),before);a.deepEqual(errors,[]);
  console.log('PIN_PRIORITY_PASS',JSON.stringify({label,normal:v.normal,grey:v.grey,greySites:v.greySites,greyHeight:v.greyHeight,touchTarget:v.hitWidth,ordinaryZ:v.ordinaryZ,greyZ:v.greyZ,orderCorrect:v.orderCorrect,overlapFourColors:true,overlapChoiceAndDetails:true,modeZoomRedraw:true,storagePreserved:true,precision:v.precision}));
 }finally{await browser.close();}
});
