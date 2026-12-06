/* Shared precision display adapter. Only renderer shape changes.
 * Caller supplies the actual validated catalogue, a separately verified
 * version-bound precision manifest and its pinned digest. No candidate input.
 * A hash or a row number alone never establishes independent/user approval.
 */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.GeoPrecisionRuntime=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=122&&p[0]<=154&&p[1]>=20&&p[1]<=47;
 const same=(a,b)=>point(a)&&point(b)&&a.every((n,i)=>n===b[i]);
 const base=s=>s?.publicPin===true&&point(s.point)&&s.locationReviewed===true&&s.rightsReviewed===true&&s.bStatus==="合格"&&s.pinApproval?.user==="公開OK"&&s.pinApproval?.quality==="品質合格"&&s.pinApproval?.sourceMatch==="一致"&&s.pinApproval?.kind==="史跡"&&s.pinApproval?.sourceId===s.siteId&&["地点確認済・権利OK","自治体確認済・権利OK"].includes(s.pinApproval?.rights)&&s.pinReview?.decision==="可"&&["green","yellow","red"].includes(s.pinReview?.accessStatus);
 const integer=x=>Number.isInteger(x)&&x>=2;
 const positionTypes=new Set(["公表史跡POI","入口","史跡現地","公開記念碑・説明板","公式案内地点","公的伝承地","公表撮影参照点（P1259）","公表撮影参照点","住所参照点","街区参照点","地番参照点","城域参照点","旧跡範囲参照点","墓域参照点","庭園参照点","歴史地名参照点","施設代表点","広域参照点"]);
 function matches(s,e){
  return !!(base(s)&&e&&e.siteId===s.siteId&&["confirmed","approximate"].includes(e.classification)&&e.bDecision==="B合格"&&e.userDecision==="公開OK"&&positionTypes.has(e.positionType)&&integer(e.approvalRow)&&e.approvalRow===s.pinApproval.sheetRow&&e.approvalVersion===s.pinApproval.version&&hex(e.approvalSHA256)&&e.approvalSHA256===s.pinApproval.sha256&&integer(e.positionReviewRow)&&e.positionReviewRow===s.pinReview.sourceSheetRow&&same(e.point,s.point)&&hex(e.reviewEvidenceSHA256));
 }
 function buildRegistry(catalog,manifest,expectedCatalogSHA,expectedManifestSHA,sha256){
  if(!catalog?.sites||typeof catalog.sites.get!=="function"||!hex(expectedCatalogSHA)||!hex(expectedManifestSHA)||typeof sha256!=="function"||!manifest||manifest.schema!=="GEO-PRECISION-RELEASE-v1"||manifest.catalogVersion!==catalog.version||manifest.catalogSHA256!==expectedCatalogSHA||!Array.isArray(manifest.entries)||sha256(JSON.stringify(manifest))!==expectedManifestSHA)throw Error("precision manifest version or digest mismatch");
  const result=new Map();
  for(const e of manifest.entries){
   if(result.has(e?.siteId)||!matches(catalog.sites.get(e?.siteId),e))throw Error("invalid or duplicate precision evidence: "+e?.siteId);
   result.set(e.siteId,Object.freeze({...e,point:Object.freeze(e.point.slice())}));
  }
  return result;
 }
 function classify(site,registry){
  if(!base(site))return "none";
  const e=registry.get(site.siteId);
  return matches(site,e)?e.classification:"legacy";
 }
 function create(L,shape,sha256){
  const Triangle=shape.install(L);let registry=new Map();
  function load(catalog,manifest,catalogSHA,manifestSHA){
   registry=new Map();registry=buildRegistry(catalog,manifest,catalogSHA,manifestSHA,sha256);return registry.size;
  }
  const kind=s=>classify(s,registry);
  function marker(site,latlng,opts){
   const c=kind(site);
   // The original release validator and caller control which pins exist.
   // Missing precision evidence never changes the already validated coordinates.
   const options={...opts,geoPrecision:c,className:((opts.className||"")+" geo-pin-"+c).trim()};
   return c==="approximate"?new Triangle(latlng,options):L.circleMarker(latlng,options);
  }
  function addNotice(popup,site,doc){
   const c=kind(site);
   if(c==="approximate"||c==="legacy"||c==="confirmed"){
    const p=doc.createElement("p");p.className="geo-precision-note";p.dataset.precision=c;
    if(c==="legacy")p.textContent=shape.LEGACY;
    else {
     const e=registry.get(site.siteId);
     p.textContent=(c==="approximate"?shape.NOTICE:"位置精度：位置確認済み")+" 位置種別："+e.positionType;
    }
    popup.append(p);
   }
   return popup;
  }
  return {load,kind,marker,addNotice};
 }
 return {buildRegistry,classify,create,matches};
});
