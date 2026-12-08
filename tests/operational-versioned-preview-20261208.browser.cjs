'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),p=require('node:path');
const {chromium,webkit}=require('playwright');
const root=p.resolve(__dirname,'..'),origin='http://127.0.0.1:8765/walked';
const person='sg-added-kono-michinobu-20261126',hid='sg2hist-a-kono-succession-20261126',siteId='sg2site-takakage-yuzuki',seed='sg2hist-a-kono-zennoji1553-20261126';
for(const [label,engine,opts] of [['PC',chromium,{viewport:{width:1332,height:717}}],['iPhone',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]])test('TEST-ONLY independent history related display '+label,{timeout:120000},async()=>{
 const browser=await engine.launch({headless:true}),ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const f of ['municipalities.topojson','prefectures.topojson'])await page.route('**/'+f,r=>r.fulfill({path:p.join(root,'.qa-assets',f),contentType:'application/json'}));
 await page.route('**/topojson-client@3/dist/topojson-client.min.js',r=>r.fulfill({path:p.join(root,'.qa-assets/topojson-client.min.js'),contentType:'application/javascript'}));
 for(const f of ['leaflet.js','leaflet.css'])await page.route('**/leaflet@1.9.4/dist/'+f,r=>r.fulfill({path:p.join(root,'node_modules/leaflet/dist',f),contentType:f.endsWith('.css')?'text/css':'application/javascript'}));
 await page.route('https://cyberjapandata.gsi.go.jp/**',r=>r.abort());
 await page.route('https://geoshape.ex.nii.ac.jp/**',r=>r.abort());
 await page.addInitScript(seed=>{localStorage.setItem('walked_municipal_v2',JSON.stringify({'13209':{first:'2020-01-01',last:'2020-01-01',source:'TEST-ONLY'}}));localStorage.setItem('walked_sengoku_cards_v1',JSON.stringify({[seed]:{at:'2020-01-01',basis:'approved'}}));},seed);
 try{
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  try{
   await page.waitForFunction(()=>sengokuV2Catalog?.version==='v2-approved-c-20261207-rights-recovery-95'&&municipalRepData&&state.prefFeatures.length===47&&window.regionEncyclopedia?.previewArea('13209').status==='open',null,{timeout:60000});
  }catch(e){
   const diagnostic=await page.evaluate(()=>({catalog:typeof sengokuV2Catalog==='undefined'?'missing':sengokuV2Catalog?.version,representatives:typeof municipalRepData==='undefined'?'missing':!!municipalRepData,prefectures:typeof state==='undefined'?null:state.prefFeatures?.length,regional:window.regionEncyclopedia?.previewArea('13209')?.status,quality:document.getElementById('sengokuQuality')?.textContent}));
   console.log('TEST_ONLY_STARTUP_DIAGNOSTIC '+JSON.stringify({label,diagnostic,errors:errors.slice(0,5)}));
   throw e;
  }
  await page.locator('[data-collection-mode="sengoku"]').click();
  const proof=await page.evaluate(({person,hid,siteId,seed})=>{
   const core=SengokuV2,sha=PublicationRuntime.sha256,base=sengokuV2Catalog,h=base.histories.get(hid),s=base.sites.get(siteId);
   const personRow=sengokuPeople.find(x=>x.id===person),snap=()=>JSON.stringify({...currentBackup(),createdAt:null});
   if(!ownsSengokuCard(seed))throw Error('TEST-ONLY seed card missing');
   showSengokuPerson(personRow);
   const before=snap(),countBefore=catalogCardCount(person),ownedBefore=countOwned(person),siteBefore=JSON.stringify(s),text='TEST-ONLY 独立した関連表示';
   const pack=xs=>xs.map(v=>{v=String(v??'');return v.length+':'+v}).join('␞'),v='v9001';
   const block=['【人物別関連史跡・承認対象｜RELATED-20261206-v1】','人物ID='+person,'経歴ID='+hid,'史跡ID='+siteId,'自治体=38201','通常経歴獲得=対象外','表示文='+text].join('\n'),E='TEST-ONLY\n'+block;
   const packet=['PUBLIC-v1','経歴|'+hid+'|'+v,pack([pack(['河野通宣',h.yearText,h.title,h.text,h.eventYear,h.eventYearEnd,person,h.displayOrder]),'']),'RELATED-v1',pack([block])].join('␝');
   const histories=new Map(base.histories);histories.set(hid,{...h,approval:{...h.approval,sheetRow:900001,version:v,relatedPacketSHA256:sha(packet),relatedESHA256:sha(E)}});
   const mock={...base,histories},catalogSHA=sha('TEST-ONLY browser fixture bound to current catalogue'),entry={historyId:hid,siteId,personId:person,municipalityCode:'38201',displayText:text,approvalRow:900001,approvalVersion:v,siteApprovalRow:s.approval.sheetRow,siteApprovalVersion:s.approval.version,siteApprovalSHA256:s.approval.sha256,bDecision:'間接関連・合格・関係上対象外',aAccepted:true,approvedE:E,packet};
   const manifest={schema:'walked.sengoku.history-related.v1',sourceSpreadsheetId:core.SOURCE,catalogVersion:mock.version,catalogSHA256:catalogSHA,entries:[entry]};
   let blocked=false;try{core.withHistoryRelatedPresentation(base,manifest,catalogSHA,sha(JSON.stringify(manifest)),sha)}catch{blocked=true;}
   if(!blocked)throw Error('unapproved base accepted');
   const projected=core.withHistoryRelatedPresentation(mock,manifest,catalogSHA,sha(JSON.stringify(manifest)),sha);
   if(projected.sites!==base.sites||projected.linkSites!==base.linkSites||projected.codes!==base.codes||JSON.stringify(s)!==siteBefore)throw Error('ownership/graph mutation');
   sengokuV2Catalog=projected;showSengokuPerson(personRow);
   const row=()=>document.querySelector('#sengokuDetail .sengoku-related-site[data-site-id="'+siteId+'"]');
   const locked=row();if(!locked||locked.querySelector('.sengoku-card-description').textContent!==text||locked.querySelector('.sengoku-card-status').textContent!=='未獲得')throw Error('unearned related display missing');
   if(snap()!==before||catalogCardCount(person)!==countBefore||countOwned(person)!==ownedBefore)throw Error('existing backup or count changed');
   const savedVisited=state.visited;state.visited={...savedVisited,'38201':{first:'2020-01-01',last:'2020-01-01',source:'TEST-ONLY'}};
   showSengokuPerson(personRow);
   const owned=row();if(!owned||owned.querySelector('.sengoku-card-status').textContent!=='史跡獲得済み'||owned.querySelector('.sengoku-card-description').textContent!==text)throw Error('earned related display missing');
   const at='2026-12-08T00:00:00Z',f={...sengokuFound};
   if(JSON.stringify(core.award(mock,state.visited,f,[person],at))!==JSON.stringify(core.award(projected,state.visited,f,[person],at)))throw Error('related display changed award');
   state.visited=savedVisited;sengokuV2Catalog=base;showSengokuPerson(personRow);
   if(row()||snap()!==before||catalogCardCount(person)!==countBefore||countOwned(person)!==ownedBefore)throw Error('restore failed');
   return {locked:true,owned:true,awardUnchanged:true,storagePreserved:true,oldApprovalRejected:true,restored:true};
  },{person,hid,siteId,seed});
  a.ok(Object.values(proof).every(Boolean));a.deepEqual(errors,[]);
  console.log('HISTORY_RELATED_BROWSER_PASS '+JSON.stringify({label,...proof}));
 }finally{await browser.close();}
});