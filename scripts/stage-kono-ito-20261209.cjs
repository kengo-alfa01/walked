'use strict';
// Staging only; all unpublished inputs and exact manifests must remain outside Git.
const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),cp=require('node:child_process'),a=require('node:assert/strict');
const {buildKono}=require('./materialize-kono-20261209.cjs'),{buildIto}=require('./materialize-ito-20261209.cjs');
const root=p.resolve(__dirname,'..'),read=f=>fs.readFileSync(p.join(root,f),'utf8'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const paths={catalog:'sengoku/v2/approved-c-20261207-rights-recovery-95.json',core:'sengoku-v2-core.js',index:'index.html',rep:'data/municipal-representative-release.json',records:'data/c-release/records.csv',status:'data/c-release/status.csv',lock:'docs/release-prep/20261208-ui-pin-priority-allowlist-lock.json'};
const f=Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,read(v)])),base=JSON.parse(f.catalog);
const outside=file=>{const real=fs.realpathSync(file),r=fs.realpathSync(root);a.ok(real!==r&&!real.startsWith(r+p.sep),'private input/output outside repo only');return real};
const pack=xs=>xs.map(v=>{v=String(v??'');return v.length+':'+v}).join('␞');
function konoFixture(){
 const historyId='sg2hist-a-kono-succession-20261126',personId='sg-added-kono-michinobu-20261126',siteId='sg2site-takakage-yuzuki',h=base.histories.find(x=>x.historyId===historyId),s=base.sites.find(x=>x.siteId===siteId),displayText='TEST-ONLY independent related display';
 const block=['【人物別関連史跡・承認対象｜RELATED-20261206-v1】','人物ID='+personId,'経歴ID='+historyId,'史跡ID='+siteId,'自治体=38201','通常経歴獲得=対象外','表示文='+displayText].join('\n'),E='TEST-ONLY\n'+block,AN=['PUBLIC-v1','経歴|'+historyId+'|v4',pack([pack(['TEST-ONLY',h.yearText,h.title,h.text,h.eventYear,h.eventYearEnd,personId,h.displayOrder]),'']),'RELATED-v1',pack([block])].join('␝');
 const relatedEntry={historyId,personId,siteId,municipalityCode:'38201',displayText,approvalRow:4939,approvalVersion:'v4',siteApprovalRow:s.approval.sheetRow,siteApprovalVersion:s.approval.version,siteApprovalSHA256:s.approval.sha256,bDecision:'間接関連・合格・関係上対象外',aAccepted:true,approvedE:E,packet:AN};
 return{publicationAuthorized:false,baselineMain:'afc67fa68a3dbd41c5438ada7c17b25856bfe323',approvalRow:4939,sourceRow:1847,version:'v4',AN,AO:AN,E,N:h.sourceIds.join('\n'),approval:{...h.approval,sheetRow:4939,version:'v4',relatedPacketSHA256:sha(AN),relatedESHA256:sha(E)},relatedEntry};
}
function itoFixture(){
 const pid='sg-added-ito-yoshisuke-20261129',rows=[4695,4696,4697,4698,4699,4700,4701,4702,4703,4704,4705,4706,4707,4708,4709,4710,4711,4712,4713,4714,4715,4716,4717,4791,4792,4793,4794,4795,4809,4855,4856];
 const siteRows=[4704,4705,4706,4707,4708,4855],sid=n=>'sg2site-test-only-'+n,hid=n=>n===4793?'sg2hist-a-ito-fire-20261129':n===4703?'sg2hist-a-ito-death-20261129':'sg2hist-test-only-'+n;
 const sharedIds=['sg2site-iehisa-sadowara','sg2site-yoshihiro-obi','sg2site-yoshihiro-iino','sg2site-yoshihiro-kizakibaru','sg2site-a-iehisa-takaharu-castle','sg2site-yoshihiro-takajo'];
 const shared=sharedIds.map(id=>{const s=base.sites.find(x=>x.siteId===id);return{siteId:id,oldApproval:s.approval.sheetRow,oldVersion:s.approval.version,oldRecordSHA:sha(JSON.stringify(s)),legacyPersons:s.personIds,code:s.municipalityCodes}});
 const source=(id,url)=>({id,url,name:'TEST-ONLY',checked:'本文確認済',rights:'条件付き'});
 const sources=[source('TEST-ONLY','https://example.invalid/fixture'),source('TEST-ONLY-CODH','https://geoshape.ex.nii.ac.jp/nrct-poi/'),source('TEST-ONLY-JAGEOCODER','https://jageocoder.info-proto.com/license')];
 const links=[[776,4792,sharedIds[0]],[777,4793,sharedIds[0]],[778,4793,sid(4704)],[779,4709,sid(4705)],[782,4710,sid(4706)],[783,4711,sharedIds[1]],[784,4712,sharedIds[3]],[786,4794,sharedIds[4]],[787,4795,sharedIds[0]],[788,4795,sid(4707)],[845,4717,sharedIds[1]],[1615,4856,sid(4855)]];
 const relations=links.map(([row,n,id])=>({row,key:'関係|'+pid+'>'+hid(n)+'>'+id+'|v1',personId:pid,historyId:hid(n),siteId:id,classification:'本人直接',bStatus:'合格',linkDecision:'関係上対象',decision:'関係採用',sourceIds:['TEST-ONLY']}));
 for(const [row,n,id] of [[781,4701,sharedIds[2]],[785,4712,sid(4706)],[790,4703,sid(4708)],[846,4715,sharedIds[5]]])relations.push({row,personId:pid,historyId:hid(n),siteId:id,decision:'関係非採用',linkDecision:'関係上対象外'});
 const codes=['45201','45208','45205','45208','27141','45201'],points=siteRows.map((_,i)=>[131.20+i*.02,31.80+i*.02]);
 const sm=new Map([...base.sites.map(s=>[s.siteId,s.municipalityCodes]),...siteRows.map((n,i)=>[sid(n),[codes[i]]])]);const master={};
 const records=rows.map((row,i)=>{
  const kind=row===4695?'人物紹介':row===4809?'完成版ストーリー':siteRows.includes(row)?'史跡':'経歴',id=kind==='史跡'?sid(row):kind==='経歴'?hid(row):pid,v=row===4855?'v2':'v1',key=kind+'|'+id+'|'+v,title='TEST-ONLY '+row,body='TEST-ONLY body '+row,siteIndex=siteRows.indexOf(row),isKin=row===4855,sourceIds=[kind==='史跡'?(isKin?'TEST-ONLY-JAGEOCODER':'TEST-ONLY-CODH'):'TEST-ONLY'];
  const ap={sheetRow:row,version:v,user:'公開OK',quality:'品質合格',rights:kind==='史跡'?'地点確認済・権利OK':kind==='経歴'&&relations.some(r=>r.decision==='関係採用'&&r.historyId===id)?'自治体確認済・権利OK':'位置不要・権利OK',handoff:'C候補（別途公開承認）',sourceMatch:'一致',sha256:sha(body),kind,personId:pid,sourceId:kind==='史跡'||kind==='経歴'?id:null};
  const r={row,kind,id,key,version:v,personId:pid,name:'TEST-ONLY 伊東義祐',title,body,yearText:'TEST-ONLY',E:'TEST-ONLY',N:sourceIds.join('\n'),AN:'PUBLIC-v1␝'+key+'␝TEST-ONLY',sourceIds,approval:ap};
  if(kind==='経歴'){r.fields=['TEST-ONLY',r.yearText,title,body,String(1500+i),'',pid,''];r.links=relations.filter(x=>x.decision==='関係採用'&&x.historyId===id).map(x=>[pid,id,x.siteId,sm.get(x.siteId).join(',')].join('>'));master[id]=1900+i;}
  if(kind==='史跡'){r.site={row:630+siteIndex,municipality:'TEST-ONLY',code:codes[siteIndex],codes:[codes[siteIndex]],point:points[siteIndex],color:'yellow',locationKind:isKin?'街区参照点':'公表史跡POI（歴史情報点）',restriction:'TEST-ONLY',day:'2026-12-09',positionSourceIds:sourceIds,reviewSHA256:sha('TEST-ONLY')};r.E='TEST-ONLY CC BY 4.0';if(isKin){r.site.precision='approximate';r.site.positionType='街区参照点';r.E='TEST-ONLY 学校敷地に入らず README保持\nhttps://nlftp.mlit.go.jp/cgi-bin/isj/dls/_choose_method.cgi\nhttps://www.gsi.go.jp/kihonjohochousa/jukyo_jusho.html\nhttps://geolonia.github.io/japanese-addresses/\nhttps://www.digital.go.jp/policies/base_registry_address\nhttps://front.geospatial.jp/moj-chizu-xml-readme/';}}
  return r;
 });
 return{input:{schema:'SENGOKU-ITO-FIXED-INPUT-20261209-v1',baselineMain:'afc67fa68a3dbd41c5438ada7c17b25856bfe323',personId:pid,records,relations,shared,sources,publicationAuthorized:false},master};
}
const mode=process.argv[2],lot=process.argv[3];a.ok(['kono','ito'].includes(lot));let input,master,expected,stage;
if(mode==='fixture'){a.equal(process.argv.length,5);stage=p.resolve(process.argv[4]);if(lot==='kono')input=konoFixture();else({input,master}=itoFixture());}
else if(mode==='private'){a.equal(process.argv.length,8);input=JSON.parse(fs.readFileSync(outside(process.argv[4]),'utf8'));expected=JSON.parse(fs.readFileSync(outside(process.argv[5]),'utf8'));master=lot==='ito'?JSON.parse(fs.readFileSync(outside(process.argv[6]),'utf8')):null;stage=p.resolve(process.argv[7]);}
else throw Error('fixture LOT NEW_STAGE or private LOT PRIVATE_INPUT PRIVATE_MANIFEST MASTER_OR_DASH NEW_STAGE');
outside(p.dirname(stage));a.ok(!fs.existsSync(stage)&&input.publicationAuthorized===false);
const out=lot==='kono'?buildKono(f,input,sha):buildIto(f,input,master,sha);if(expected)a.deepEqual(out.manifest,expected);
a.equal(out.manifest.files.length,99);a.equal(out.manifest.excluded.length,22);a.equal(out.manifest.publicationAuthorized,false);
fs.mkdirSync(stage,{mode:0o700});const oldLock=JSON.parse(f.lock),seen=new Set();
for(const entry of out.manifest.files){
 a.ok(!seen.has(entry.path)&&!out.manifest.excluded.includes(entry.path)&&!p.isAbsolute(entry.path)&&entry.path.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!x.startsWith('.'))&&!/^(docs|tests|scripts|research)\//.test(entry.path));seen.add(entry.path);
 const raw=Object.hasOwn(out.files,entry.path)?Buffer.from(out.files[entry.path],'utf8'):fs.readFileSync(p.join(root,entry.path));a.equal(sha(raw),entry.sha256);a.equal(raw.length,entry.bytes);if(!Object.hasOwn(out.files,entry.path))a.ok(oldLock.files.some(x=>x.path===entry.path&&x.sha256===entry.sha256&&x.bytes===entry.bytes));
 const dest=p.join(stage,entry.path);fs.mkdirSync(p.dirname(dest),{recursive:true,mode:0o700});fs.writeFileSync(dest,raw,{mode:0o600,flag:'wx'});a.equal(sha(fs.readFileSync(dest)),entry.sha256);
}
const core=require(p.join(stage,'sengoku-v2-core.js')),geo=require(p.join(stage,'geo-precision-runtime.js')),gray=require(p.join(stage,'municipal-representative-pins.js')),known=new Set(JSON.parse(read('data/title-registry.json')).areas.map(x=>x.code)),idx=core.validate(out.doc,known,sha);
const ge=geo.buildRegistry(idx,out.geo,out.catalogSHA,sha(JSON.stringify(out.geo)),sha);a.equal(ge.size,lot==='ito'?2:1);
const gm=gray.prepareRelease(idx,out.files['data/municipal-representative-release.json'],read('geo-municipal-review/municipal-display-points.json'),{catalogSHA256:out.catalogSHA,manifestSHA256:sha(out.files['data/municipal-representative-release.json']),pointsSHA256:out.rep.pointsSHA256},out.catalogSHA,sha);a.equal(gm.review.entries.length,47);
const before=core.validate(base,known,sha),seed={'sg2hist-katsuyori-1562-takato':{at:'2020-01-01',basis:'approved'}},at='2026-12-09T00:00:00Z';
if(lot==='kono'){const z=core.withHistoryRelatedPresentation(idx,out.relatedManifest,out.catalogSHA,sha(JSON.stringify(out.relatedManifest)),sha);a.equal(core.relatedSites(z,{},input.approval.personId,seed).find(x=>x.siteId===input.relatedEntry.siteId).displayText,input.relatedEntry.displayText);a.deepEqual(core.award(idx,{'38201':true},seed,[],at),core.award(z,{'38201':true},seed,[],at));}
else {const pid=input.personId,hs=[...idx.histories.values()].filter(x=>x.personId===pid),codes=[...new Set(hs.flatMap(h=>[...(idx.codes.get(h.historyId)||[])]))];a.equal(hs.length,23);for(const code of codes){const v={[code]:true},x=core.award(before,v,seed,[],at),y=core.award(idx,v,seed,[],at);a.deepEqual(y.added.filter(id=>idx.histories.get(id)?.personId!==pid),x.added);a.deepEqual(core.award(idx,v,y.records,[],at).added,[]);}const all=core.award(idx,Object.fromEntries(codes.map(c=>[c,true])),seed,[],at);a.ok(core.canUnlockStory(idx,pid,all.records,sha));}
if(mode==='fixture'){const bad=JSON.parse(JSON.stringify(input));bad.publicationAuthorized=true;a.throws(()=>lot==='kono'?buildKono(f,bad,sha):buildIto(f,bad,master,sha));}
const tmp=fs.mkdtempSync(p.join(os.tmpdir(),'finite-ledger-check-'));try{
 for(const file of ['index.html','sengoku-v2-core.js','data/title-registry.json','data/c-release/records.csv','data/c-release/status.csv',out.newPath]){const dest=p.join(tmp,file);fs.mkdirSync(p.dirname(dest),{recursive:true});fs.copyFileSync(p.join(stage,file),dest);}
 fs.mkdirSync(p.join(tmp,'scripts'));fs.copyFileSync(p.join(root,'scripts/export-c-release-ledger.cjs'),p.join(tmp,'scripts/export-c-release-ledger.cjs'));cp.execFileSync(process.execPath,[p.join(tmp,'scripts/export-c-release-ledger.cjs'),'--check'],{cwd:tmp,stdio:'pipe'});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
console.log('FINITE_STAGE_PASS '+JSON.stringify({lot,mode,files:99,excluded:22,ledger:out.l.rows.length,people:idx.people.size,histories:idx.histories.size,sites:idx.sites.size,precision:ge.size,publicationAuthorized:false}));
