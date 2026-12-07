'use strict';
// Isolated candidate only. No deployment or approval operation.
const fs=require('node:fs'),a=require('node:assert/strict'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const write=(p,s)=>fs.writeFileSync(p,s),jwrite=(p,x)=>write(p,JSON.stringify(x,null,2)+'\n');
const oldPath='sengoku/v2/approved-c-20261206-normal-soma-95.json',newPath='sengoku/v2/approved-c-20261207-rights-recovery-95.json';
const oldVersion='v2-approved-c-20261206-normal-soma-95',version='v2-approved-c-20261207-rights-recovery-95';
const oldCore=require('../sengoku-v2-core.js'),M=require('../municipal-representative-pins.js');
const inputPath='docs/rights-recovery/20261207-approved-position-scope.json',q=json(inputPath),R=json('geo-municipal-review/site-approval-review.json');
const pointPath='geo-municipal-review/municipal-display-points.json',points=read(pointPath),reg=json('data/title-registry.json'),codes=new Set(reg.areas.map(a=>a.code));
const base=json(oldPath),before=oldCore.validate(base,codes,sha),out=structuredClone(base),ids=new Map(q.targets.map(x=>[x.siteId,x]));
const strip=['pinApproval','pinReview','pinApprovalText','pinPersonIds','pinOwnerEvidence','pinPrecision','locationAccuracy'];
const setEqual=(x,y)=>a.deepEqual([...x].sort(),[...y].sort());
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
a.equal(process.env.GITHUB_REF,'refs/heads/common/rights-recovery-20261207-v1');
a.equal(q.baseline,'16846973d8c40b4ac219fec1837a2c68472c967d');a.equal(q.permissionToPublish,false);a.equal(q.contentApprovalOnly,true);
a.equal(sha(read(oldPath)),'bb2dcd87b0788ee46fac88ef2ed7659d083f53064655d88f53e05c4f092fe0f0');a.equal(sha(points),q.fixedPointSHA256);a.equal(ids.size,11);
a.deepEqual(q.targets.map(t=>t.approval.sheetRow),Array.from({length:11},(_,i)=>4894+i));
a.equal(ids.get('sg2site-masamune-kurokawa').approval.version,'v5');
a.equal(q.targets.reduce((n,t)=>n+t.relationRows.length,0),16);
out.version=version;
for(const s of out.sites){
 const t=ids.get(s.siteId);if(!t)continue;
 a.equal(s.name,t.name);a.equal(s.publicPin,true);a.equal(s.approval.sheetRow,t.oldApprovalRow);a.equal(s.approval.version,t.oldVersion);a.equal(s.approval.personId,t.approval.personId);
 a.equal(sha(s.description),t.approval.sha256);setEqual(s.personIds,t.personIds);setEqual(before.sites.get(s.siteId).codes,[t.code]);
 a.equal(base.relations.filter(r=>r.siteId===s.siteId).length,t.relationRows.length);
 a.equal(t.precision,'none');a.equal(t.approval.user,'公開OK');a.equal(t.approval.handoff,'C候補（別途公開承認）');a.equal(t.approval.quality,'品質合格');a.equal(t.approval.sourceMatch,'一致');a.equal(t.approval.rights,'自治体確認済・権利OK');a.ok([t.approvalESHA256,t.approvalNSHA256,t.reviewEvidenceSHA256].every(hex));
 a.ok(t.sources.every(s=>s.verified==='本文確認済'&&s.rights==='条件付き'&&/^https:\/\//.test(s.url)&&!/mapfan/i.test(s.url)));
 a.equal(sha(t.sources.map(x=>x.id).join('\n')),t.approvalNSHA256);
 s.publicPin=false;s.point=null;for(const k of strip)delete s[k];
 s.sourceIds=t.sources.map(x=>x.id);s.sourceUrls=t.sources.map(x=>x.url);
 s.approval=structuredClone(t.approval);
 s.noneApproval={precision:'none',approvalRow:t.approval.sheetRow,version:t.approval.version,approvalESHA256:t.approvalESHA256,approvalNSHA256:t.approvalNSHA256,reviewEvidenceSHA256:t.reviewEvidenceSHA256};
 a.doesNotMatch(JSON.stringify(s),/mapfan/i);
}
a.deepEqual([out.people.length,out.histories.length,out.sites.length,out.relations.length,out.sites.filter(s=>s.publicPin).length],[95,1699,606,931,554]);
for(const k of Object.keys(base).filter(k=>!['version','sites'].includes(k)))a.deepEqual(out[k],base[k]);
for(let i=0;i<out.sites.length;i++){const x=base.sites[i],y=out.sites[i];if(!ids.has(x.siteId)){a.deepEqual(y,x);continue;}for(const k of ['siteId','name','description','personIds','approvedPersonIds','municipalityCodes','municipalityCode','locationReviewed','rightsReviewed','bStatus'])a.deepEqual(y[k],x[k]);}
jwrite(newPath,out);
const catalogSHA=sha(JSON.stringify(out));
let core=read('sengoku-v2-core.js');
// Remove obsolete pin metadata by ID, not by reading/comparing old coordinates.
for(const t of q.targets){
 const pattern=new RegExp('^[ \\t]*"'+t.siteId+'":[ \\t]*\\[[^\\]]*\\],[ \\t]*\\r?\\n','gm');
 a.equal([...core.matchAll(pattern)].length,1,'exact old metadata entry '+t.siteId);
 core=core.replace(pattern,'');
}
const versionLine='  const NORMAL_SOMA_VERSION="'+oldVersion+'";';
a.ok(core.includes(versionLine));
const expected=Object.fromEntries(q.targets.map(t=>[t.siteId,{approval:t.approval,code:t.code,personIds:t.personIds,sourceIds:t.sources.map(x=>x.id),sourceUrls:t.sources.map(x=>x.url),noneApproval:{precision:'none',approvalRow:t.approval.sheetRow,version:t.approval.version,approvalESHA256:t.approvalESHA256,approvalNSHA256:t.approvalNSHA256,reviewEvidenceSHA256:t.reviewEvidenceSHA256}}]));
core=core.replace(versionLine,versionLine+'\n  const RIGHTS_VERSION='+JSON.stringify(version)+';\n  const RIGHTS_NONE=Object.freeze('+JSON.stringify(expected)+');\n  const isSomaVersion=v=>v===NORMAL_SOMA_VERSION||v===RIGHTS_VERSION;');
core=core.replace('const is94Version=v=>v===C20261128_VERSION||v===RECOVERY_VERSION||v===NORMAL_SOMA_VERSION;','const is94Version=v=>v===C20261128_VERSION||v===RECOVERY_VERSION||isSomaVersion(v);');
core=core.replaceAll('doc.version===NORMAL_SOMA_VERSION','isSomaVersion(doc.version)').replaceAll('doc.version!==NORMAL_SOMA_VERSION','!isSomaVersion(doc.version)');
const marker='      siteMap.set(s.siteId,{...s,codes});';
a.equal(core.split(marker).length,2);
const gate=[
'      if(doc.version===RIGHTS_VERSION){',
'        const e=RIGHTS_NONE[s.siteId];',
'        if(e){',
'          check(s.publicPin===false&&s.point===null&&'+JSON.stringify(strip)+'.every(k=>!(k in s))&&JSON.stringify(s.approval)===JSON.stringify(e.approval)&&JSON.stringify(s.noneApproval)===JSON.stringify(e.noneApproval)&&JSON.stringify(s.sourceIds)===JSON.stringify(e.sourceIds)&&JSON.stringify(s.sourceUrls)===JSON.stringify(e.sourceUrls)&&JSON.stringify(s.personIds)===JSON.stringify(e.personIds)&&codes.length===1&&codes[0]===e.code,"限定是正11件の版・位置非表示・帰属・出典不一致");',
'        }else check(!s.noneApproval,"対象外の限定位置改訂を混入");',
'      }',''].join('\n');
core=core.replace(marker,gate+marker);
const end='    for(const h of doc.histories){';a.equal(core.split(end).length,2);
core=core.replace(end,"    if(doc.version===RIGHTS_VERSION)check(Object.keys(RIGHTS_NONE).every(id=>siteMap.has(id))&&siteMap.size===606&&doc.sites.filter(s=>s.publicPin).length===554,'限定是正対象集合不一致');\n"+end);
write('sengoku-v2-core.js',core);delete require.cache[require.resolve('../sengoku-v2-core.js')];const S=require('../sengoku-v2-core.js'),after=S.validate(out,codes,sha);
for(const [id,v] of before.codes)setEqual(v,after.codes.get(id));
for(const t of q.targets)setEqual(M.relatedPeople(before,before.sites.get(t.siteId)),M.relatedPeople(after,after.sites.get(t.siteId)));
const visited=Object.fromEntries(q.targets.map(t=>[t.code,{first:'2020-01-01',last:'2020-01-01',source:'QA-only'}]));
setEqual(oldCore.acquiredSiteIds(before,visited,{}),S.acquiredSiteIds(after,visited,{}));
const relatedPath='sengoku/v2/related-site-presentation-cv3.js',relText=read(relatedPath),rel=require('../'+relatedPath),oldRel=structuredClone(rel),changedRel=[];
for(const e of rel.entries){const t=ids.get(e.siteId);if(!t)continue;a.equal(e.approvalRow,t.oldApprovalRow);a.equal(e.approvalVersion,t.oldVersion);a.equal(e.approvalSHA256,t.approval.sha256);e.approvalRow=t.approval.sheetRow;e.approvalVersion=t.approval.version;changedRel.push(e.siteId);}
a.equal(changedRel.length,2);
const bodyStart=relText.indexOf('function(){return {')+'function(){return '.length;a.ok(bodyStart>20);
write(relatedPath,relText.slice(0,bodyStart)+JSON.stringify(rel,null,2)+';});\n');
const reviewed=S.withRelatedSitePresentation(after,{...rel,catalogVersion:version});
const oldRelated=oldCore.withRelatedSitePresentation(before,{...oldRel,catalogVersion:oldVersion});
for(const [id,s] of oldRelated.sites)a.deepEqual([reviewed.sites.get(id).relatedOnly,reviewed.sites.get(id).relatedPersonIds],[s.relatedOnly,s.relatedPersonIds]);
const fixedOld=new Map(q.existingGrey.map(x=>[x.siteId,x])),manifestEntries=[];
a.equal(fixedOld.size,36);
for(const e of R.entries.filter(x=>x.disposition==='candidate')){
 const ev=fixedOld.get(e.siteId),s=reviewed.sites.get(e.siteId);
 a.ok(ev&&s);a.equal(ev.approvalRow,s.approval.sheetRow);a.equal(ev.version,s.approval.version);a.equal(sha(JSON.stringify(e)),ev.reviewEvidenceSHA256);
 manifestEntries.push({siteId:s.siteId,name:s.name,codes:s.codes.slice(),version:s.approval.version,approvalRow:s.approval.sheetRow,approvalSHA256:s.approval.sha256,reviewEvidenceSHA256:ev.reviewEvidenceSHA256,bDecision:'B合格',userDecision:'公開OK',approvalMatch:'一致',rights:'自治体確認済・権利OK',precision:'none'});
}
for(const t of q.targets){const s=reviewed.sites.get(t.siteId);manifestEntries.push({siteId:s.siteId,name:s.name,codes:s.codes.slice(),version:s.approval.version,approvalRow:s.approval.sheetRow,approvalSHA256:s.approval.sha256,reviewEvidenceSHA256:t.reviewEvidenceSHA256,approvalESHA256:t.approvalESHA256,approvalNSHA256:t.approvalNSHA256,bDecision:'B合格',userDecision:'公開OK',approvalMatch:'一致',rights:'自治体確認済・権利OK',precision:'none'});}
const manifest={schema:'GEO-MUNICIPAL-RELEASE-v1',prototypeOnly:false,catalogVersion:version,catalogSHA256:catalogSHA,pointsSHA256:sha(points),entries:manifestEntries};
const mp='data/municipal-representative-release.json';jwrite(mp,manifest);
const cfg={catalogSHA256:catalogSHA,manifestSHA256:sha(read(mp)),pointsSHA256:sha(points)};
const data=M.prepareRelease(reviewed,read(mp),points,cfg,catalogSHA,sha),groups=M.build(reviewed,data.review,data.points);
a.equal(groups.size,46);a.equal(new Set([...groups.values()].flatMap(g=>g.sites.map(s=>s.id))).size,47);
for(const c of q.excludedGrey)a.ok(!manifestEntries.some(e=>e.siteId===c));
let html=read('index.html');
function replaceOnce(old,next){a.equal(html.split(old).length,2,'index anchor '+old.slice(0,70));html=html.replace(old,next);}
replaceOnce("'./"+oldPath+"'","'./"+newPath+"'");
replaceOnce('if(doc.version!=="'+oldVersion+'"||PublicationRuntime.sha256(JSON.stringify(doc))!=="fef164ac35d4ba1e3b420ad6506ef9c3428d1ef2057d6c106193f0fabdaabb76")','if(doc.version!=="'+version+'"||PublicationRuntime.sha256(JSON.stringify(doc))!=="'+catalogSHA+'")');
replaceOnce('const municipalRepRelease=null;','const municipalRepRelease='+JSON.stringify(cfg)+';');
const gm=html.match(/const geoPrecisionManifest=(\{[^\n]+\});/);a.ok(gm);const g=JSON.parse(gm[1]);g.catalogVersion=version;g.catalogSHA256=catalogSHA;
replaceOnce(gm[0],'const geoPrecisionManifest='+JSON.stringify(g)+';');
replaceOnce('const geoPrecisionManifestSHA="38951e27a4d347e4b1b11e66077973e39519670de4457a59e02063f4174d8222";','const geoPrecisionManifestSHA="'+sha(JSON.stringify(g))+'";');
replaceOnce('sengoku-v2-core.js?v=c20261206-normal-soma','sengoku-v2-core.js?v=rights20261207-1');
replaceOnce('related-site-presentation-cv3.js?v=20261128-2','related-site-presentation-cv3.js?v=rights20261207-1');
write('index.html',html);
require('node:child_process').execFileSync(process.execPath,['scripts/export-c-release-ledger.cjs'],{stdio:'inherit'});
const csv=read('data/c-release/records.csv'),oldcsv=require('node:child_process').execFileSync('git',['show',q.baseline+':data/c-release/records.csv'],{encoding:'utf8',maxBuffer:8*1024*1024});
const normalize=l=>l.replace(/,v2-approved-c-2026120[67]-[^\r\n]+$/,'');
const oldLines=oldcsv.trimEnd().split('\n'),newLines=csv.trimEnd().split('\n');
a.equal(oldLines.length,2496);a.equal(newLines.length,2496);const changed=[];
for(let i=1;i<oldLines.length;i++){if(normalize(oldLines[i])!==normalize(newLines[i])){const t=q.targets.find(t=>newLines[i].startsWith('史跡,'+t.siteId+','));a.ok(t);changed.push(t.siteId);a.ok(newLines[i].includes(','+t.approval.sheetRow+','+t.approval.version+','+t.approval.sha256+','));}}
setEqual(changed,[...ids.keys()]);
const summary={schema:'RIGHTS-RECOVERY-G3-CANDIDATE-v1',baseline:q.baseline,releaseVersion:version,approvalInputSHA256:sha(read(inputPath)),catalogPath:newPath,catalogSHA256:sha(read(newPath)),runtimeCatalogSHA256:catalogSHA,manifestSHA256:cfg.manifestSHA256,pointsSHA256:cfg.pointsSHA256,recordsSHA256:sha(csv),statusSHA256:sha(read('data/c-release/status.csv')),coreSHA256:sha(read('sengoku-v2-core.js')),indexSHA256:sha(html),relatedSHA256:sha(read(relatedPath)),targetIds:[...ids.keys()],changedLedger:changed,greySites:47,greyMunicipalities:46,ordinaryPins:554,sites:606,histories:1699,people:95,relations:931,ledgerRows:2495,otherHistoryMapFanLinks:out.histories.filter(h=>/mapfan/i.test(JSON.stringify(h.sourceUrls))).map(h=>h.historyId),permissionToPublish:false,scope:'G3 candidate only; G4 asset disposition and actual deployment authorization remain separate. No old coordinates copied or compared.'};
jwrite('docs/rights-recovery/20261207-g3-candidate-manifest.json',summary);
fs.mkdirSync('.qa-artifacts',{recursive:true});jwrite('.qa-artifacts/g3-candidate-summary.json',summary);
console.log('RIGHTS_G3_CANDIDATE',JSON.stringify(summary));
