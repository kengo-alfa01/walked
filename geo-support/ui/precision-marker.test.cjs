const assert=require("node:assert/strict"),{test}=require("node:test"),{chromium,webkit,devices}=require("playwright");
const Geo=require("./precision-marker.js");
function site(){return {siteId:"test",publicPin:true,point:[139,35],pinApproval:{user:"公開OK",sheetRow:2,version:"v2"},pinReview:{decision:"可",sourceSheetRow:2,accessStatus:"green"},pinPrecision:{siteId:"test",classification:"approximate",bReview:"B合格",userApproval:"公開OK",approvalRow:2,approvalVersion:"v2",positionReviewRow:2,expectedPoint:[139,35]}}}
test("precision is bound to the approved site position; no guessing",()=>{
 const s=site();
 assert.equal(Geo.classification(s),"approximate");
 assert.equal(Geo.classification({...s,pinPrecision:{...s.pinPrecision,classification:"confirmed"}}),"confirmed");
 assert.equal(Geo.classification({...s,pinPrecision:null}),"legacy");
 assert.equal(Geo.classification({...s,point:[139.01,35]}),"legacy");
 assert.equal(Geo.classification({...s,pinPrecision:{...s.pinPrecision,approvalVersion:"v1"}}),"legacy");
 assert.equal(Geo.classification({...s,pinPrecision:{...s.pinPrecision,userApproval:"保留"}}),"legacy");
 assert.equal(Geo.classification({...s,publicPin:false}),"none");
 assert.equal(Geo.classification({...s,pinApproval:{user:"保留"}}),"none");
 assert.equal(Geo.classification({status:"research_reference_only",latitude:35,longitude:139,approved:false}),"none");
 assert.match(Geo.trianglePath(12,12,7),/^M.*Q.*L.*Q.*Z$/);
});
for(const [label,engine,device] of [["PC Chromium",chromium,{viewport:{width:1000,height:850}}],["iPhone WebKit",webkit,devices["iPhone 13"]]]){
 test(label+" actual Leaflet marker, attribution-independent color, click/keyboard sheet and zoom",async()=>{
  const browser=await engine.launch({headless:true});
  const page=await browser.newPage(device);
  const errors=[];page.on("pageerror",e=>errors.push(String(e)));
  try{
   await page.goto("http://127.0.0.1:8765/geo-support/ui/pin-preview.html",{waitUntil:"networkidle"});
   await page.waitForFunction(()=>window.preview?.pinCount===7);
   const state=await page.evaluate(()=>window.preview.rendered.map(x=>({classification:x.classification,marker:x.marker.getElement().getAttribute("d"),halo:x.halo.getElement().getAttribute("fill"),fill:x.marker.getElement().getAttribute("fill"),interactive:x.halo.options.interactive,id:x.marker.getElement().dataset.siteId,aria:x.marker.getElement().getAttribute("aria-label")})));
   assert.equal(state.length,7);assert.equal(state.filter(x=>x.classification==="approximate").length,3);assert.equal(state.filter(x=>x.classification==="confirmed").length,3);assert.equal(state.filter(x=>x.classification==="legacy").length,1);
   assert.ok(state.every(x=>!x.interactive&&x.aria));
   const by=Object.fromEntries(state.map(x=>[x.id,x]));
   assert.match(by["tri-green"].marker,/Q/);
   assert.doesNotMatch(by["round-green"].marker,/Q/);
   assert.equal(by["tri-green"].halo,"#151515");assert.equal(by["tri-yellow"].halo,"#ffffff");
   assert.equal(by["tri-green"].fill,"#21864e");assert.equal(by["tri-yellow"].fill,"#edb42d");assert.equal(by["tri-red"].fill,"#ca3a3a");
   assert.equal(await page.locator('[data-site-id="no-pin"]').count(),0);
   const painterOrder=await page.evaluate(()=>Array.from(document.querySelectorAll(".leaflet-sengoku-pins-pane path")).filter(p=>p.classList.contains("geo-halo")||p.classList.contains("geo-pin")).map(p=>p.classList.contains("geo-halo")?"halo":"pin"));
   assert.deepEqual(painterOrder,[...Array(7).fill("halo"),...Array(7).fill("pin")]);
   // Force overlap, then verify the original two-pass order stays intact.
   await page.evaluate(()=>{const [round]=window.preview.rendered;const tri=window.preview.rendered.find(p=>p.marker.getElement().dataset.siteId==="tri-green");const point=round.marker.getLatLng();tri.marker.setLatLng(point);tri.halo.setLatLng(point)});
   const overlapped=await page.evaluate(()=>Array.from(document.querySelectorAll(".leaflet-sengoku-pins-pane path")).filter(p=>p.classList.contains("geo-halo")||p.classList.contains("geo-pin")).map(p=>p.classList.contains("geo-halo")?"halo":"pin"));
   assert.deepEqual(overlapped,painterOrder);
   await page.evaluate(()=>{const p=window.preview.rendered.find(p=>p.marker.getElement().dataset.siteId==="tri-green");p.marker.setLatLng([34.9982,138.997]);p.halo.setLatLng([34.9982,138.997])});
   const tri=page.locator('[data-site-id="tri-red"]');
   await tri.click();
   await page.waitForFunction(()=>window.preview.sheet.activeSiteId==="tri-red");
   assert.equal(await page.locator("#sengokuPinSheet .geo-precision-note").textContent(),Geo.NOTICE);
   assert.ok(await page.locator("#sengokuPinSheet .sps-risk").isVisible());
   await page.locator("#sengokuPinSheet .sps-close").click();
   assert.equal(await page.locator("#sengokuPinSheet").isVisible(),false);
   const circle=page.locator('[data-site-id="round-yellow"]');
   await circle.focus();await circle.press("Enter");
   await page.waitForFunction(()=>window.preview.sheet.activeSiteId==="round-yellow");
   assert.equal(await page.locator("#sengokuPinSheet .geo-precision-note").count(),0);
   await page.keyboard.press("Escape");
   await page.locator('[data-site-id="legacy"]').click();
   await page.waitForFunction(()=>window.preview.sheet.activeSiteId==="legacy");
   assert.equal(await page.locator("#sengokuPinSheet .geo-precision-note").textContent(),Geo.LEGACY);
   await page.locator("#sengokuPinSheet .sps-close").click();
   const before=await tri.getAttribute("d");
   await page.evaluate(()=>window.preview.map.setZoom(16,{animate:false}));
   await page.waitForTimeout(100);
   assert.match(await tri.getAttribute("d"),/Q/);
   assert.notEqual(await tri.getAttribute("d"),before);
   assert.equal(await page.evaluate(()=>window.preview.pinCount),7);
   assert.deepEqual(errors,[]);
  }finally{await browser.close()}
 })
}
