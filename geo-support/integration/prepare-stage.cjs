"use strict";
// Materialize ONLY a disposable checkout of the exact current main commit.
// The approved historical catalogue and all acquisition logic remain untouched.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,"../.."),base=path.join(root,"baseline");
const sha=s=>crypto.createHash("sha256").update(s).digest("hex");
const p=path.join(base,"index.html");let html=fs.readFileSync(p,"utf8");
const catalogPath=path.join(base,"sengoku/v2/approved-c-20261128-cv3-94.json");
const catalogBytes=fs.readFileSync(catalogPath);const catalog=JSON.parse(catalogBytes);
const catalogSHA=sha(JSON.stringify(catalog));
if(catalog.version!=="v2-approved-c-20261128-cv3-94"||catalogSHA!=="624d3f123613c4d7ec661790df7ef88b8a2287d6eb435bcac569b103b13048be")throw Error("baseline catalog mismatch");
const manifest={schema:"GEO-PRECISION-RELEASE-v1",catalogVersion:catalog.version,catalogSHA256:catalogSHA,entries:[]};
const mh=sha(JSON.stringify(manifest));
const edits=[];
function replace(label,a,b){
 if(html.split(a).length!==2)throw Error("unexpected source anchor "+label);
 html=html.replace(a,b);edits.push(label);
}
replace("runtime script",'<script src="./sengoku-pin-sheet.js?v=c20261122-pc-sheet"></script>','<script src="./sengoku-pin-sheet.js?v=c20261122-pc-sheet"></script><script src="./geo-precision-shape.js"></script><script src="./geo-precision-runtime.js"></script>');
replace("adapter initialization","const sengokuPinRenderer=L.svg({pane:'sengoku-pins'});","const sengokuPinRenderer=L.svg({pane:'sengoku-pins'});\nconst geoPrecision=GeoPrecisionRuntime.create(L,GeoPrecisionPreview,PublicationRuntime.sha256);\nconst geoPrecisionManifest="+JSON.stringify(manifest)+";\nconst geoPrecisionManifestSHA="+JSON.stringify(mh)+";");
replace("approved catalog binding","   sengokuV2Catalog=reviewed;","   try{geoPrecision.load(reviewed,geoPrecisionManifest,PublicationRuntime.sha256(JSON.stringify(doc)),geoPrecisionManifestSHA)}catch(e){console.warn('位置精度の追加分類を保留:',e.message)}\n   sengokuV2Catalog=reviewed;");
replace("detail note","return SengokuPinDisplay.makePopup(site,SengokuV2,document,SengokuPinApprovedV2);","return geoPrecision.addNotice(SengokuPinDisplay.makePopup(site,SengokuV2,document,SengokuPinApprovedV2),site,document);");
replace("halo shape","L.circleMarker([lat,lng],{renderer:sengokuPinRenderer,radius:10.5,","geoPrecision.marker(site,[lat,lng],{renderer:sengokuPinRenderer,radius:10.5,");
replace("foreground shape","const marker=L.circleMarker([lat,lng],{renderer:sengokuPinRenderer,radius:7,","const marker=geoPrecision.marker(site,[lat,lng],{renderer:sengokuPinRenderer,radius:7,");
replace("color and shape legend",'<span><b class="pin-green">○</b> 緑：通常見学可能</span><span><b class="pin-yellow">△</b> 黄：注意あり</span><span><b class="pin-red">×</b> 赤：危険・立入制限あり</span><span>黒縁：獲得済み／白縁：未獲得</span>','<span><b class="pin-green">●</b> 緑：通常見学可能</span><span><b class="pin-yellow">●</b> 黄：注意あり</span><span><b class="pin-red">●</b> 赤：危険・立入制限あり</span><span>黒縁：獲得済み／白縁：未獲得</span><span class="geo-shape-legend">丸：確認済み／旧未分類、三角：概略位置</span>');
fs.writeFileSync(p,html);
fs.copyFileSync(path.join(root,"geo-support/ui/precision-marker.js"),path.join(base,"geo-precision-shape.js"));
fs.copyFileSync(path.join(__dirname,"precision-runtime.js"),path.join(base,"geo-precision-runtime.js"));
// Reuse the full release regression with additional exact integration checks.
let test=fs.readFileSync(path.join(base,"tests/c-v13-94.browser.cjs"),"utf8");
const anchor="assert.deepEqual(base.counts,[94,1682,594,556,556]);";
if(test.split(anchor).length!==2)throw Error("browser test anchor");
test=test.replace(anchor,anchor+`
  const geo=await page.evaluate(()=>{
   const all=sengokuPins.getLayers(),halos=sengokuPinHalos.getLayers();
   const legacy=all.every(m=>m.options.geoPrecision==='legacy')&&halos.every(m=>m.options.geoPrecision==='legacy');
   const sourceUnchanged=geoPrecisionManifest.entries.length===0;
   const center=map.getCenter(),pos=[center.lng,center.lat],sid='SYNTHETIC-TEST-ONLY',s={siteId:sid,publicPin:true,point:pos,locationReviewed:true,rightsReviewed:true,bStatus:'合格',pinApproval:{user:'公開OK',quality:'品質合格',sourceMatch:'一致',kind:'史跡',sourceId:sid,rights:'地点確認済・権利OK',sheetRow:2,version:'TEST',sha256:'a'.repeat(64)},pinReview:{decision:'可',accessStatus:'red',sourceSheetRow:2}};
   const catalog={version:'TEST',sites:new Map([[sid,s]])};
   const entry={siteId:sid,classification:'approximate',bDecision:'B合格',userDecision:'公開OK',approvalRow:2,approvalVersion:'TEST',approvalSHA256:'a'.repeat(64),positionReviewRow:2,point:pos.slice(),reviewEvidenceSHA256:'b'.repeat(64)};
   const manifest={schema:'GEO-PRECISION-RELEASE-v1',catalogVersion:'TEST',catalogSHA256:'c'.repeat(64),entries:[entry]};
   const a=GeoPrecisionRuntime.create(L,GeoPrecisionPreview,PublicationRuntime.sha256);
   a.load(catalog,manifest,'c'.repeat(64),PublicationRuntime.sha256(JSON.stringify(manifest)));
   const m=a.marker(s,[pos[1],pos[0]],{renderer:sengokuPinRenderer,radius:7});m.addTo(map);
   const d=m.getElement()?.getAttribute('d')||'',curved=m.options.geoPrecision==='approximate'&&d.includes('Q');if(!curved)console.error('GEO_SYNTHETIC_PATH',JSON.stringify({d,center:pos,kind:m.options.geoPrecision}));m.remove();
   const notice=a.addNotice(document.createElement('div'),s,document).textContent.includes('概略位置');
   return {legacy,sourceUnchanged,triangle:curved,notice,legend:!!document.querySelector('.geo-shape-legend'),pins:sengokuPins.getLayers().length};
  });
  assert.deepEqual(geo,{legacy:true,sourceUnchanged:true,triangle:true,notice:true,legend:true,pins:556});
  console.log('GEO_STAGE_INTEGRATION_PASS',label,JSON.stringify(geo));
`);
const popupAnchor="assert.match(sheet.text,/旧浦上村/);";
if(!test.includes(popupAnchor))throw Error("popup test anchor");
test=test.replace(popupAnchor,popupAnchor+"assert.match(sheet.text,/位置精度：未分類/);");
fs.writeFileSync(path.join(base,"tests/geo-precision-stage.browser.cjs"),test);
if(sha(fs.readFileSync(catalogPath))!==sha(catalogBytes))throw Error("catalog modified");
fs.writeFileSync(path.join(__dirname,"stage-plan.json"),JSON.stringify({baselineCommit:"2ae4ece9678bda71635aaa960acd2b1ea127e5ec",catalogSHA256:sha(catalogBytes),runtimeCatalogSHA256:catalogSHA,manifestSHA256:mh,approvedPrecisionEntries:0,edits,approved:false,productionChanges:false},null,2)+"\n");
console.log("STAGE_PREPARED",JSON.stringify(edits));
