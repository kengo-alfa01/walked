// QA-only adapter. No real approval or public output. Use only private input outside the repository.
'use strict';
function need(ok,msg){if(!ok)throw Error(msg)}

function clone(v){return JSON.parse(JSON.stringify(v))}

function list(v){return String(v??"").split("\n").filter(Boolean)}

function ver(v){need(/^v[1-9]\d*$/.test(v),"invalid version");return Number(v.slice(1))}

function pack(xs){return xs.map(x=>{x=String(x??"");return x.length+":"+x}).join("␞")}

function unpack(t){need(typeof t==="string","packet not string");const a=[];let p=0;while(p<t.length){const m=/^(0|[1-9]\d*):/.exec(t.slice(p));need(m,"packet length header");p+=m[0].length;const n=Number(m[1]);need(Number.isSafeInteger(n)&&p+n<=t.length,"packet overflow");a.push(t.slice(p,p+n));p+=n;if(p<t.length){need(t[p]==="␞"&&p+1<t.length,"packet delimiter");p++}}return a}

function unique(xs){return new Set(xs).size===xs.length}

function sameSet(a,b){return Array.isArray(a)&&Array.isArray(b)&&unique(a)&&unique(b)&&a.length===b.length&&a.every(x=>b.includes(x))}

function findOne(xs,fn,why){const a=xs.filter(fn);need(a.length===1,why);return a[0]}

function parsePacket(p,key){const a=String(p).split("␝");need(a[0]==="PUBLIC-v1"&&a[1]===key&&(a.length===3||a.length===5&&a[3]==="RELATED-v1"),"packet identity");const body=unpack(a[2]),related=a.length===5?unpack(a[4]):null;need(!related||related.length===1,"RELATED framing");return{body,related:related?.[0]??null,rawBody:a[2]}}

function geoBlock(e,identity){const lines=String(e).split("\n"),at=lines.indexOf("【GEO-20261203-v1｜位置精度】");need(at>=0&&lines.lastIndexOf("【GEO-20261203-v1｜位置精度】")===at,"GEO block missing or duplicate");const id=`元史跡ID=${identity.id}｜人物ID=${identity.owners.join(";")}｜版=${identity.version}`;need(lines[at+1]===id,"GEO M/ID/version mismatch");let k=at+2;if(identity.engineer){need(lines[k]===`工程人物ID=${identity.engineer}`,"GEO engineer mismatch");k++}const m=/^精度区分=(approximate|none)｜位置種別=([^｜]+)｜形状=([^｜]+)$/.exec(lines[k]??"");need(m,"GEO precision invalid");if(m[1]==="none"){need(m[2]==="なし"&&m[3]==="なし"&&lines[k+1]==="位置公開なし"&&!lines.slice(k+1).some(l=>/^(緯度=|経度=|座標出典=|出典表示=)/.test(l)),"none location leak");return{precision:"none",shape:"なし",positionType:"なし",point:null,color:null,sourceId:null}}const n=/^緯度=([+-]?\d+(?:\.\d+)?)｜経度=([+-]?\d+(?:\.\d+)?)｜見学色=(赤|黄|緑)$/.exec(lines[k+1]??"");need(m[3]==="おにぎり三角"&&n,"approximate geometry");const point=[Number(n[2]),Number(n[1])];need(point.every(Number.isFinite)&&point[0]>=122&&point[0]<=154&&point[1]>=20&&point[1]<=47,"coordinate range");const src=lines.slice(k+2).filter(l=>l.startsWith("座標出典="));need(src.length===1,"missing position source");const sourceId=src[0].split("｜")[0].slice("座標出典=".length);need(sourceId&&identity.sources.includes(sourceId),"position source not approved scope");need(lines.slice(k+2).some(l=>l.startsWith("出典表示=")),"attribution missing");return{precision:m[1],shape:m[3],positionType:m[2],point,color:{赤:"red",黄:"yellow",緑:"green"}[n[3]],sourceId}}

function checkMock(plan,receipt){need(receipt?.testOnly===true&&receipt?.publicationAuthorized===false,"isolated synthetic gate only");need(receipt.key===plan.key&&receipt.E===plan.E&&receipt.N===plan.N&&receipt.AN===plan.AN&&receipt.AO===plan.AN&&receipt.J==="C候補（別途公開承認）"&&receipt.F==="公開OK"&&receipt.P==="一致","simulated E/N/J/AN/AO mismatch");return true}

function mockReceipt(plan){return {testOnly:true,publicationAuthorized:false,key:plan.key,E:plan.E,N:plan.N,AN:plan.AN,AO:plan.AN,J:"C候補（別途公開承認）",F:"公開OK",P:"一致"}}

function rejectFormal(plan){need(plan.formal?.actualRow>0&&plan.formal?.F==="公開OK"&&plan.formal?.J==="C候補（別途公開承認）"&&plan.formal?.AO===plan.AN&&plan.formal?.publicationAuthorized===true,"formal approval/publication missing");throw Error("QA program cannot generate a production release")}

function relationKey(r){return `${r.personId}>${r.historyId}>${r.siteId}`}

function checkBase(base){need(base&&base.schemaVersion==="walked.sengoku.v2.approved.v1"&&Array.isArray(base.people)&&Array.isArray(base.histories)&&Array.isArray(base.sites)&&Array.isArray(base.relations),"validated base catalogue required")}

// An existing position-none approval can only be REFERENCED. It cannot
// authorize a different person's history or recreate the site.
function sharedNoneHistory(base,plan,p,rels){
 const r=plan.sharedNoneReference;
 need(r&&rels.length===1&&plan.relationVersions.length===1,"shared none reference missing or ambiguous");
 const keys=["siteKey","approvalRow","approvalVersion","approvalSHA256","approvalESHA256","approvalNSHA256","approvedOwners","legacyPersons","legacyRelationKeys","municipalityCode","precision","engineer","relationVersionKey","classification","bStatus","linkDecision"];
 need(sameSet(Object.keys(r),keys),"unexpected shared reference field (position/owner leak)");
 const relation=rels[0],site=findOne(base.sites,s=>s.siteId===relation.siteId,"shared site not unique"),a=site.approval,n=site.noneApproval;
 // This finite Kurokawa v4 case must not fall back to v3/v4 location data.
 if(site.siteId==="sg2site-masamune-kurokawa"&&plan.person==="sg-334f0ad961e2"){
  need(plan.id==="sg2hist-a-kagekatsu-aizu-20261130"&&plan.version==="v4"&&r.approvalRow===4896&&r.approvalVersion==="v5"&&r.relationVersionKey===("関係|"+relationKey(relation)+"|v4"),"Kurokawa finite version contract");
  need(r.legacyPersons.length===3&&r.legacyRelationKeys.length===6&&r.approvedOwners.length===1,"Kurokawa legacy scope count");
 }
 need(["point","geometry","position","pinReview","pinApproval","pinPrecision","color","coordinates","publicPin","personIds","approvedPersonIds","site","siteOutput","locationAccuracy"].every(k=>!(k in plan)),"history contains prohibited site/position fields");
 need(r.siteKey==="史跡|"+site.siteId+"|"+a?.version&&r.approvalVersion===a?.version&&r.approvalRow===a?.sheetRow&&r.approvalSHA256===a?.sha256&&a.user==="公開OK"&&a.sourceMatch==="一致"&&a.quality==="品質合格"&&a.handoff==="C候補（別途公開承認）","shared approval row/version mismatch");
 need(n?.precision==="none"&&n.approvalRow===a.sheetRow&&n.version===a.version&&n.approvalESHA256===r.approvalESHA256&&n.approvalNSHA256===r.approvalNSHA256&&r.precision==="none"&&site.publicPin===false&&site.point===null&&["pinApproval","pinReview","pinApprovalText","pinPersonIds","pinOwnerEvidence","pinPrecision","locationAccuracy"].every(k=>!(k in site)),"shared none or rights metadata mismatch");
 need(sameSet(r.approvedOwners,site.approvedPersonIds||[])&&sameSet(r.approvedOwners,String(a.personId).split("\n"))&&sameSet(r.legacyPersons,site.personIds)&&!r.approvedOwners.includes(plan.person)&&!r.legacyPersons.includes(plan.person)&&r.engineer===plan.person,"old approval M / engineer separation mismatch");
 const old=base.relations.filter(x=>x.siteId===site.siteId).map(relationKey);
 need(sameSet(r.legacyRelationKeys,old)&&!old.includes(relationKey(relation))&&r.relationVersionKey===plan.relationVersions[0]&&r.relationVersionKey.split("|")[1]===relationKey(relation)&&r.classification==="本人直接"&&r.bStatus==="合格"&&r.linkDecision==="関係上対象","shared relation version/scope mismatch");
 need(sameSet(site.municipalityCodes,[r.municipalityCode])&&site.municipalityCode===r.municipalityCode&&sameSet(relation.codes,[r.municipalityCode]),"shared acquisition code mismatch");
 need(plan.N===plan.sources.join("\n"),"history source set mismatch");
 const E=["【隔離模擬E｜共有既承認参照・経歴専用】","人物ID="+plan.person,"経歴ID="+plan.id+"｜版="+plan.version,"関係="+r.relationVersionKey,"史跡参照="+r.siteKey+"｜旧⑥="+r.approvalRow,"自治体OR="+r.municipalityCode,"通常経歴獲得=対象｜個別位置なし｜史跡再出力禁止"].join("\n");
 need(plan.E===E,"shared history E mismatch");
 return{siteId:site.siteId,approvalRow:a.sheetRow,approvalVersion:a.version,approvalSHA256:a.sha256,municipalityCode:r.municipalityCode,precision:"none",relationVersionKey:r.relationVersionKey,classification:r.classification,bStatus:r.bStatus,linkDecision:r.linkDecision,siteOutput:false,personScopeChanged:false};
}

function projectRecord(base,plan,receipt){
 checkBase(base);checkMock(plan,receipt);need(plan.rights===true&&plan.fixed===true,"A/B fixation or rights absent");const k=plan.key.split("|");need(k.length===3&&k[1]===plan.id&&k[2]===plan.version,"record identity");ver(plan.version);need(unique(plan.sources)&&plan.sources.length>0,"source scope");
 const p=parsePacket(plan.AN,plan.key);
 if(plan.type==="site"){
  need(k[0]==="史跡"&&p.body.length===8&&!p.related,"site packet");
  const [name,description,representative,codeString,lat,lon,decision,color]=p.body,codes=codeString.split(",");need(name&&description&&codes.every(c=>/^\d{5}$/.test(c))&&unique(codes)&&codes.includes(representative),"site municipality/description");need(unique(plan.owners)&&plan.owners.length>0&&plan.owners.every(id=>base.people.some(x=>x.personId===id)),"approved owner missing");
  const prev=base.sites.find(x=>x.siteId===plan.id);need(prev?ver(plan.version)>ver(prev.approval.version):plan.version==="v1","stale or missing new version");
  const prevOwners=prev?(prev.approvedPersonIds||String(prev.approval.personId??"").split("\n").filter(Boolean)):[];
  if(prev){need(sameSet(prevOwners,plan.owners)&&sameSet(prev.municipalityCodes||[prev.municipalityCode],codes),"existing approval owners/codes changed");need(prev.approval.sheetRow===plan.baseRow&&prev.approval.version===plan.baseVersion,"wrong baseline approval");}
  else need(plan.baseRow===0&&plan.baseVersion===""&&plan.firstRelated===true,"first site must be independently approved as related");
  const oldLinks=base.relations.filter(r=>r.siteId===plan.id).map(relationKey).sort();need(sameSet(oldLinks,plan.oldLinks),"old links changed or new owner injected");
  let position;
  if(plan.position==="red-preserve"){
   need(prev?.publicPin===true&&prev.pinReview?.accessStatus==="red"&&prev.approval.sheetRow===plan.baseRow&&decision==="公開ピン可"&&color==="赤","red baseline not fixed");
   const m=/位置WGS84=([+-]?\d+(?:\.\d+)?),([+-]?\d+(?:\.\d+)?)、見学信号色=赤/.exec(plan.E);need(m&&prev.point[0]===Number(m[2])&&prev.point[1]===Number(m[1])&&prev.point[0]===Number(lon)&&prev.point[1]===Number(lat),"red position changed");
   position={precision:"preserve",shape:"preserve",positionType:prev.pinReview.locationKind,point:[...prev.point],color:"red",sourceId:null};
  }else{
   position=geoBlock(plan.E,{id:plan.id,owners:plan.owners,engineer:plan.engineer||"",version:plan.version,sources:plan.sources});
   need(position.precision===plan.position,"precision differs");
   if(position.precision==="none")need(decision==="ピンなし獲得可"&&!lat&&!lon&&!color,"none packet leak");
   else need(decision==="公開ピン可"&&position.point[0]===Number(lon)&&position.point[1]===Number(lat)&&position.color==={赤:"red",黄:"yellow",緑:"green"}[color],"GEO packet mismatch");
  }
  const record={siteId:plan.id,name,description,personIds:prev?[...prev.personIds]:[...plan.owners],approvedPersonIds:[...plan.owners],municipalityCode:representative,municipalityCodes:codes,sourceIds:[...plan.sources],publicPin:position.point!==null,point:position.point,locationReviewed:true,rightsReviewed:true,bStatus:"合格",approval:null};
  if(prev?.relatedOnly===true||plan.firstRelated===true){record.relatedOnly=true;record.relatedPersonIds=prev?.relatedPersonIds?[...prev.relatedPersonIds]:[...plan.owners];}
  if(position.point){record.pinReview={decision:"可",accessStatus:position.color,locationKind:position.positionType,approvedE:plan.E,positionSourceIds:position.sourceId?[position.sourceId]:[]};record.pinPrecision=position.precision;}
  // No old coordinate metadata, no old pin approval, no old URLs are copied.
  return{key:plan.key,kind:"史跡",id:plan.id,version:plan.version,record,geometry:position,previous:prev?{row:prev.approval.sheetRow,version:prev.approval.version}:null,oldLinks,publicationAuthorized:false};
 }
 if(plan.type==="history"){
  need(k[0]==="経歴"&&p.body.length===2&&!p.related,"history packet");const f=unpack(p.body[0]);need(f.length===8&&f[6]===plan.person&&f[2]&&f[3],"history body or person mismatch");
  const rels=list(p.body[1]).map(x=>{const a=x.split(">");need(a.length===4&&a[0]===plan.person&&a[1]===plan.id&&a[3].split(",").every(c=>/^\d{5}$/.test(c)),"relation packet");return{personId:a[0],historyId:a[1],siteId:a[2],codes:a[3].split(",")}});
  need(unique(rels.map(relationKey))&&sameSet(rels.map(relationKey),plan.relations),"versioned relation scope mismatch");need(plan.relationVersions.length===rels.length&&unique(plan.relationVersions)&&plan.relationVersions.every(x=>/^関係\|[^|]+\|v[1-9]\d*$/.test(x)&&plan.relations.includes(x.split("|")[1])),"versioned relation dependency missing");
  need(!base.histories.some(x=>x.historyId===plan.id),"history already exists");
  const needsShared=rels.some(r=>base.sites.some(s=>s.siteId===r.siteId&&s.noneApproval?.precision==="none"));
  const shared=needsShared?sharedNoneHistory(base,plan,p,rels):null;
  need(needsShared||!plan.sharedNoneReference,"unexpected shared reference");
  return{key:plan.key,kind:"経歴",id:plan.id,version:plan.version,record:{historyId:plan.id,personId:plan.person,title:f[2],yearText:f[1],text:f[3],kind:rels.length?"place":"nonplace",eventYear:f[4]?Number(f[4]):null,eventYearEnd:f[5]?Number(f[5]):null,displayOrder:f[7]?Number(f[7]):null,sourceIds:[...plan.sources],approval:null},relations:shared?rels.map(r=>({...r,classification:shared.classification,bStatus:shared.bStatus,linkDecision:shared.linkDecision,sourceIds:[...plan.sources],dependencyVersion:shared.relationVersionKey.split("|")[2]})):rels,...(shared?{sharedReference:shared}:{}),requiresUnpublishedPerson:!base.people.some(x=>x.personId===plan.person),publicationAuthorized:false};
 }
 if(plan.type==="related"){
  need(k[0]==="経歴"&&p.body.length===2&&p.related&&p.body[1]==="","related-only direct acquisition must be empty");
  const h=findOne(base.histories,x=>x.historyId===plan.id,"history not found"),site=findOne(base.sites,x=>x.siteId===plan.siteId,"related site not found");
  need(h.kind==="nonplace"&&h.personId===plan.person&&h.approval.sheetRow===plan.baseRow&&h.approval.version===plan.baseVersion&&ver(plan.version)>ver(plan.baseVersion)&&!base.relations.some(r=>r.historyId===plan.id),"related old history/scope mismatch");
  const f=unpack(p.body[0]);need(f.length===8&&f[3]===h.text&&f[6]===h.personId,"related history body changed");
  const block=["【人物別関連史跡・承認対象｜RELATED-20261206-v1】",`人物ID=${plan.person}`,`経歴ID=${plan.id}`,`史跡ID=${plan.siteId}`,`自治体=${plan.code}`,"通常経歴獲得=対象外",`表示文=${plan.displayText}`].join("\n");
  need(block===p.related&&plan.E===plan.oldE+"\n"+block&&(site.municipalityCodes||[site.municipalityCode]).includes(plan.code)&&plan.indirect===true,"related block mismatch");
  return{key:plan.key,kind:"経歴",id:plan.id,version:plan.version,record:{historyId:plan.id,personId:plan.person,siteId:plan.siteId,municipalityCode:plan.code,displayText:plan.displayText,relatedOnly:true,historyAcquisition:false,approval:null},previous:{row:h.approval.sheetRow,version:h.approval.version},publicationAuthorized:false};
 }
 throw Error("unknown projection type")
}

function csvCell(x){let s=String(x??"");if(/^[=+\-@]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}

function serializePreview(base,projections){
 checkBase(base);need(unique(projections.map(x=>x.kind+"|"+x.id))&&projections.every(x=>x.publicationAuthorized===false&&x.record.approval===null),"preview contamination");
 const doc={schema:"walked.sengoku.versioned-preview.qa.v1",publicationAuthorized:false,baseVersion:base.version,records:projections};
 const rows=[["kind","content_id","name","approval_row","approval_version","approval_sha256","person_ids","public_pin","release_version"]];
 for(const x of projections){const r=x.record;rows.push([x.kind,x.id,r.name||r.title||"関連表示のみ","",x.version,"",(r.personIds||[r.personId]).join(";"),r.publicPin?1:0,"QA-ONLY-NOT-A-RELEASE"]);}
 const json=JSON.stringify(doc,null,2)+"\n",csv=rows.map(r=>r.map(csvCell).join(",")).join("\n")+"\n";
 need(JSON.parse(json).records.length===projections.length&&rows.length===projections.length+1,"output count");
 return{json,csv,rows:rows.length-1,publicationAuthorized:false};
}
module.exports={pack,unpack,parsePacket,geoBlock,mockReceipt,rejectFormal,projectRecord,serializePreview,relationKey};
