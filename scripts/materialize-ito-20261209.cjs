'use strict';
// Exact finite Ito release; input is private and must not enter a public repo.
const {assemble}=require('./materialize-kono-20261209.cjs');
const need=(x,m)=>{if(!x)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x));
function one(s,a,b){need(s.split(a).length===2,'anchor '+a.slice(0,60));return s.replace(a,b)}
const num=x=>x===''||x==null?null:Number(x);
const PID='sg-added-ito-yoshisuke-20261129',VERSION='v2-approved-c-20261209-ito-96';
const ROWS=[4695,4696,4697,4698,4699,4700,4701,4702,4703,4704,4705,4706,4707,4708,4709,4710,4711,4712,4713,4714,4715,4716,4717,4791,4792,4793,4794,4795,4809,4855,4856];
const DIRECT=[776,777,778,779,782,783,784,786,787,788,845,1615],EXCLUDED=[781,785,790,846];
const credits=(name,url)=>({label:name,url});
const kinCredits=[
 credits('国土交通省「街区レベル位置参照情報」令和6年23.0aを加工（Jageocoder辞書2026-04-17）','https://nlftp.mlit.go.jp/cgi-bin/isj/dls/_choose_method.cgi'),
 credits('国土地理院「住居表示住所」','https://www.gsi.go.jp/kihonjohochousa/jukyo_jusho.html'),
 credits('Geolonia 住所データ','https://geolonia.github.io/japanese-addresses/'),
 credits('デジタル庁 アドレス・ベース・レジストリ','https://www.digital.go.jp/policies/base_registry_address'),
 credits('法務省地図データ再加工（G空間情報センターREADME）','https://front.geospatial.jp/moj-chizu-xml-readme/'),
 credits('Jageocoder 利用条件・出典表示','https://jageocoder.info-proto.com/license')
];
function buildIto(f,input,sourceOrder,sha){
 need(input.schema==='SENGOKU-ITO-FIXED-INPUT-20261209-v1'&&input.publicationAuthorized===false&&input.personId===PID&&input.baselineMain==='afc67fa68a3dbd41c5438ada7c17b25856bfe323','input identity');
 const base=JSON.parse(f.catalog),doc=copy(base);need(!base.people.some(p=>p.personId===PID)&&base.people.length===95,'person already exists');
 const rs=input.records;need(same(rs.map(r=>r.row),ROWS)&&rs.every(r=>r.personId===PID)&&new Set(rs.map(r=>r.kind+'|'+r.id)).size===31,'fixed 31 scope');
 const src=new Map(input.sources.map(s=>[s.id,s]));need(src.size===input.sources.length&&[...src.values()].every(s=>s.checked==='本文確認済'&&['利用可','条件付き'].includes(s.rights)&&/^https:\/\//.test(s.url)&&!s.url.includes('mapfan.com')),'source rights');
 const provenance=ids=>{need(Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>src.has(id)),'source scope');return{sourceIds:[...ids],sourceUrls:[...new Set(ids.map(id=>src.get(id).url))]}};
 for(const r of rs){const a=r.approval;need(a?.sheetRow===r.row&&a.version===r.version&&a.personId===PID&&a.kind===r.kind&&a.sourceId===(['人物紹介','完成版ストーリー'].includes(r.kind)?null:r.id)&&a.user==='公開OK'&&a.quality==='品質合格'&&a.handoff==='C候補（別途公開承認）'&&a.sourceMatch==='一致'&&a.sha256===sha(r.body)&&r.N===r.sourceIds.join('\n')&&r.AN.startsWith('PUBLIC-v1␝'+r.key+'␝'),'record approval '+r.row);provenance(r.sourceIds);}
 const direct=input.relations.filter(r=>r.decision==='関係採用'),excluded=input.relations.filter(r=>r.decision==='関係非採用');need(same(direct.map(r=>r.row),DIRECT)&&same(excluded.map(r=>r.row),EXCLUDED)&&direct.every(r=>r.personId===PID&&r.bStatus==='合格'&&r.linkDecision==='関係上対象'&&['本人直接','出来事直接（史料）','出来事直接（公的伝承）'].includes(r.classification))&&excluded.every(r=>r.linkDecision==='関係上対象外'),'relation scope');
 need(input.shared.length===6&&input.shared.every(r=>{const s=base.sites.find(x=>x.siteId===r.siteId);return s&&s.approval.sheetRow===r.oldApproval&&s.approval.version===r.oldVersion&&sha(JSON.stringify(s))===r.oldRecordSHA&&same(s.personIds,r.legacyPersons)&&same(s.municipalityCodes,r.code)}),'shared site baseline');
 const hist=rs.filter(r=>r.kind==='経歴'),sites=rs.filter(r=>r.kind==='史跡'),intro=rs.filter(r=>r.kind==='人物紹介'),story=rs.filter(r=>r.kind==='完成版ストーリー');
 need(hist.length===23&&sites.length===6&&intro.length===1&&story.length===1&&Object.keys(sourceOrder).length===23&&hist.every(r=>Number.isInteger(sourceOrder[r.id])&&sourceOrder[r.id]>=2),'count/master rows');
 const newSites=sites.map(r=>{
  const m=r.site,point=m.point;need(!base.sites.some(x=>x.siteId===r.id)&&m.color==='yellow'&&point.length===2&&point.every(Number.isFinite)&&point[0]>=122&&point[0]<=154&&point[1]>=20&&point[1]<=47&&m.codes.includes(m.code)&&m.positionSourceIds.length===1&&r.sourceIds.includes(m.positionSourceIds[0]),'site scope '+r.row);
  const kin=r.row===4855,source=src.get(m.positionSourceIds[0]);need(kin?m.precision==='approximate'&&m.positionType==='街区参照点'&&r.E.includes('学校敷地に入らず')&&r.E.includes('README保持')&&kinCredits.slice(0,5).every(c=>r.E.includes(c.url)):m.locationKind==='公表史跡POI（歴史情報点）'&&source.url.includes('geoshape.ex.nii.ac.jp/nrct-poi')&&r.E.includes('CC BY 4.0'),'position rights '+r.row);
  const s={siteId:r.id,name:r.title,description:r.body,personIds:[PID],municipalityCodes:m.codes,municipalityCode:m.code,locationReviewed:true,rightsReviewed:true,bStatus:'合格',publicPin:true,point,locationAccuracy:kin?'概略参照点':'実地点確認済',...provenance(r.sourceIds),approval:copy(r.approval),approvedPersonIds:[PID],pinApproval:copy(r.approval),pinPersonIds:[PID],pinReview:{decision:'可',accessStatus:'yellow',sourceSheetRow:m.row,municipality:m.municipality,locationKind:m.locationKind,checkedAt:m.day,restriction:m.restriction,officialInfoUrl:null,positionEvidenceUrl:source.url,positionSourceIds:m.positionSourceIds,approvedE:r.E,attributions:kin?kinCredits:[credits('「日本歴史地名大系」施設・地点項目データセット（CODH作成）doi:10.20676/00000456、CC BY 4.0',source.url),credits('CC BY 4.0 利用条件','https://creativecommons.org/licenses/by/4.0/')]}};
  if(!direct.some(x=>x.siteId===r.id)){need(r.row===4708,'unreviewed standalone site');s.relatedOnly=true;s.relatedPersonIds=[PID];}
  return s;
 });
 const siteMap=new Map([...base.sites,...newSites].map(s=>[s.siteId,s]));
 const rels=direct.map(r=>{need(hist.some(h=>h.id===r.historyId)&&siteMap.has(r.siteId)&&r.key.split('|')[1]===r.personId+'>'+r.historyId+'>'+r.siteId,'direct dependency');return{personId:PID,historyId:r.historyId,siteId:r.siteId,classification:r.classification,bStatus:r.bStatus,linkDecision:r.linkDecision,...provenance(r.sourceIds)}});
 need(new Set(rels.map(r=>r.historyId+'|'+r.siteId)).size===12,'duplicate relation');
 const newHist=hist.map(r=>{
  const f=r.fields;need(f.length===8&&f[2]===r.title&&f[3]===r.body&&f[6]===PID&&!base.histories.some(h=>h.historyId===r.id),'history body');
  const links=rels.filter(x=>x.historyId===r.id).map(x=>[PID,r.id,x.siteId,siteMap.get(x.siteId).municipalityCodes.join(',')].join('>')).sort();
  need(same(links,[...r.links].sort()),'AN link scope '+r.row);
  return {historyId:r.id,personId:PID,kind:links.length?'place':'nonplace',title:r.title,yearText:r.yearText,eventYear:num(f[4]),eventYearEnd:num(f[5]),text:r.body,approval:copy(r.approval),...provenance(r.sourceIds),sourceOrder:sourceOrder[r.id],displayOrder:num(f[7])};
 });
 const text=r=>({text:r.body,yearText:r.yearText,approval:copy(r.approval),...provenance(r.sourceIds)});
 const person={personId:PID,name:intro[0].name,introduction:text(intro[0]),story:{...text(story[0]),unlock:{requiredHistoryCount:23,requiredPlaceHistoryCount:newHist.filter(h=>h.kind==='place').length,historyIdsSHA256:sha(newHist.map(h=>h.historyId).sort().join('\n'))}}};
 need(person.story.unlock.requiredPlaceHistoryCount===10&&!rels.some(r=>r.historyId==='sg2hist-a-ito-death-20261129'),'story/death scope');
 doc.version=VERSION;doc.people.push(person);doc.histories.push(...newHist);doc.sites.push(...newSites);doc.relations.push(...rels);
 for(const k of ['people','histories','sites','relations','municipalityAwards'])need(same(doc[k].slice(0,base[k].length),base[k]),'old content changed '+k);
 const pinMeta=Object.fromEntries(newSites.map(s=>[s.siteId,[s.pinApproval.sheetRow,s.pinReview.sourceSheetRow,s.point[0],s.point[1],s.pinReview.accessStatus,s.pinReview.checkedAt,s.pinApproval.version]]));
 let core=f.core;core=one(core,'  const isSomaVersion=v=>v===NORMAL_SOMA_VERSION||v===RIGHTS_VERSION;','  const ITO_VERSION='+JSON.stringify(VERSION)+', ITO_PID='+JSON.stringify(PID)+';\n  const isRightsVersion=v=>v===RIGHTS_VERSION||v===ITO_VERSION;\n  const isSomaVersion=v=>v===NORMAL_SOMA_VERSION||isRightsVersion(v);').replaceAll('doc.version===RIGHTS_VERSION','isRightsVersion(doc.version)');
 core=one(core,'(isSomaVersion(doc.version)&&p.personId===SOMA_PID))','(isSomaVersion(doc.version)&&p.personId===SOMA_PID)||(doc.version===ITO_VERSION&&p.personId===ITO_PID))');
 need(core.split('personMap.size===(isSomaVersion(doc.version)?95:94)').length===3,'person count anchors');core=core.replaceAll('personMap.size===(isSomaVersion(doc.version)?95:94)','personMap.size===(doc.version===ITO_VERSION?96:isSomaVersion(doc.version)?95:94)');
 core=one(core,'&&(!isSomaVersion(doc.version)||personMap.has(SOMA_PID))&&','&&(!isSomaVersion(doc.version)||personMap.has(SOMA_PID))&&(doc.version!==ITO_VERSION||personMap.has(ITO_PID))&&');
 core=one(core,'?Object.freeze({"sg2site-a-ujiteru-hachioji-20261113":','?Object.freeze({...(doc.version===ITO_VERSION?'+JSON.stringify(pinMeta)+':{}),"sg2site-a-ujiteru-hachioji-20261113":');
 core=core.replaceAll('(isSomaVersion(doc.version)&&personMap.size===95)','(isSomaVersion(doc.version)&&personMap.size===(doc.version===ITO_VERSION?96:95))');
 core=one(core,'&&siteMap.size===606&&doc.sites.filter(s=>s.publicPin).length===554','&&siteMap.size===(doc.version===ITO_VERSION?612:606)&&doc.sites.filter(s=>s.publicPin).length===(doc.version===ITO_VERSION?560:554)');
 const guard='    const retiredHistories=new Map();',hash=sha(JSON.stringify({people:doc.people,histories:doc.histories,sites:doc.sites,relations:doc.relations,municipalityAwards:doc.municipalityAwards}));
 core=one(core,guard,'    if(doc.version===ITO_VERSION)check(sha256(JSON.stringify({people:doc.people,histories:doc.histories,sites:doc.sites,relations:doc.relations,municipalityAwards:doc.municipalityAwards}))==='+JSON.stringify(hash)+', "伊東限定31件・旧承認保全の固定カタログ不一致");\n'+guard);
 const kin=newSites.find(s=>s.approval.sheetRow===4855),ki=sites.find(r=>r.row===4855);
 const out=assemble(f,doc,core,f.index,'ito',ROWS,sha,null,geo=>geo.entries.push({siteId:kin.siteId,classification:'approximate',positionType:'街区参照点',bDecision:'B合格',userDecision:'公開OK',approvalRow:4855,approvalVersion:'v2',approvalSHA256:kin.pinApproval.sha256,positionReviewRow:kin.pinReview.sourceSheetRow,point:kin.point,reviewEvidenceSHA256:ki.site.reviewSHA256}));
 need(out.l.rows.length===2526,'ledger count');const old=new Map(out.oldLedger.rows.map(r=>[r[0]+'|'+r[1],r.slice(0,8)]));need(out.l.rows.filter(r=>old.has(r[0]+'|'+r[1])).every(r=>same(old.get(r[0]+'|'+r[1]),r.slice(0,8)))&&out.l.rows.filter(r=>!old.has(r[0]+'|'+r[1])).length===31,'old ledger changed');
 return out;
}
module.exports={buildIto};
