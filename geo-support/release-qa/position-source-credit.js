/* OSM credit adapter for the existing Leaflet map and shared site sheet.
 * Isolated integration prototype. Caller must pass an independently verified
 * approval-bound release registry; never load research/candidate JSON here.
 * A manifest flag alone is NOT legal or user approval evidence.
 */
(function(root,factory){
 const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;
 else root.GeoSourceCredit=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const CREDIT="© OpenStreetMap contributors";
 const COPYRIGHT="https://www.openstreetmap.org/copyright";
 const LICENSE="https://opendatacommons.org/licenses/odbl/1-0/";
 const ATTR_HTML='<a href="'+COPYRIGHT+'" target="_blank" rel="noopener noreferrer">'+CREDIT+'</a>';
 const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=122&&p[0]<=154&&p[1]>=20&&p[1]<=47;
 const samePoint=(a,b)=>validPoint(a)&&validPoint(b)&&a.every((n,i)=>n===b[i]);
 const hash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const validDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(x)&&Number.isFinite(Date.parse(x));
 function binding(site,entry,release){
  if(!site||!entry||!release||release.kind!=="position-source-release"||release.state!=="verified_release_input"||
     !hash(release.evidenceSHA256)||release.rightsDecision!=="cleared_for_this_release"||release.licenseScope!=="documented"||
     !["selective_lookup","derivative_db"].includes(release.scopeMode)||
     site.publicPin!==true||site.locationReviewed!==true||site.rightsReviewed!==true||site.bStatus!=="合格"||
     site.pinApproval?.user!=="公開OK"||site.pinApproval?.quality!=="品質合格"||site.pinApproval?.sourceMatch!=="一致"||
     site.pinApproval?.kind!=="史跡"||site.pinApproval?.sourceId!==site.siteId||
     !["地点確認済・権利OK","自治体確認済・権利OK"].includes(site.pinApproval?.rights)||
     site.pinReview?.decision!=="可"||!["green","yellow","red"].includes(site.pinReview?.accessStatus)||
     entry.siteId!==site.siteId||entry.sourceKind!=="osm"||
     entry.approvalRow!==site.pinApproval.sheetRow||entry.approvalVersion!==site.pinApproval.version||
     entry.approvalSHA256!==site.pinApproval.sha256||!hash(entry.approvalSHA256)||
     entry.positionReviewRow!==site.pinReview.sourceSheetRow||!samePoint(entry.point,site.point)||
     entry.license!=="ODbL-1.0"||entry.licenseUrl!==LICENSE||entry.attribution!==CREDIT||
     !/^(node|way|relation)\/[1-9][0-9]*$/.test(entry.objectKey||"")||
     entry.objectUrl!=="https://www.openstreetmap.org/"+entry.objectKey||
     !validDate(entry.snapshotUTC)||!hash(entry.sourceSHA256))return null;
  if(!Number.isInteger(entry.approvalRow)||entry.approvalRow<2||!Number.isInteger(entry.positionReviewRow)||entry.positionReviewRow<2||
     typeof entry.approvalVersion!=="string"||!entry.approvalVersion)return null;
  if(release.scopeMode==="derivative_db"&&(!release.databasePath||!/^\.\/data\/geo\/osm\/[a-zA-Z0-9_.-]+\.json$/.test(release.databasePath)||!hash(release.databaseSHA256)))return null;
  return entry;
 }
 function lookup(site,release){
  if(!release||!Object.prototype.hasOwnProperty.call(release.entries||{},site?.siteId))return null;
  return binding(site,release.entries[site.siteId],release);
 }
 // A marked OSM adoption with invalid evidence must NOT silently fall back
 // to a normal, uncredited pin. The release validator must reject it.
 function assertVisibleSites(sites,release){
  const ids=new Set(),out=[];
  for(const s of sites){
   if(ids.has(s.siteId))throw Error("duplicate visible site");ids.add(s.siteId);
   const declared=Object.prototype.hasOwnProperty.call(release?.entries||{},s.siteId);
   const osm=s.coordinateSourceKind==="osm"||declared;
   if(osm&&!lookup(s,release))throw Error("unverified OSM coordinate: "+s.siteId);
   if(osm)out.push(s.siteId);
  }
  return out;
 }
 function link(doc,url,label){const a=doc.createElement("a");a.href=url;a.textContent=label;a.target="_blank";a.rel="noopener noreferrer";return a;}
 function makeCreditLine(doc,site,release){
  const r=lookup(site,release);if(!r)return null;
  const p=doc.createElement("p");p.className="geo-osm-source-credit";
  p.append(link(doc,COPYRIGHT,CREDIT),doc.createTextNode(" / "),link(doc,LICENSE,"ODbL 1.0"),doc.createTextNode(" / "),link(doc,r.objectUrl,"元地物"),doc.createTextNode(" / データ時点 "+r.snapshotUTC.slice(0,10)));
  if(release.scopeMode==="derivative_db")p.append(doc.createTextNode(" / "),link(doc,release.databasePath,"位置データ（JSON）"));
  return p;
 }
 function create(map,doc){
  if(!map?.attributionControl)throw Error("Leaflet attribution control required");
  const control=map.attributionControl;let active=false,credit=ATTR_HTML;
  const clear=()=>{if(active){control.removeAttribution(credit);active=false;credit=ATTR_HTML;}};
  function sync(sites,release){
   const ids=assertVisibleSites(sites,release);
   const next=ids.length>0&&release.scopeMode==="derivative_db"?ATTR_HTML+' / <a href="'+release.databasePath+'">位置データ（ODbL）</a>':ATTR_HTML;
   if(active&&(!ids.length||next!==credit))clear();
   if(ids.length&&!active){credit=next;control.addAttribution(credit);active=true;}
   return ids;
  }
  function appendPopup(popup,site,release){
   const line=makeCreditLine(doc,site,release);
   if(line&&!popup.querySelector(".geo-osm-source-credit"))popup.append(line);
   return popup;
  }
  return {sync,clear,appendPopup};
 }
 return {binding,lookup,assertVisibleSites,makeCreditLine,create,CREDIT,COPYRIGHT,LICENSE};
});
