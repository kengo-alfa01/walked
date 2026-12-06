'use strict';
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict'),cp=require('child_process');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'), read=p=>fs.readFileSync(p,'utf8'), write=(p,x)=>fs.writeFileSync(p,x), json=p=>JSON.parse(read(p));
const snapshotPath='docs/c-release/20261206-normal-soma-preflight.json',input=read(snapshotPath),s=JSON.parse(input),basePath='sengoku/v2/approved-c-20261206-recovery-v2-94.json',base=json(basePath),version='v2-approved-c-20261206-normal-soma-95',outPath='sengoku/v2/approved-c-20261206-normal-soma-95.json',pid=s.personId;
assert.equal(sha(input),'7013c544a750024fe8ba1a681edea02b43f48b27cfa0892386abc56c84a8e794');
assert.equal(sha(read(basePath)),'e09a0d63212f95c853c4fd89a4e239df6a9f87b739af18ac281ffac13ba5f5e3');
assert.equal(s.records.length,31);assert.equal(s.directRelations.length,9);
const doc=structuredClone(base);doc.version=version;
const sources=new Map(s.sources.map(r=>[r.id,r]));
const urls=ids=>ids.map(id=>{const v=sources.get(id);assert(v&&v.checked==='本文確認済'&&v.url,id);return v.url});
function approval(r){return {sheetRow:r.row,version:r.version,user:r.user,quality:r.quality,rights:r.rights,handoff:r.handoff,sourceMatch:r.sourceMatch,sha256:sha(r.body),kind:r.kind,personId:r.personId,sourceId:r.sourceId}}
function provenance(r){return {sourceIds:r.sourceIds,sourceUrls:urls(r.sourceIds)}}
function textObj(r){return {text:r.body,yearText:r.yearText,approval:approval(r),...provenance(r)}}
const num=x=>x===''||x===null||x===undefined?null:Number(x);
const newHist=s.records.filter(r=>r.kind==='経歴').map(r=>({historyId:r.id,personId:pid,kind:r.links.length?'place':'nonplace',title:r.title,yearText:r.yearText,eventYear:num(r.master.start),eventYearEnd:num(r.master.end),text:r.body,approval:approval(r),...provenance(r),sourceOrder:r.master.row,displayOrder:num(r.master.order)}));
const intro=s.records.find(r=>r.kind==='人物紹介'),story=s.records.find(r=>r.kind==='完成版ストーリー');
doc.people.push({personId:pid,name:s.personName,introduction:textObj(intro),story:{...textObj(story),unlock:{requiredHistoryCount:newHist.length,requiredPlaceHistoryCount:newHist.filter(h=>h.kind==='place').length,historyIdsSHA256:sha(newHist.map(h=>h.historyId).sort().join('\n'))}}});
doc.histories.push(...newHist);
const pinMeta={},colors={'緑':'green','黄':'yellow','赤':'red'},gsi=s.conditionalPin.siteId;
const newSites=s.records.filter(r=>r.kind==='史跡').map(r=>{
 const m=r.master,restriction=r.conditions.split('【見学・利用上の注意】')[1].split('\n')[0];
 const site={siteId:r.id,name:r.title,description:r.body,personIds:[pid],municipalityCodes:m.codes,municipalityCode:m.representative,locationReviewed:true,rightsReviewed:true,bStatus:'合格',publicPin:!!r.pin,point:r.pin?[r.pin.lon,r.pin.lat]:null,locationAccuracy:m.accuracy,approval:approval(r),...provenance(r),approvedPersonIds:[pid]};
 if(r.relatedOnly){site.relatedOnly=true;site.relatedPersonIds=[pid]}
 if(!r.pin){site.collectionReview={decision:'ピンなし獲得可',restriction,approvedE:r.conditions};return site}
 const p=r.pin,isGsi=r.id===gsi,sourceUrl=isGsi?s.conditionalPin.gsiURL:r.sourceIds.map(id=>sources.get(id)).find(x=>x.url.includes('geoshape.ex.nii.ac.jp/nrct-poi'))?.url||'https://geoshape.ex.nii.ac.jp/nrct-poi/';
 const checkedAt=isGsi?'2026-12-06':'2026-11-28';
 site.pinPersonIds=[pid];site.pinApproval=approval(r);site.pinReview={sourceSheetRow:m.row,decision:'可',municipality:m.municipality,locationKind:p.positionKind,accessStatus:colors[p.color],restriction:isGsi?restriction+' 指定緊急避難場所（津波）の公表駐車場参照点。国土地理院データを日本見風録が史跡情報点へ加工。避難案内・安全保証ではない。':restriction,checkedAt,officialInfoUrl:isGsi?s.conditionalPin.cityURL:null,positionEvidenceUrl:sourceUrl,positionSourceIds:r.sourceIds,attributions:isGsi?[{label:'国土地理院「指定緊急避難場所（津波）データ」（PDL1.0）を日本見風録が史跡情報点に加工・2026-12-06確認',url:sourceUrl}]:[{label:'「日本歴史地名大系」施設・地点項目データセット（CODH作成） doi:10.20676/00000456（CC BY 4.0）',url:sourceUrl},{label:'CC BY 4.0 利用条件',url:'https://creativecommons.org/licenses/by/4.0/deed.ja'}],approvedE:r.conditions};
 pinMeta[r.id]=[r.row,m.row,p.lon,p.lat,colors[p.color],checkedAt,r.version];return site;
});
doc.sites.push(...newSites);
doc.relations.push(...s.directRelations.map(r=>({personId:r.personId,historyId:r.historyId,siteId:r.siteId,classification:r.classification,bStatus:r.bStatus,linkDecision:r.linkDecision,...provenance(r)})));
const death=s.records.find(r=>r.id===s.grave.historyId),grave=s.records.find(r=>r.id===s.grave.siteId);
assert(s.grave.sameMunicipalityNoExtraAward&&death.links.length===1&&grave.master.codes.join(',')===s.grave.code);
doc.municipalityAwards.push({historyId:death.id,personId:pid,municipalityCode:s.grave.code,graveReviewSheetRow:s.grave.sheetRow,relatedSiteId:grave.id,classification:'墓所特例',bStatus:s.grave.review,linkDecision:'墓所OR承認済',approvalRow:death.row,approvalVersion:death.version,graveSiteApprovalRow:grave.row,graveSiteApprovalVersion:grave.version,historySheetRow:death.master.row,sourceIds:[...new Set([...death.sourceIds,...grave.sourceIds])],exceptionId:s.grave.id});
for(const key of ['people','histories','sites','relations','municipalityAwards'])assert.deepEqual(doc[key].slice(0,base[key].length),base[key],key+' changed');
assert.deepEqual([doc.people.length,doc.histories.length,doc.sites.length,doc.relations.length,doc.sites.filter(x=>x.publicPin).length],[95,1699,606,931,565]);
assert.equal(newSites.filter(x=>x.relatedOnly).length,5);
assert.equal(newHist.filter(x=>x.kind==='place').length,7);
let core=read('sengoku-v2-core.js');
function one(from,to){assert.equal(core.split(from).length,2,'core anchor '+from);core=core.replace(from,to)}
one('const is94Version=v=>v===C20261128_VERSION||v===RECOVERY_VERSION;', 'const NORMAL_SOMA_VERSION='+JSON.stringify(version)+';\n  const SOMA_PID='+JSON.stringify(pid)+';\n  const is94Version=v=>v===C20261128_VERSION||v===RECOVERY_VERSION||v===NORMAL_SOMA_VERSION;');
one('(is94Version(doc.version)&&C20261128_PEOPLE.has(p.personId)))','(is94Version(doc.version)&&C20261128_PEOPLE.has(p.personId))||(doc.version===NORMAL_SOMA_VERSION&&p.personId===SOMA_PID))');
one('(is94Version(doc.version)&&personMap.size===94))','(is94Version(doc.version)&&personMap.size===(doc.version===NORMAL_SOMA_VERSION?95:94)))');
one('if(is94Version(doc.version))check(personMap.size===94&&','if(is94Version(doc.version))check(personMap.size===(doc.version===NORMAL_SOMA_VERSION?95:94)&&(doc.version!==NORMAL_SOMA_VERSION||personMap.has(SOMA_PID))&&');
one('const recoveryPinMeta=doc.version===RECOVERY_VERSION?Object.freeze({"sg2site-a-ujiteru-hachioji-20261113":[4860,387,139.256515,35.652617,"red","2026-12-05","v4"]}):{};', 'const recoveryPinMeta=(doc.version===RECOVERY_VERSION||doc.version===NORMAL_SOMA_VERSION)?Object.freeze({"sg2site-a-ujiteru-hachioji-20261113":[4860,387,139.256515,35.652617,"red","2026-12-05","v4"],...(doc.version===NORMAL_SOMA_VERSION?'+JSON.stringify(pinMeta)+':{})}):{};');
one('if(doc.version===RECOVERY_VERSION&&s.siteId===','if((doc.version===RECOVERY_VERSION||doc.version===NORMAL_SOMA_VERSION)&&s.siteId===');
assert.equal(core.split('||personMap.size===94').length,3);
core=core.replaceAll('||personMap.size===94','||personMap.size===94||(doc.version===NORMAL_SOMA_VERSION&&personMap.size===95)');
one("if(a.historyId==='sg2hist-a-yoshihiro-death1578-20261125'){", "if(a.historyId==='sg2hist-a-soma-death-2026-11-28'){\n          check(doc.version===NORMAL_SOMA_VERSION&&a.personId===SOMA_PID&&a.relatedSiteId==='sg2site-a-soma-ennouji-2026-11-28'&&a.municipalityCode==='07209'&&a.graveReviewSheetRow===106&&a.exceptionId==='TOMB-SOMA-MORITANE-A-20261128'&&a.bStatus==='墓所として合格'&&a.linkDecision==='墓所OR承認済'&&a.approvalRow===4688&&a.approvalVersion==='v3'&&a.graveSiteApprovalRow===4678&&a.graveSiteApprovalVersion==='v2'&&h?.personId===SOMA_PID&&h.kind==='place'&&h.approval.sheetRow===4688&&h.approval.version==='v3'&&s?.approval.sheetRow===4678&&s.approval.version==='v2'&&s.personIds.includes(SOMA_PID)&&s.codes.includes('07209')&&!municipalityAwards.has(a.historyId)&&linkSites.get(a.historyId)?.has('sg2site-a-soma-nakamura-2026-11-28')&&regionMap.get(a.historyId)?.size===1&&regionMap.get(a.historyId).has('07209'),'相馬盛胤墓所特例の承認・同一自治体不一致');\n          municipalityAwards.set(a.historyId,a);continue;\n        }\n        if(a.historyId==='sg2hist-a-yoshihiro-death1578-20261125'){");
write('sengoku-v2-core.js',core);
const validator=require('../sengoku-v2-core.js'),registry=json('data/title-registry.json'),codes=new Set(registry.areas.map(a=>a.code)),old=validator.validate(base,codes,sha),candidate=validator.validate(doc,codes,sha);
assert.equal(candidate.people.size,95);assert.equal(candidate.histories.size,1699);assert.equal(candidate.sites.size,606);
assert.deepEqual([...candidate.codes.get(death.id)],['07209']);
assert.equal(candidate.linkSites.get(death.id).size,1);assert(candidate.municipalityAwards.has(death.id));
for(const [id,v] of old.codes)assert.deepEqual([...candidate.codes.get(id)],[...v]);
const raw=JSON.stringify(doc,null,2)+'\n',runtimeHash=sha(JSON.stringify(doc));
write(outPath,raw);
let html=read('index.html');
function replaceOne(from,to){assert.equal(html.split(from).length,2,'HTML anchor '+from);html=html.replace(from,to)}
replaceOne(basePath,outPath);
replaceOne('if(doc.version!=="'+base.version+'"||PublicationRuntime.sha256(JSON.stringify(doc))!=="2c3ade7ec62efe160c5cd08324d72fa1aecf272132298f0bc82fddd41b78ae92")','if(doc.version!=="'+version+'"||PublicationRuntime.sha256(JSON.stringify(doc))!=="'+runtimeHash+'")');
const g=html.match(/const geoPrecisionManifest=(\{[^\n]+\});/);assert(g);
const manifest=JSON.parse(g[1]);assert.equal(manifest.entries.length,1);manifest.catalogVersion=version;manifest.catalogSHA256=runtimeHash;
replaceOne(g[0],'const geoPrecisionManifest='+JSON.stringify(manifest)+';');
replaceOne('const geoPrecisionManifestSHA="887d83a22e18d0c88d9265195cfcda658ea228a145e8d58bef458b92a5db727b";','const geoPrecisionManifestSHA="'+sha(JSON.stringify(manifest))+'";');
html=html.replace(/(sengoku-v2-core\.js\?v=)[^"]+/, '$1c20261206-normal-soma');
write('index.html',html);
cp.execFileSync(process.execPath,['scripts/export-c-release-ledger.cjs'],{stdio:'inherit'});
cp.execFileSync(process.execPath,['scripts/export-c-release-ledger.cjs','--check'],{stdio:'inherit'});
const rows=read('data/c-release/records.csv').trimEnd().split('\n');assert.equal(rows.length,2496);
const releaseManifest={lotId:s.lotId,baseCommit:s.baseCommit,baseBlob:s.baseBlob,sourceSnapshotSHA256:sha(input),sourceProofRun:'47650460393',sourceGeoJSONSHA256:'5e46b7237a5763bb4989092558f20ef49365184b643d52a1461d1871e557ee2f',version,sourcePath:outPath,sourceSHA256:sha(raw),runtimeSHA256:runtimeHash,recordsSHA256:sha(read('data/c-release/records.csv')),statusSHA256:sha(read('data/c-release/status.csv')),counts:{people:95,histories:1699,sites:606,pins:565,ledger:2495,relations:931},approvedRows:s.records.map(r=>r.row),excludedHistoryIds:s.excludedHistories,graveException:s.grave,geoPrecisionEntries:manifest.entries.length,qa:'runtime validation and baseline preservation only; PC/iPhone and A/B verified readings outstanding',publicationAuthorized:false};
write('docs/c-release/20261206-normal-soma-candidate.json',JSON.stringify(releaseManifest,null,2)+'\n');
console.log('CANDIDATE_GENERATED',JSON.stringify(releaseManifest));
