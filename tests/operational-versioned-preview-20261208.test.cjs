'use strict';
// This file contains only public-baseline inputs and synthetic TEST-ONLY approvals.
// No private candidate data, live approval mutation, or production export.
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const q=require('../scripts/operational-versioned-preview-20261208.cjs'),core=require('../sengoku-v2-core.js');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),root=path.resolve(__dirname,'..');
const raw=fs.readFileSync(path.join(root,'sengoku/v2/approved-c-20261207-rights-recovery-95.json'));
const base=JSON.parse(raw),blob=crypto.createHash('sha1').update(Buffer.from('blob '+raw.length+'\0')).update(raw).digest('hex');
const codes=new Set(require('../data/title-registry.json').areas.map(x=>x.code));
a.equal(blob,'d57b7573771b4692abfc0f60bb13c5bb8e8c5110');
const index=core.validate(base,codes,sha),baseline=JSON.stringify(base);
const V='v9001',siteId='sg2site-takakage-yuzuki',hid='sg2hist-a-kono-succession-20261126',person='sg-added-kono-michinobu-20261126';
const pub=(key,body)=>['PUBLIC-v1',key,body].join('␝');
function sitePlan(s,mode,positionType='歴史地名参照点',id=s.siteId){
 const owners=s.approvedPersonIds||s.approval.personId.split('\n').filter(Boolean),key='史跡|'+id+'|'+V,src=['TEST-ONLY-SOURCE'];
 const p=mode==='none'?null:mode==='red-preserve'?s.point:[135.125,35.125],color=mode==='none'?'':mode==='red-preserve'?'赤':'黄';
 const block=['【GEO-20261203-v1｜位置精度】','元史跡ID='+id+'｜人物ID='+owners.join(';')+'｜版='+V];
 const E=mode==='red-preserve'?'TEST-ONLY 位置WGS84='+p[1]+','+p[0]+'、見学信号色=赤':block.concat(mode==='none'?['精度区分=none｜位置種別=なし｜形状=なし','位置公開なし']:['精度区分=approximate｜位置種別='+positionType+'｜形状=おにぎり三角','緯度='+p[1]+'｜経度='+p[0]+'｜見学色='+color,'座標出典=TEST-ONLY-SOURCE','出典表示=TEST-ONLY']).join('\n');
 return {type:'site',key,id,version:V,E,N:src.join('\n'),AN:pub(key,q.pack([s.name,s.description,s.municipalityCode,s.municipalityCodes.join(','),p?p[1]:'',p?p[0]:'',p?'公開ピン可':'ピンなし獲得可',color])),sources:src,owners,position:mode,baseRow:s.approval.sheetRow,baseVersion:s.approval.version,oldLinks:base.relations.filter(r=>r.siteId===id).map(q.relationKey).sort(),fixed:true,rights:true,formal:{actualRow:0,J:'停止',publicationAuthorized:false}};
}
const red=base.sites.find(s=>s.siteId==='sg2site-a-junkei-shigisan-20261112');
a.equal(red.approval.sheetRow,3575);a.equal(red.pinReview.accessStatus,'red');
const s1=base.sites.find(s=>s.siteId==='sg2site-kenshin-kasugayama'),s2=base.sites.find(s=>s.siteId==='sg2site-kanetsugu-untouan'),s3=base.sites.find(s=>s.siteId==='sg2site-masamune-yonezawa');
const plans=[sitePlan(red,'red-preserve'),sitePlan(s1,'approximate','城域参照点'),sitePlan(s2,'approximate','公表撮影参照点（P1259）'),sitePlan(s3,'approximate','地番参照点'),sitePlan(base.sites.find(s=>s.siteId==='sg2site-a-kiyomasa-honmyoji-20261115'),'none')];
const first=sitePlan(s1,'approximate','城域参照点','TEST-ONLY-FIRST-SITE');first.version='v1';first.key='史跡|'+first.id+'|v1';first.E=first.E.replace('版='+V,'版=v1');first.AN=first.AN.replace('|'+V+'␝','|v1␝');first.baseRow=0;first.baseVersion='';first.oldLinks=[];first.firstRelated=true;plans.push(first);
const hp='TEST-ONLY-PERSON',hh='TEST-ONLY-HISTORY',rk=hp+'>'+hh+'>'+s1.siteId,hkey='経歴|'+hh+'|v1';
plans.push({type:'history',key:hkey,id:hh,version:'v1',person:hp,relations:[rk],relationVersions:['関係|'+rk+'|v1'],E:'TEST-ONLY',N:'TEST-ONLY-SOURCE',sources:['TEST-ONLY-SOURCE'],AN:pub(hkey,q.pack([q.pack(['TEST-ONLY','year','title','body','','',hp,'']),rk+'>'+s1.municipalityCode])),fixed:true,rights:true,formal:{actualRow:0,J:'停止'}});
const h=base.histories.find(x=>x.historyId===hid),site=base.sites.find(x=>x.siteId===siteId),text='TEST-ONLY 表示文',oldE='TEST-ONLY 直接取得なし';
const block=['【人物別関連史跡・承認対象｜RELATED-20261206-v1】','人物ID='+person,'経歴ID='+hid,'史跡ID='+siteId,'自治体=38201','通常経歴獲得=対象外','表示文='+text].join('\n');
const key='経歴|'+hid+'|'+V,body=q.pack([q.pack(['河野通宣',h.yearText,h.title,h.text,h.eventYear,h.eventYearEnd,person,h.displayOrder]),'']);
const related={type:'related',key,id:hid,version:V,person,siteId,code:'38201',displayText:text,oldE,baseRow:h.approval.sheetRow,baseVersion:h.approval.version,E:oldE+'\n'+block,N:'TEST-ONLY-SOURCE',sources:['TEST-ONLY-SOURCE'],AN:pub(key,body)+'␝RELATED-v1␝'+q.pack([block]),indirect:true,fixed:true,rights:true,formal:{actualRow:0,J:'停止'}};
plans.push(related);
const out=plans.map(p=>q.projectRecord(base,p,q.mockReceipt(p)));
a.equal(out.length,8);a.deepEqual(out.slice(0,5).map(x=>x.geometry.precision),['preserve','approximate','approximate','approximate','none']);
a.equal(out[0].record.personIds.length,red.personIds.length);a.equal(out[0].oldLinks.length,4);a.equal(out[1].record.approvedPersonIds.length,s1.approvedPersonIds.length);
a.equal(out[4].record.publicPin,false);a.equal(out[4].record.point,null);a.ok(!('pinReview'in out[4].record)&&!('pinPrecision'in out[4].record));
a.equal(out[5].record.relatedOnly,true);a.equal(out[6].requiresUnpublishedPerson,true);a.equal(out[7].record.historyAcquisition,false);
for(const p of plans){a.throws(()=>q.rejectFormal(p));for(const field of ['E','N','AN','AO','J','F']){const r=q.mockReceipt(p);r[field]+='X';a.throws(()=>q.projectRecord(base,p,r));}}
a.throws(()=>q.projectRecord(base,{...plans[1],rights:false},q.mockReceipt(plans[1])));
a.throws(()=>q.projectRecord(base,{...plans[1],owners:[person]},q.mockReceipt(plans[1])));
a.throws(()=>q.projectRecord(base,{...plans[0],baseRow:4810},q.mockReceipt(plans[0])));
a.throws(()=>q.serializePreview(base,[out[0],out[0]]));
const preview=q.serializePreview(base,out);a.equal(preview.rows,8);a.ok(!preview.csv.includes('公開OK'));
const wrong=JSON.parse(JSON.stringify(base));wrong.sites[wrong.sites.findIndex(s=>s.siteId===red.siteId)]=out[0].record;
a.throws(()=>core.validate(wrong,codes,sha),'unapproved preview must not validate as actual release');
a.equal(JSON.stringify(base),baseline);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'walked-versioned-qa-'));
try{
 const input=path.join(tmp,'synthetic-input.json'),dest=path.join(tmp,'output');
 fs.writeFileSync(input,JSON.stringify({schema:'walked.sengoku.versioned-preview-input.qa.v1',publicationAuthorized:false,baseVersion:base.version,baseBlob:blob,entries:plans.map(plan=>({plan,receipt:q.mockReceipt(plan)}))}),{mode:0o600});
 const run=cp.execFileSync(process.execPath,['scripts/export-c-release-ledger.cjs','--isolated-versioned-preview',input,dest],{encoding:'utf8',cwd:root});
 a.match(run,/PRIVATE_VERSIONED_PREVIEW_PASS: 8 rows/);
 a.equal(fs.readFileSync(path.join(dest,'candidate.QA-ONLY.json'),'utf8'),preview.json);
 a.equal(fs.readFileSync(path.join(dest,'records.QA-ONLY.csv'),'utf8'),preview.csv);
 a.throws(()=>cp.execFileSync(process.execPath,['scripts/export-c-release-ledger.cjs','--isolated-versioned-preview',input,path.join(root,'should-not-exist-qa')],{cwd:root,stdio:'pipe'}));
 a.ok(!fs.existsSync(path.join(root,'should-not-exist-qa')));
 console.log('OPERATIONAL_EXPORT_PREVIEW_PASS: actual ledger entrypoint, private temp JSON/CSV, exact readback, unauthorized release rejected');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
const mockDoc=JSON.parse(baseline);
const mh=mockDoc.histories.find(x=>x.historyId===hid);
mh.approval={...mh.approval,sheetRow:900001,version:V,relatedPacketSHA256:sha(related.AN),relatedESHA256:sha(related.E)};
const mockIndex=core.validate(mockDoc,codes,sha);
const catalogSHA=sha(JSON.stringify(mockDoc));
const entry={historyId:hid,siteId,personId:person,municipalityCode:'38201',displayText:text,approvalRow:900001,approvalVersion:V,siteApprovalRow:site.approval.sheetRow,siteApprovalVersion:site.approval.version,siteApprovalSHA256:site.approval.sha256,bDecision:'間接関連・合格・関係上対象外',aAccepted:true,approvedE:related.E,packet:related.AN};
const manifest={schema:'walked.sengoku.history-related.v1',sourceSpreadsheetId:core.SOURCE,catalogVersion:mockIndex.version,catalogSHA256:catalogSHA,entries:[entry]};
const projected=core.withHistoryRelatedPresentation(mockIndex,manifest,catalogSHA,sha(JSON.stringify(manifest)),sha);
a.equal(projected.sites,mockIndex.sites);a.equal(projected.codes,mockIndex.codes);a.equal(projected.linkSites,mockIndex.linkSites);a.equal(projected.histories,mockIndex.histories);a.equal(projected.municipalityAwards,mockIndex.municipalityAwards);
const find=(idx,visited)=>core.relatedSites(idx,visited,person,{}).find(x=>x.siteId===siteId);
a.equal(find(index,{}),undefined);a.equal(find(projected,{}).acquired,false);a.equal(find(projected,{'38201':true}).acquired,true);a.equal(find(projected,{}).displayText,text);
const found={'sg2hist-katsuyori-1562-takato':{at:'2020-01-01',basis:'approved'}},visits={'38201':true},at='2026-12-08T00:00:00Z';
a.deepEqual(core.award(mockIndex,visits,found,[person],at),core.award(projected,visits,found,[person],at));
a.deepEqual(core.acquiredSiteIds(mockIndex,visits,found),core.acquiredSiteIds(projected,visits,found));
a.equal(core.acquired(mockIndex,found,person),core.acquired(projected,found,person));
a.equal(core.canUnlockStory(mockIndex,person,found,sha),core.canUnlockStory(projected,person,found,sha));
for(const mutation of [e=>({...e,displayText:'bad'}),e=>({...e,siteApprovalRow:1}),e=>({...e,municipalityCode:'00000'}),e=>({...e,approvalVersion:'v3'}),e=>({...e,aAccepted:false}),e=>({...e,packet:e.packet+'X'})]){
 const bad={...manifest,entries:[mutation(entry)]};a.throws(()=>core.withHistoryRelatedPresentation(mockIndex,bad,catalogSHA,sha(JSON.stringify(bad)),sha));
}
a.throws(()=>core.withHistoryRelatedPresentation(index,manifest,catalogSHA,sha(JSON.stringify(manifest)),sha));
const dup={...manifest,entries:[entry,entry]};a.throws(()=>core.withHistoryRelatedPresentation(mockIndex,dup,catalogSHA,sha(JSON.stringify(dup)),sha));
console.log('HISTORY_RELATED_RUNTIME_PASS: validated catalogue, independent history scope, locked/owned display, unchanged awards, site ownership and story conditions; invalid gates rejected');
cp.execFileSync(process.execPath,['scripts/export-c-release-ledger.cjs','--check'],{stdio:'inherit',cwd:root});
console.log('BASELINE_PRESERVED: 95 people, 1699 histories, 606 sites, 931 relations, exact current ledger; no publish');