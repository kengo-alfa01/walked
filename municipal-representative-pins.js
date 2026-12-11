/* GEO-MUNICIPAL-PIN-20261206-v1 — isolated, display-only prototype.
   Never creates an award, visit, site GPS, or storage record. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.MunicipalRepresentativePins=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const NOTE='このピンは自治体を示す概略的な代表点です。史跡や役場の正確な所在地を示すものではありません。';
 const SAME=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&new Set(a).size===a.length&&new Set(b).size===b.length&&a.length===b.length&&a.every(v=>b.includes(v));
 const codeOK=c=>typeof c==='string'&&/^\d{5}$/.test(c);
 const pointOK=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=122&&p[0]<=154&&p[1]>=20&&p[1]<=46;
 function relatedPeople(index,site){
  const ids=new Set(site.approvedPersonIds||site.personIds||[]);
  for(const [hid,sids] of index.linkSites||[])if(sids.has(site.siteId))ids.add(index.histories.get(hid)?.personId);
  for(const a of index.municipalityAwards?.values()||[])if(a.classification==='墓所特例'&&a.relatedSiteId===site.siteId)ids.add(a.personId);
  return [...ids].filter(id=>index.people.has(id));
 }

 // Production data must be independently version/byte bound. Do not expose
 // the prototype review table or treat an isolated test as an approval.
 const authorizedPairs=new WeakMap();
 const hashOK=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
 const fixedPointsSHA='a969290c1cf3c0910f8387b99207e0a92a10b739c11988e4cc4d1aa026bb5c9d';
 function siteMatches(index,e){
  const s=index.sites.get(e.siteId),a=s?.approval;
  return !!(s&&a&&e.bDecision==='B合格'&&e.userDecision==='公開OK'&&e.approvalMatch==='一致'&&e.rights==='自治体確認済・権利OK'&&e.precision==='none'&&hashOK(e.reviewEvidenceSHA256)&&hashOK(e.approvalSHA256)&&e.approvalSHA256===a.sha256&&a.user==='公開OK'&&a.quality==='品質合格'&&a.sourceMatch==='一致'&&a.kind==='史跡'&&a.sourceId===s.siteId&&Number.isInteger(e.approvalRow)&&e.approvalRow>=2&&a.sheetRow===e.approvalRow&&a.version===e.version&&s.name===e.name&&s.publicPin===false&&s.point===null&&!s.pinApproval&&!s.pinReview&&s.bStatus==='合格'&&s.locationReviewed===true&&s.rightsReviewed===true&&SAME(e.codes,s.codes)&&e.codes.length>0&&e.codes.every(codeOK));
 }
 function prepareRelease(index,manifestText,pointsText,expected,actualCatalogSHA,sha){
  if(!index?.sites||typeof sha!=='function'||!expected||!hashOK(expected.manifestSHA256)||!hashOK(expected.catalogSHA256)||expected.catalogSHA256!==actualCatalogSHA||expected.pointsSHA256!==fixedPointsSHA||typeof manifestText!=='string'||typeof pointsText!=='string'||sha(manifestText)!==expected.manifestSHA256||sha(pointsText)!==fixedPointsSHA)throw Error('municipal release bytes or catalogue mismatch');
  const m=JSON.parse(manifestText),p=JSON.parse(pointsText);
  if(m.schema!=='GEO-MUNICIPAL-RELEASE-v1'||m.prototypeOnly!==false||m.catalogVersion!==index.version||m.catalogSHA256!==actualCatalogSHA||m.pointsSHA256!==fixedPointsSHA||!Array.isArray(m.entries)||p.schema!=='GEO-MUNICIPAL-PROTOTYPE-v1'||p.displayPolicy!=='GEO-MUNICIPAL-PIN-20261207-v2'||!Array.isArray(p.entries)||p.entries.length!==1892||new Set(p.entries.map(x=>x.code)).size!==1892)throw Error('municipal release contract mismatch');
  const validCodes=new Set(p.entries.filter(x=>codeOK(x.code)&&pointOK(x.point)&&x.crs==='EPSG:4326'&&x.attribution&&x.license&&x.sourceURL&&x.name&&(x.state==='verified-prototype'||(x.state==='approximate-prototype'&&['approximate-p05','approximate-boundary','approximate-address'].includes(x.sourceKind)))).map(x=>x.code));
  if(validCodes.size!==1892)throw Error('fixed display points invalid');
  const seen=new Set(),entries=[];
  for(const e of m.entries){
   if(seen.has(e?.siteId)||!siteMatches(index,e)||!e.codes.every(c=>validCodes.has(c)))throw Error('municipal release approval mismatch');
   seen.add(e.siteId);
   entries.push(Object.freeze({siteId:e.siteId,name:e.name,codes:Object.freeze(e.codes.slice()),version:e.version,approvalRow:e.approvalRow,approvalSHA256:e.approvalSHA256,reviewEvidenceSHA256:e.reviewEvidenceSHA256,bDecision:e.bDecision,userDecision:e.userDecision,precision:e.precision,disposition:'candidate',liveStatus:'現行一致',approvalStatus:'公開OK',approvalMatch:'一致',rights:e.rights}));
  }
  const review=Object.freeze({schema:'GEO-MUNICIPAL-RELEASE-REVIEW-v1',prototypeOnly:false,catalogVersion:index.version,entries:Object.freeze(entries)});
  const points=Object.freeze({...p,prototypeOnly:false,catalogVersion:index.version,entries:Object.freeze(p.entries.map(x=>Object.freeze({...x,point:Object.freeze(x.point.slice())})))});
  authorizedPairs.set(review,points);
  return Object.freeze({review,points});
 }
 function build(index,review,points,selected=null,owned=new Set()){
  const result=new Map();
  const release=!!(review&&authorizedPairs.get(review)===points);
  const prototype=review?.schema==='GEO-MUNICIPAL-SITE-REVIEW-v1'&&review.prototypeOnly===true&&points?.prototypeOnly===true;
  if(!index?.sites||(!prototype&&!release)||points?.schema!=='GEO-MUNICIPAL-PROTOTYPE-v1'||review.catalogVersion!==index.version||points.catalogVersion!==index.version||!Array.isArray(review.entries)||!Array.isArray(points.entries))return result;
  const offices=new Map(),badCodes=new Set();
  for(const o of points.entries){
   if(!codeOK(o.code)||!pointOK(o.point)||!(o.state==='verified-prototype'||(points.displayPolicy==='GEO-MUNICIPAL-PIN-20261207-v2'&&o.state==='approximate-prototype'&&['approximate-p05','approximate-boundary','approximate-address'].includes(o.sourceKind)))||o.crs!=='EPSG:4326'||!o.officialEvidence||!o.sourceURL||!o.attribution||!o.license||!o.name)continue;
   if(offices.has(o.code))badCodes.add(o.code);
   offices.set(o.code,o);
  }
  for(const code of badCodes)offices.delete(code);
  const seen=new Set(),duplicates=new Set();
  for(const a of review.entries){if(seen.has(a.siteId))duplicates.add(a.siteId);seen.add(a.siteId);}
  for(const r of review.entries){
   const s=index.sites.get(r.siteId),a=s?.approval;
   if(release&&!siteMatches(index,r))continue;
   if(duplicates.has(r.siteId)||!s||r.disposition!=='candidate'||r.liveStatus!=='現行一致'||r.approvalStatus!=='公開OK'||r.approvalMatch!=='一致'||r.rights!=='自治体確認済・権利OK'||s.publicPin!==false||s.point!==null||s.pinApproval||s.pinReview||s.bStatus!=='合格'||s.locationReviewed!==true||s.rightsReviewed!==true||a?.user!=='公開OK'||a.sourceMatch!=='一致'||a.sheetRow!==r.approvalRow||a.version!==r.version||s.name!==r.name||!SAME(r.codes,s.codes)||!r.codes.length||!r.codes.every(codeOK))continue;
   const persons=relatedPeople(index,s);
   if(selected&&!persons.includes(selected))continue;
   for(const code of r.codes){
    if(!result.has(code))result.set(code,{code,office:offices.get(code)||null,sites:[]});
    result.get(code).sites.push({id:s.siteId,name:s.name,description:s.description||'',personNames:persons.map(id=>index.people.get(id)?.name).filter(Boolean),acquired:owned.has(s.siteId)});
   }
  }
  for(const g of result.values())g.sites.sort((a,b)=>a.id.localeCompare(b.id));
  return result;
 }
 function nearby(targets,origin,project,radius=32){
  const p=project(origin);
  return targets.filter(t=>{const q=project(t.latlng);return Math.hypot(p.x-q.x,p.y-q.y)<=radius;});
 }
 function create({L,map,document,sheet}){
  const layer=L.layerGroup().addTo(map),pane=map.createPane('municipal-representatives');pane.style.zIndex='610';pane.style.pointerEvents='none'; // Below ordinary historic-site pane (625), above map fills.
  let groups=new Map(),targets=[],ordinary=[];
  const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
  const btn=(txt,fn)=>{const b=el('button',txt,'mpin-choice');b.type='button';b.addEventListener('click',fn);return b};
  const notice=()=>el('p',NOTE,'mpin-note');
  function detail(g,s){
   const box=el('div',undefined,'mpin-list');box.append(notice(),el('p',s.acquired?'獲得済み':'未獲得','mpin-state'),el('p','関連人物：'+(s.personNames.join('・')||'—')),el('p',s.description),btn('一覧に戻る',()=>openGroup(g.code)));
   sheet.openContent({id:'municipal:detail:'+g.code+':'+s.id,title:s.name,content:box});
  }
  function openGroup(code){
   const g=groups.get(code);if(!g?.office||!g.sites.length)return false;
   const box=el('div',undefined,'mpin-list'),n=g.sites.filter(s=>s.acquired).length;
   box.append(notice(),el('p','獲得済み '+n+' / '+g.sites.length+' 史跡','mpin-state'));
   for(const s of g.sites){
    const b=btn('',()=>detail(g,s));b.dataset.siteId=s.id;
    b.append(el('strong',s.name),el('span','関連人物：'+(s.personNames.join('・')||'—')),el('span',s.acquired?'獲得済み':'未獲得','mpin-state'));box.append(b);
   }
   const credit=el('p',g.office.attribution,'mpin-attribution');
   const appendCredit=(url,label)=>{if(typeof url!=='string'||!/^https:\/\/[a-z0-9][a-z0-9.-]*(?:\/|$)/i.test(url)||/[\s\\]/.test(url))return;const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';credit.append(document.createTextNode(' / '),a);};
   appendCredit(g.office.sourceURL,'自治体代表点データの出典');
   if(g.office.license.includes('CC BY 4.0'))appendCredit('https://creativecommons.org/licenses/by/4.0/deed.ja','CC BY 4.0 利用条件');
   else if(g.office.license.includes('PDL1.0'))appendCredit('https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html','国土地理院コンテンツ利用規約（PDL1.0）');
   box.append(credit);
   sheet.openContent({id:'municipal:'+code,title:g.office.name+'の位置非表示史跡',content:box});return true;
  }
  function openTarget(t){
   if(t.kind==='municipal')return openGroup(t.code);
   return sheet.open(t.site);
  }
  function choose(t){
   const priority=c=>c.kind==='municipal'?3:({green:0,yellow:1,red:2})[c.accessStatus]??3;
   const candidates=nearby([...targets,...ordinary],t.latlng,ll=>map.latLngToContainerPoint(ll),34).sort((a,b)=>priority(a)-priority(b));
   if(candidates.length<=1)return openTarget(t);
   const box=el('div',undefined,'mpin-list');box.append(notice(),el('p','近接・重複するピンから選択してください。'));
   for(const c of candidates)box.append(btn(c.label,()=>openTarget(c)));
   sheet.openContent({id:'municipal:overlap',title:'ピンを選択',content:box});return true;
  }
  function clear(){
   layer.clearLayers();groups=new Map();targets=[];ordinary=[];
   if(sheet.activeSiteId?.startsWith('municipal:'))sheet.close();
  }
  function refresh(index,review,points,selected,owned,normalTargets){
   clear();ordinary=normalTargets||[];groups=build(index,review,points,selected,owned);
   for(const g of groups.values()){
    if(!g.office||!g.sites.length)continue;
    const count=g.sites.length,latlng=L.latLng(g.office.point[1],g.office.point[0]),t={kind:'municipal',code:g.code,latlng,label:g.office.name+'の位置非表示史跡（'+count+'件）'};
    const icon=L.divIcon({className:'mpin-icon',html:'<span class="mpin-number">'+count+'</span>',iconSize:[44,44],iconAnchor:[22,22]});
    const marker=L.marker(latlng,{pane:'municipal-representatives',icon,keyboard:true,title:t.label,alt:t.label,bubblingMouseEvents:false});
    marker.on('click',e=>{if(e.originalEvent)L.DomEvent.stopPropagation(e.originalEvent);choose(t);});
    marker.addTo(layer);targets.push(t);
   }
  }
  function openOrdinary(site,latlng){
   const t={kind:'ordinary',site,latlng,label:site.name};
   const hasGrey=nearby(targets,latlng,ll=>map.latLngToContainerPoint(ll),34).length;
   return hasGrey?choose(t):sheet.open(site);
  }
  return {clear,refresh,openOrdinary,openGroup,get groups(){return groups;},get markers(){return layer.getLayers();}};
 }
 return {NOTE,build,relatedPeople,nearby,create,prepareRelease};
});
