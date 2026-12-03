/* Isolated prototype. No game or canonical data changes. */
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;else root.GeoPrecisionPreview=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const NOTICE="住所等から取得した概略位置です。実際の史跡位置と異なる場合があります。";
 const LEGACY="位置精度：未分類（既存表示を維持）";
 const labels={confirmed:"位置確認済み",approximate:"概略位置",legacy:"未分類",none:"ピンなし"};
 function validPoint(p){return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=122&&p[0]<=154&&p[1]>=20&&p[1]<=47}
 function samePoint(a,b){return validPoint(a)&&validPoint(b)&&a[0]===b[0]&&a[1]===b[1]}
 // Renderer consumes only already-approved game sites. Candidate queue JSON is NEVER input.
 // Precision review must be bound to the exact already-approved position/approval row and version.
 // Release-generation must independently validate the precision review and new ⑥ approval evidence.
 function classification(site){
  if(!site||site.publicPin!==true||!validPoint(site.point)||site.pinReview?.decision!=="可"||
     !["green","yellow","red"].includes(site.pinReview.accessStatus)||site.pinApproval?.user!=="公開OK")return "none";
  const p=site.pinPrecision,a=site.pinApproval;
  if(!p||p.siteId!==site.siteId||p.bReview!=="B合格"||p.userApproval!=="公開OK"||
     p.approvalRow!==a.sheetRow||p.approvalVersion!==a.version||p.positionReviewRow!==site.pinReview.sourceSheetRow||
     !samePoint(p.expectedPoint,site.point)||!["confirmed","approximate"].includes(p.classification))return "legacy";
  return p.classification;
 }
 function trianglePath(x,y,r){
  // Pixel-space curved onigiri triangle, same visual centre and hit box across zoom.
  const q=(a,b)=>[+(x+a*r).toFixed(3),+(y+b*r).toFixed(3)].join(" ");
  return "M"+q(-.22,-.83)+" Q"+q(0,-1.14)+" "+q(.22,-.83)+" L"+q(.93,.44)+" Q"+q(1.18,.88)+" "+q(.64,.88)+" L"+q(-.64,.88)+" Q"+q(-1.18,.88)+" "+q(-.93,.44)+" Z";
 }
 function install(L){
  if(!L?.CircleMarker||!L?.SVG)throw Error("Leaflet SVG renderer required");
  return L.CircleMarker.extend({
   _updatePath:function(){
    if(this._empty()){this._renderer._setPath(this,"M0 0");return}
    this._renderer._setPath(this,trianglePath(this._point.x,this._point.y,this._radius));
   }
  });
 }
 function addNotice(popup,site,document){
  const c=classification(site);
  if(c!=="approximate"&&c!=="legacy")return popup;
  const p=document.createElement("p");p.className="geo-precision-note";
  p.dataset.precision=c;p.textContent=c==="approximate"?NOTICE:LEGACY;
  popup.append(p);return popup;
 }
 function makeLayers({L,triangleClass,site,renderer,acquired,appearance,haloGroup,pinGroup,onOpen,deferMount=false}){
  const c=classification(site);
  if(c==="none")return null;
  const [lng,lat]=site.point;
  const halo=acquired?"#151515":"#ffffff";
  const make=(ll,opts)=>c==="approximate"?new triangleClass(ll,opts):L.circleMarker(ll,opts);
  const h=make([lat,lng],{renderer,radius:10.5,color:halo,weight:1,fillColor:halo,fillOpacity:1,interactive:false,className:"sengoku-pin-halo geo-halo geo-"+c});
  const m=make([lat,lng],{renderer,radius:7,color:appearance.stroke,fillColor:appearance.fill,weight:2,opacity:1,fillOpacity:.98,bubblingMouseEvents:false,className:"geo-pin geo-"+c});
  const mountHalo=()=>h.addTo(haloGroup);
  const mountMarker=()=>{
   m.addTo(pinGroup);
   m.on("click",ev=>{if(ev.originalEvent)L.DomEvent.stopPropagation(ev.originalEvent);onOpen(site)});
   const path=m.getElement();
   if(path){
    path.setAttribute("tabindex","0");path.setAttribute("role","button");
    path.setAttribute("aria-label",site.name+"、"+labels[c]+"、"+appearance.label+"、"+(acquired?"獲得済み":"未獲得"));
    path.dataset.siteId=site.siteId;path.dataset.precision=c;path.dataset.acquired=String(acquired);
    L.DomEvent.on(path,"keydown",e=>{if(e.key==="Enter"||e.key===" "){L.DomEvent.preventDefault(e);L.DomEvent.stopPropagation(e);onOpen(site)}});
   }
  };
  if(!deferMount){mountHalo();mountMarker()}
  return {halo:h,marker:m,classification:c,mountHalo,mountMarker};
 }
 function renderBatch(common,items){
  const pairs=items.map(item=>makeLayers({...common,...item,deferMount:true})).filter(Boolean);
  // Match the existing game's two-pass painter: all noninteractive underlays
  // below every interactive colored center, even when sites overlap.
  pairs.forEach(p=>p.mountHalo());
  pairs.forEach(p=>p.mountMarker());
  return pairs;
 }
 return {classification,trianglePath,install,makeLayers,renderBatch,addNotice,NOTICE,LEGACY};
});
