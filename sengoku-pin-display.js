/* v2 approved pin display renderer.
 * 16 separately user-approved ⑥ revisions are structured; remaining 403
 * retain their legacy approved safety notes and attribution until their own
 * display revisions have the required B and user approval.
 * No mutable user records, site IDs, acquisition logic or raw review text change.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.SengokuPinDisplay=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const labels={green:'通常見学可能',yellow:'注意あり',red:'危険・立入制限あり'};
 // Independently reviewed position links only. Do not promote arbitrary sourceUrls,
 // positionEvidenceUrl, internal review text, or a catalogue's HTTPS strings to permission.
 // Fixed entries: prior Usui approval plus the five approved side-URL connections
 // MGMT-SOURCE-LINK-DEPT-41-20261211-v1. Original raw URL and primary source URL
 // are distinct; only the independently fixed canonical href may be rendered.
 const POSITION_LINKS=Object.freeze({
  'sg2site-a-yoshihiro-usui-20261125':Object.freeze({
   row:4937,version:'v3',sha256:'d8a1f52db66b7ccbdbb2f046b58a5edf41d8048d6b4eeceae16fc296b1342001',
   positionRow:577,personId:'sg-17496a5d9dfa',sourceId:'sg2src-a-kagekatsu-pos-1473-20261201',
   point:Object.freeze([140.178667,35.738782]),
   url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000134300.html'
  }),
  "sg2site-a-shinano-zenkoji":Object.freeze({
   row:1720,
   version:"v2",
   sha256:"cd3873cd6079cbb5a6fa7eae4df83c78e26a5f2f38615985229ad7a1de2af0a8",
   positionRow:295,
   personId:"sg-4c0c12460efa",
   sourceId:"sg2src-a-shinano-zenkoji-20261108",
   url:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000298900.html",
   rawUrl:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000298900.html",
   primaryUrl:"https://www.zenkoji.jp/about/",
   bodyRow:2698,
   bodyVersion:"v3",
   bodySHA256:"aa7cf208bf1dab6fbd4ea0719d7b06ea9b030d92f361a5ecc4285d471c362a69",
   bodyPersonId:"sg-4c0c12460efa\nsg-98514cee0056",
   sourceRow:1108,
   accessStatus:"green",
   point:Object.freeze([138.187714,36.661549])
  }),
  "sg2site-a-kai-zenkoji":Object.freeze({
   row:1721,
   version:"v2",
   sha256:"e11b58faa3c0d65bfb93d34a351b97ddf9af816ecfc034f08b5e90da128aa1be",
   positionRow:296,
   personId:"sg-4c0c12460efa",
   sourceId:"sg2src-a-kai-zenkoji-20261108",
   url:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000088300.html",
   rawUrl:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000088300.html",
   primaryUrl:"https://www.kai-zenkoji.or.jp/cultural.html",
   bodyRow:2647,
   bodyVersion:"v3",
   bodySHA256:"5f227afc6c76b635ac0540ca5fb85c1e1495b345c2a62291342ead8e918f44d3",
   bodyPersonId:"sg-4c0c12460efa",
   sourceRow:1109,
   accessStatus:"green",
   point:Object.freeze([138.592606,35.666664])
  }),
  "sg2site-a-kenshin-kyoto-gosho":Object.freeze({
   row:1722,
   version:"v2",
   sha256:"516d13ed4d4a6e224dde08a22c8b6b7b7d02a1283e2bf477d913b9c7f18db78e",
   positionRow:298,
   personId:"sg-dc8c550d8769",
   sourceId:"sg2src-a-kunaicho-gosho-20261108",
   url:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000202000.html",
   rawUrl:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000202000.html",
   primaryUrl:"https://kyoto-gosho.kunaicho.go.jp/",
   bodyRow:2885,
   bodyVersion:"v3",
   bodySHA256:"183dfe900fd70b4faad396a5550a1206dc7d80c423f72370f1e4728091d53881",
   bodyPersonId:"sg-dc8c550d8769",
   sourceRow:1111,
   accessStatus:"yellow",
   point:Object.freeze([135.762144,35.024098])
  }),
  "sg2site-masayuki-yakata":Object.freeze({
   row:2053,
   version:"v2",
   sha256:"ff5c26ce984f4d0285232402d818c93fa4d226ccb928a95e2539f61a9eeb0f0d",
   positionRow:286,
   personId:"sg-61b29c703206",
   sourceId:"sg2src-b-location-286-20261108",
   url:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000060500.html",
   rawUrl:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000060500.html",
   primaryUrl:"https://ueda-kanko.or.jp/spot/yakataato/",
   bodyRow:3519,
   bodyVersion:"v3",
   bodySHA256:"c29dde286407dcf3b3696b7d672e085c502ffd69bd94061ed400f00e33271a8a",
   bodyPersonId:"sg-61b29c703206",
   sourceRow:1017,
   accessStatus:"green",
   point:Object.freeze([138.317503,36.431643])
  }),
  "sg2site-sakon-tsubai":Object.freeze({
   row:2057,
   version:"v2",
   sha256:"d26558e85e4a20af32a9994ef33d3283404b6478a91b6f4e31c092c87901a598",
   positionRow:290,
   personId:"sg-master-1045",
   sourceId:"sg2src-b-rule-new-tsubai-20261108",
   url:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000025400.html",
   rawUrl:"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000025400.html。CODH",
   primaryUrl:"https://www.pref.nara.lg.jp/ikasu-nara/bunkashigen/main10517.html",
   bodyRow:3312,
   bodyVersion:"v3",
   bodySHA256:"3ba322935bc718a552a72147e3e89fbc48930cb1f8d9c3048f7bdd5a5790bfa2",
   bodyPersonId:"sg-master-1045",
   sourceRow:1049,
   accessStatus:"yellow",
   point:Object.freeze([135.714679,34.621325])
  })
 });
 const safeUrl=url=>{
  if(typeof url!=='string'||!/^https:\/\/[^\s\\\u0000-\u001f\u007f]+$/.test(url)||
   /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(url)||!/^https:\/\/[a-z0-9][a-z0-9.-]*(?::443)?(?:[/?#]|$)/i.test(url))return false;
  try{
   const p=new URL(url),host=p.hostname.toLowerCase();
   return p.protocol==='https:'&&!p.username&&!p.password&&!p.port&&
    /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(host)&&
    !/\.(?:local|localhost|internal|invalid|test|example|onion|home|lan)$/.test(host);
  }catch{return false}
 };
 function positionEvidence(site){
  if(!site||site.publicPin!==true||site.locationReviewed!==true||site.rightsReviewed!==true||
     site.bStatus!=='合格'||!Object.hasOwn(POSITION_LINKS,site.siteId))return null;
  const e=POSITION_LINKS[site.siteId],a=site.pinApproval,p=site.pinReview;
  if(!a||!p||a.kind!=='史跡'||a.user!=='公開OK'||a.quality!=='品質合格'||a.sourceMatch!=='一致'||
     a.rights!=='地点確認済・権利OK'||a.sourceId!==site.siteId||a.personId!==e.personId||
     a.sheetRow!==e.row||a.version!==e.version||a.sha256!==e.sha256||
     p.decision!=='可'||p.sourceSheetRow!==e.positionRow||p.positionEvidenceUrl!==(e.rawUrl??e.url)||
     !Array.isArray(site.point)||site.point.length!==2||!e.point.every((v,i)=>v===site.point[i])||
     !Array.isArray(p.positionSourceIds)||!p.positionSourceIds.includes(e.sourceId)||
     !Array.isArray(site.sourceIds)||!site.sourceIds.includes(e.sourceId)||
     !Array.isArray(site.sourceUrls)||!site.sourceUrls.includes(e.primaryUrl??e.url)||!safeUrl(e.url))return null;
  if(e.bodyRow!==undefined){
   const b=site.approval;
   if(!b||b.kind!=='史跡'||b.user!=='公開OK'||b.quality!=='品質合格'||b.sourceMatch!=='一致'||
      b.rights!=='地点確認済・権利OK'||b.sourceId!==site.siteId||b.personId!==e.bodyPersonId||
      b.sheetRow!==e.bodyRow||b.version!==e.bodyVersion||b.sha256!==e.bodySHA256||
      p.accessStatus!==e.accessStatus||!safeUrl(e.primaryUrl))return null;
  }
  return e.url;
 }
 function approvedDisplay(site,registry){
  if(!site||site.publicPin!==true||!site.pinReview||!Array.isArray(site.point))return null;
  const r=registry?.[site.siteId],a=r?.approval;
  if(!r||r.siteId!==site.siteId||!a||a.sourceId!==site.siteId||a.kind!=='史跡'||
    a.user!=='公開OK'||a.quality!=='品質合格'||a.bReview!=='B合格'||
    a.sourceMatch!=='一致'||a.rights!=='地点確認済・権利OK'||
    a.version!=='v2'||!Number.isInteger(a.sheetRow)||a.sheetRow<2||
    !Array.isArray(r.expectedPoint)||r.expectedPoint.length!==2||
    !r.expectedPoint.every((n,i)=>n===site.point[i])||
    !Number.isInteger(r.positionSourceSheetRow)||
    r.positionSourceSheetRow!==site.pinReview.sourceSheetRow||
    !['green','yellow','red'].includes(r.accessStatus)||
    typeof r.historyText!=='string'||!r.historyText||
    typeof r.notice!=='string'||!r.notice||
    !/^\d{4}-\d{2}-\d{2}$/.test(r.checkedAt||'')||
    !(r.officialInfoUrl===null||safeUrl(r.officialInfoUrl))||
    !Array.isArray(r.attributions)||!r.attributions.length||
    !r.attributions.every(x=>x&&typeof x.label==='string'&&x.label&&safeUrl(x.url)))return null;
  return r;
 }
 function statusFor(site,registry){return approvedDisplay(site,registry)?.accessStatus||site.pinReview.accessStatus}
 function link(document,url,label){
  const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;return a;
 }
 function makePopup(site,core,document,registry){
  const d=core.pinDetails(site),r=approvedDisplay(site,registry);
  const popup=document.createElement('div');popup.className='sengoku-pin-popup';
  const seen=new Set();
  // Keep the original role labels and one actionable anchor per exact approved href.
  function appendLink(parent,url,label){
   if(!safeUrl(url))return false;
   if(seen.has(url)){parent.append(document.createTextNode(label+'（同一URLは上記リンク）'));return false;}
   seen.add(url);parent.append(link(document,url,label));return true;
  }
  const heading=document.createElement('h3');heading.textContent=d.name;popup.append(heading);
  const history=document.createElement('p');history.className='sengoku-pin-history';
  history.textContent=r?.historyText||site.description;popup.append(history);
  function field(label,value,klass){
   if(value===null||value===undefined||value==='')return;
   const p=document.createElement('p'),b=document.createElement('strong');
   if(klass)p.className=klass;
   b.textContent=label;p.append(b,document.createTextNode(String(value)));popup.append(p);
  }
  field('所在地：',d.municipality);
  const p=r?core.pinPresentation(r.accessStatus):d.access;
  field('見学状況：',p.symbol+' '+p.colorName+'（'+labels[statusFor(site,registry)]+'）');
  if(r){
   field('見学上の注意：',r.notice,'sengoku-pin-visit');
   field('表示位置の種類：',d.positionKind);
   field('情報確認日：',r.checkedAt);
   if(r.officialInfoUrl){
    const official=document.createElement('p'),strong=document.createElement('strong');
    official.className='sengoku-pin-official';strong.textContent='公式案内：';
    official.append(strong);appendLink(official,r.officialInfoUrl,'この史跡の公式案内を開く');popup.append(official);
   }
   const credit=document.createElement('p'),strong=document.createElement('strong');
   credit.className='sengoku-pin-attribution';strong.textContent='出典・ライセンス帰属：';credit.append(strong);
   r.attributions.forEach((a,i)=>{
    if(i)credit.append(document.createTextNode(' / '));
    appendLink(credit,a.url,a.label);
   });
   popup.append(credit);
  }else{
   // Legacy view: keep previously published safety and credit information
   // until an individually B-reviewed and ⑥-approved structured replacement exists.
   field('表示位置：',d.positionKind);
   if(d.restriction)field('立入制限：',d.restriction);
   field('情報確認日：',d.checkedAt);
   if(safeUrl(d.officialInfoUrl)){
    const official=document.createElement('p');
    appendLink(official,d.officialInfoUrl,'見学案内・制限情報（外部サイト）');
    popup.append(official);
   }
   // Independently B/⑥-approved Phase1 pins carry their own position-license
   // credits. Keep earlier published legacy pin display and the 16 structured
   // v2 approvals unchanged. Never expose unapproved ③/⑤ management notes.
   const credits=site.pinReview?.attributions;
   if(Array.isArray(credits)&&credits.length&&credits.every(a=>
     a&&typeof a.label==='string'&&a.label.trim()&&safeUrl(a.url))){
    const line=document.createElement('p'),heading=document.createElement('strong');
    line.className='sengoku-pin-attribution';
    heading.textContent='出典・ライセンス帰属：';
    line.append(heading);
    for(let i=0;i<credits.length;i++){
     if(i)line.append(document.createTextNode(' / '));
     appendLink(line,credits[i].url,credits[i].label);
    }
    popup.append(line);
   }
  }
  const position=positionEvidence(site);
  if(position){
   const line=document.createElement('p'),label=document.createElement('strong');
   line.className='sengoku-pin-position-evidence';label.textContent='個別位置根拠：';line.append(label);
   appendLink(line,position,'位置の出典を読む');popup.append(line);
   // The five approved CODH side-URL connections require the dataset credit
   // independently of the individual link. Preserve existing attribution text;
   // supply the exact approved credit when the old detail lacks it.
   if(POSITION_LINKS[site.siteId].bodyRow!==undefined&&
      !['日本歴史地名大系','施設・地点項目データセット','CODH','CC BY 4.0','10.20676/00000456'].every(v=>popup.textContent.includes(v))){
    field('出典・ライセンス帰属：','『日本歴史地名大系』施設・地点項目データセット（CODH作成、CC BY 4.0、doi:10.20676/00000456）','sengoku-pin-attribution');
   }
  }
  const note=document.createElement('p');note.className='pin-caution';
  const isRestricted=statusFor(site,registry)==='red';
  note.textContent='史跡は対象自治体の制覇で収集できます。100m接近は不要です。 '+d.guidance+(isRestricted?' 立入制限のある場所への接近・経路案内は行いません。':'');
  popup.append(note);
  return popup;
 }
 return {approvedDisplay,statusFor,makePopup,safeUrl,positionEvidence,labels};
});
