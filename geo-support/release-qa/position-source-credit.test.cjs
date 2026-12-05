"use strict";
// Runs against the pinned read-only production source and synthetic UI fixtures.
// No actual approval is manufactured and no published catalog is modified.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const assert=require("node:assert/strict"),{test}=require("node:test");
const {chromium,webkit,devices}=require("playwright");
const Credit=require("./position-source-credit.js");
const root=path.resolve(__dirname,"../.."),baseline=path.join(root,"baseline");
const sha=s=>crypto.createHash("sha256").update(s).digest("hex");
const read=(p)=>fs.readFileSync(path.join(baseline,p));
const report={trial:"GEO-CREDIT-QA-20261205-v1",baselineCommit:"2ae4ece9678bda71635aaa960acd2b1ea127e5ec",approved:false,productionChanges:false,unitChecks:[],browserChecks:[]};
const osmpattern=/(?:openstreetmap\.org|opendatacommons\.org\/licenses\/odbl|\bODbL\b|OpenStreetMap|Overpass|Geofabrik|オープンストリートマップ)/i;
function keys(rows){const counts={};for(const s of rows)for(const k of Object.keys(s||{}))counts[k]=(counts[k]||0)+1;return counts;}
function strings(v){if(typeof v==="string")return [v];if(Array.isArray(v))return v.flatMap(strings);if(v&&typeof v==="object")return Object.values(v).flatMap(strings);return [];}
function audit(){
 const p="sengoku/v2/approved-c-20261128-cv3-94.json",bytes=read(p),doc=JSON.parse(bytes);
 const sites=doc.sites,pins=sites.filter(s=>s.publicPin===true),unpins=sites.filter(s=>s.publicPin===false);
 assert.equal(sites.length,594);assert.equal(pins.length,556);assert.equal(unpins.length,38);
 assert.equal(new Set(sites.map(s=>s.siteId)).size,sites.length);
 assert(pins.every(s=>Array.isArray(s.point)&&s.pinApproval&&s.pinReview));
 assert(unpins.every(s=>s.point===null&&!s.pinApproval&&!s.pinReview));
 const sourceRefs=pins.filter(s=>strings(s.pinReview).some(x=>osmpattern.test(x)));
 const allRefs=pins.filter(s=>strings(s).some(x=>osmpattern.test(x)));
 const osmReferenceReview=sourceRefs.map(s=>({siteId:s.siteId,name:s.name,positionReviewRow:s.pinReview.sourceSheetRow,approvalRow:s.pinApproval.sheetRow,sourceNoteContainsComparisonOnly:/OSMは[^。]*独立照合のみ/.test(s.pinReview.approvedE||""),sourceNoteDeniesTransfer:/OSMノードの座標\/図形をゲームへ転写していない/.test(s.pinReview.approvedE||""),sourceNoteIdentifiesUserPlusCode:/ユーザー提供Plus Code/.test(s.pinReview.approvedE||"")}));
 const categories={};for(const s of pins){const k=s.pinReview.locationKind||"(missing)";categories[k]=(categories[k]||0)+1;}
 const regional=JSON.parse(read("regional/catalog.json"));
 const core=read("regional-core.js").toString("utf8"),html=read("index.html").toString("utf8");
 assert(html.includes("approved-c-20261128-cv3-94.json"));assert(html.includes("const sengokuPinRenderer=L.svg"));
 report.catalogAudit={path:p,sha256:sha(bytes),catalogVersion:doc.version,people:doc.people.length,sites:sites.length,publicPins:pins.length,unpinned:unpins.length,siteFields:keys(sites),pinApprovalFields:keys(pins.map(s=>s.pinApproval)),pinReviewFields:keys(pins.map(s=>s.pinReview)),pinLocationKinds:categories,explicitOSMTextInPinReview:sourceRefs.map(s=>s.siteId),osmReferenceReview,explicitOSMTextAnywhereInPinnedSite:allRefs.map(s=>s.siteId),pinReviewWithPositionSourceIds:pins.filter(s=>s.pinReview.positionSourceIds?.length).length,pinReviewWithAttributions:pins.filter(s=>s.pinReview.attributions?.length).length,sourceRefsNotProvenance:"Text mentions are leads only; absence is not proof of non-OSM origin.",regional:{version:regional.version,items:regional.items.length,relations:regional.relations.length,itemsWithCoordinateField:regional.items.filter(s=>Object.keys(s).some(k=>/^(point|geometry|lat|lon|latitude|longitude|coordinates)$/i.test(k))).length,sourceFields:keys(regional.sources),coreAcceptsCoordinateFields:!core.includes("items:['id','name','category','description','nature','sourceIds','publicationStatus']")},integration:{baselineLeafletSVG:true,existingPinPopup:html.includes("SengokuPinDisplay.makePopup(site,SengokuV2,document,SengokuPinApprovedV2)"),separateOSMSourceRegistryInBaseline:html.includes("GeoSourceCredit"),gsiAttribution:html.includes("地理院タイル（国土地理院）"),runtimeIncludesNewRegistry:false}};
}
function mock(){
 const point=[139.003,34.9982],site={siteId:"SYNTHETIC-OSM-ONLY",publicPin:true,point,coordinateSourceKind:"osm",locationReviewed:true,rightsReviewed:true,bStatus:"合格",pinApproval:{user:"公開OK",quality:"品質合格",sourceMatch:"一致",kind:"史跡",sourceId:"SYNTHETIC-OSM-ONLY",rights:"地点確認済・権利OK",sheetRow:2,version:"TEST-v1",sha256:"a".repeat(64)},pinReview:{decision:"可",accessStatus:"red",sourceSheetRow:2}};
 const entry={siteId:site.siteId,sourceKind:"osm",point:point.slice(),approvalRow:2,approvalVersion:"TEST-v1",approvalSHA256:"a".repeat(64),positionReviewRow:2,license:"ODbL-1.0",licenseUrl:Credit.LICENSE,attribution:Credit.CREDIT,objectKey:"way/1",objectUrl:"https://www.openstreetmap.org/way/1",snapshotUTC:"2026-06-01T00:00:00Z",sourceSHA256:"b".repeat(64)};
 const release={kind:"position-source-release",state:"verified_release_input",rightsDecision:"cleared_for_this_release",licenseScope:"documented",scopeMode:"selective_lookup",evidenceSHA256:"c".repeat(64),entries:{[site.siteId]:entry}};
 return {site,entry,release};
}
const cp=x=>JSON.parse(JSON.stringify(x));
function check(name,fn){fn();report.unitChecks.push(name);}
function unit(){
 const {site,entry,release}=mock();
 check("approval-bound mock selective lookup",()=>assert.equal(Credit.lookup(site,release),entry));
 check("legacy non-OSM pin unchanged",()=>assert.deepEqual(Credit.assertVisibleSites([{siteId:"legacy"}],null),[]));
 check("missing OSM registry fails closed",()=>assert.throws(()=>Credit.assertVisibleSites([site],null),/unverified OSM/));
 for(const [name,mut] of [
 ["unapproved",x=>x.site.pinApproval.user="保留"],
 ["B status unverified",x=>x.site.bStatus="未審査"],["quality unverified",x=>x.site.pinApproval.quality="保留"],["rights unverified",x=>x.site.rightsReviewed=false],["source ID mismatch",x=>x.site.pinApproval.sourceId="OTHER"],["wrong approval version",x=>x.entry.approvalVersion="old"],
 ["wrong approval row",x=>x.entry.approvalRow=3],["wrong SHA",x=>x.entry.approvalSHA256="d".repeat(64)],
 ["wrong position row",x=>x.entry.positionReviewRow=3],["different point",x=>x.entry.point=[139,35]],
 ["missing license",x=>x.entry.licenseUrl=null],["unverified scope",x=>x.release.licenseScope="pending"],
 ["research input",x=>x.release.state="RESEARCH_ONLY_NOT_FOR_GAME"],["missing snapshot",x=>x.entry.snapshotUTC=null],
 ["unsafe object URL",x=>x.entry.objectUrl="javascript:alert(1)"],["missing evidence hash",x=>x.release.evidenceSHA256=null],
 ["unpublished site",x=>x.site.publicPin=false],["missing derivative DB",x=>x.release.scopeMode="derivative_db"]
 ]){
  check(name+" rejected",()=>{let x=cp(mock());x.entry=x.release.entries[x.site.siteId];mut(x);assert.throws(()=>Credit.assertVisibleSites([x.site],x.release),/unverified OSM/);});
 }
 check("duplicate visible site rejected",()=>assert.throws(()=>Credit.assertVisibleSites([site,site],release),/duplicate/));
 check("valid derivative route requires machine readable hash and path",()=>{const r={...release,scopeMode:"derivative_db",databasePath:"./data/geo/osm/test-only.json",databaseSHA256:"e".repeat(64)};assert.equal(Credit.lookup(site,r),entry);});
}
function prepare(){
 const p=path.join(root,"geo-support/ui/pin-preview.html");
 let html=fs.readFileSync(p,"utf8");
 const s='<script src="precision-marker.js"></script>';
 assert(html.includes(s));html=html.replace(s,'<script src="/geo-support/ui/precision-marker.js"></script><script src="position-source-credit.js"></script>');
 const fixture=mock();const setup="const creditSite=fixtures.find(s=>s.siteId==='tri-red');\ncreditSite.coordinateSourceKind='osm';creditSite.locationReviewed=true;creditSite.rightsReviewed=true;creditSite.bStatus='合格';creditSite.pinApproval={...creditSite.pinApproval,quality:'品質合格',sourceMatch:'一致',kind:'史跡',sourceId:creditSite.siteId,rights:'地点確認済・権利OK',sha256:'"+fixture.site.pinApproval.sha256+"'};\nconst creditEntry="+JSON.stringify({...fixture.entry,siteId:"tri-red",approvalVersion:"v2"})+";\nconst creditRelease="+JSON.stringify({...fixture.release,entries:{}})+";creditRelease.entries[creditSite.siteId]=creditEntry;\nconst sourceCredit=GeoSourceCredit.create(map,document);\n";
 const anchor="const sheet=SengokuPinSheet.create(";assert(html.includes(anchor));html=html.replace(anchor,setup+anchor);
 const old="renderContent:s=>GeoPrecisionPreview.addNotice(SengokuPinDisplay.makePopup(s,SengokuV2,document,{}),s,document)";
 const repl="renderContent:s=>sourceCredit.appendPopup(GeoPrecisionPreview.addNotice(SengokuPinDisplay.makePopup(s,SengokuV2,document,{}),s,document),s,creditRelease)";
 assert(html.includes(old));html=html.replace(old,repl);
 const exp="window.preview={map,fixtures,rendered,sheet,pinCount:pins.getLayers().length};";
 assert(html.includes(exp));html=html.replace(exp,exp+"\nsourceCredit.sync(fixtures.filter(s=>s.publicPin),creditRelease);window.creditPreview={sourceCredit,creditRelease,creditSite};");
 fs.writeFileSync(path.join(__dirname,"credit-preview.generated.html"),html);
}
audit();unit();prepare();
for(const [label,engine,options] of [["PC Chromium",chromium,{viewport:{width:1000,height:850}}],["iPhone WebKit",webkit,devices["iPhone 13"]]]){
 test(label+" isolated current production popup + pin renderer + attribution adapter",{timeout:90000},async()=>{
  const browser=await engine.launch({headless:true});const page=await browser.newPage(options),errors=[];page.on("pageerror",e=>errors.push(e.message));
  try{
   await page.goto("http://127.0.0.1:8765/geo-support/release-qa/credit-preview.generated.html",{waitUntil:"networkidle"});
   await page.waitForFunction(()=>window.creditPreview&&window.preview?.pinCount===7);
   const credit=page.locator('#map .leaflet-control-attribution a[href="'+Credit.COPYRIGHT+'"]');
   assert.equal(await credit.count(),1);assert(await credit.isVisible());assert.match(await page.locator("#map .leaflet-control-attribution").textContent(),/検証用合成地図/);
   const box=await credit.boundingBox(),mapbox=await page.locator("#map").boundingBox();
   assert(box&&mapbox&&box.x>=mapbox.x-1&&box.x+box.width<=mapbox.x+mapbox.width+1);
   assert(box.y>=mapbox.y-1&&box.y+box.height<=mapbox.y+mapbox.height+1);
   const triangle=page.locator('[data-site-id="tri-red"]');assert.match(await triangle.getAttribute("d"),/Q/);
   await triangle.click();await page.waitForFunction(()=>window.preview.sheet.activeSiteId==="tri-red");
   const popup=page.locator("#sengokuPinSheet .geo-osm-source-credit");
   assert.equal(await popup.count(),1);await popup.scrollIntoViewIfNeeded();assert(await popup.isVisible());
   assert.equal(await popup.locator('a[href="'+Credit.COPYRIGHT+'"]').count(),1);assert.equal(await popup.locator('a[href="'+Credit.LICENSE+'"]').count(),1);
   assert.match(await page.locator("#sengokuPinSheet").textContent(),/立入制限/);
   assert.match(await page.locator("#sengokuPinSheet .geo-precision-note").textContent(),/概略位置/);
   await page.locator("#sengokuPinSheet .sps-close").click();
   await page.evaluate(()=>{const c=window.creditPreview; c.sourceCredit.sync(window.preview.fixtures.filter(s=>s.publicPin&&s!==c.creditSite),c.creditRelease);});
   assert.equal(await credit.count(),0);assert.match(await page.locator("#map .leaflet-control-attribution").textContent(),/検証用合成地図/);
   await page.evaluate(()=>{const c=window.creditPreview;c.sourceCredit.sync(window.preview.fixtures.filter(s=>s.publicPin),c.creditRelease);c.sourceCredit.sync(window.preview.fixtures.filter(s=>s.publicPin),c.creditRelease);});
   assert.equal(await credit.count(),1);
   // Alternate derivative database notice: fixture only, no license scope or publication claim.
   await page.evaluate(()=>{const c=window.creditPreview;const r={...c.creditRelease,scopeMode:"derivative_db",databasePath:"./data/geo/osm/test-only.json",databaseSHA256:"e".repeat(64)};c.sourceCredit.sync(window.preview.fixtures.filter(s=>s.publicPin),r);});
   assert.equal(await page.locator('#map .leaflet-control-attribution a[href="./data/geo/osm/test-only.json"]').count(),1);
   await page.evaluate(()=>window.creditPreview.sourceCredit.clear());assert.equal(await credit.count(),0);assert.match(await page.locator("#map .leaflet-control-attribution").textContent(),/検証用合成地図/);
   assert.equal(await page.evaluate(()=>window.preview.pinCount),7);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+4),false);assert.deepEqual(errors,[]);
   report.browserChecks.push({label,pass:true,retainedBaseAttribution:true,osmCreditVisible:true,detailsLicenseAndObject:true,filterRemovalAndDedup:true,derivativeLinkRendered:true,triangleSafetyPreserved:true,pinsUnchanged:7});
  }finally{await browser.close();}
 });
}
test.after(()=>{report.completedAtUTC=new Date().toISOString();report.unitPass=report.unitChecks.length;report.browserPass=report.browserChecks.length;report.releaseReady=false;report.limits=["synthetic approval registry only; exact current pinApproval field names verified","no actual main runtime integration","legal scope and source-rights review remain","derivative download link visual test only; no real database publication","no official ABR retrieval this round"];fs.writeFileSync(path.join(__dirname,"credit-qa-report.json"),JSON.stringify(report,null,2)+"\n");console.log("GEO_CREDIT_REPORT",JSON.stringify({audit:report.catalogAudit,unitPass:report.unitPass,browserPass:report.browserPass}));});
