'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {webkit,chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
for(const [label,engine,opts] of [['Desktop Chromium',chromium,{viewport:{width:1332,height:717}}],['iPhone WebKit',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]])test('fixed candidate cross-mode restore '+label,{timeout:180000},async()=>{
 const browser=await engine.launch({headless:true}),ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.route('**/municipalities.topojson',r=>r.fulfill({path:path.join(root,'.qa-assets/municipalities.topojson'),contentType:'application/json'}));
 await page.route('**/topojson-client@3/dist/topojson-client.min.js',r=>r.fulfill({path:path.join(root,'.qa-assets/topojson-client.min.js'),contentType:'application/javascript'}));
 await page.route('**/leaflet@1.9.4/dist/leaflet.js',r=>r.fulfill({path:path.join(root,'node_modules/leaflet/dist/leaflet.js'),contentType:'application/javascript'}));
 await page.route('**/leaflet@1.9.4/dist/leaflet.css',r=>r.fulfill({path:path.join(root,'node_modules/leaflet/dist/leaflet.css'),contentType:'text/css'}));
 await page.route('**/prefectures.topojson',r=>r.abort());
 const oldId='sg2hist-katsuyori-1562-takato',oldRecord={at:'2020-01-01',basis:'approved'},visit={first:'2020-01-02',last:'2020-01-02',source:'QA'};
 try{
 await page.goto('https://kengo-alfa01.github.io/walked/index.html?grant=RELEASE-GRANT-20261206-01',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof sengokuV2Catalog!=='undefined'&&sengokuV2Catalog?.version==='v2-approved-c-20261206-recovery-v2-94'&&window.regionEncyclopedia?.previewArea('13209').status==='locked',{timeout:60000});
 await page.locator('[data-collection-mode="regional"]').click();
 assert.equal(await page.locator('#regionalPanel').evaluate(e=>e.hidden),false);
 assert.equal(await page.locator('#sengokuPanel').evaluate(e=>e.hidden),true);
 const backup={format:'walked-backup-v3',visited:{'13209':visit},cards:{[oldId]:oldRecord},titles:{awards:{},selected:null}};
 await page.locator('#restoreFile').setInputFiles({name:'qa-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await page.waitForFunction(()=>window.regionEncyclopedia.previewArea('13209').status==='open'&&currentBackup().visited['13209']?.first==='2020-01-02',{timeout:30000});
 const first=await page.evaluate(({oldId})=>({area:window.regionEncyclopedia.previewArea('13209'),locked:window.regionEncyclopedia.previewArea('12221'),card:currentBackup().cards[oldId],visit:currentBackup().visited['13209'],format:currentBackup().format}),{oldId});
 assert.equal(first.area.name,'町田市');assert(first.area.items.length>0);assert.equal(first.locked.status,'locked');assert.equal(first.locked.items,undefined);assert.deepEqual(first.card,oldRecord);assert.deepEqual(first.visit,visit);assert.equal(first.format,'walked-backup-v4');
 await page.locator('[data-collection-mode="sengoku"]').click();
 await page.waitForFunction(()=>sengokuPins.getLayers().length===556,{timeout:30000});
 assert.equal(await page.locator('#sengokuPanel').evaluate(e=>e.hidden),false);
 assert.equal(await page.locator('#regionalPanel').evaluate(e=>e.hidden),true);
 await page.locator('[data-collection-mode="regional"]').click();
 const after=await page.evaluate(({oldId})=>({area:window.regionEncyclopedia.previewArea('13209'),locked:window.regionEncyclopedia.previewArea('12221'),card:currentBackup().cards[oldId],visit:currentBackup().visited['13209'],format:currentBackup().format}),{oldId});
 assert.deepEqual(after,first);assert.deepEqual(errors,[]);
 console.log('CROSSMODE_RESTORE_PASS',label,JSON.stringify({region:first.area.name,unlocked:first.area.items.length,locked:first.locked.status,card:oldId,format:first.format,pins:556}));
 }finally{await browser.close();}
});
