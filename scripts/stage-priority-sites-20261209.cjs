'use strict';
// QA-only stage: private inputs must stay outside the repository.
// CI uses synthetic E/N evidence, never the actual unpublished approval.
const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),cp=require('node:child_process'),a=require('node:assert/strict');
const {build}=require('./materialize-priority-sites-20261209.cjs');
const root=p.resolve(__dirname,'..'),read=f=>fs.readFileSync(p.join(root,f),'utf8'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const paths={catalog:'sengoku/v2/approved-c-20261207-rights-recovery-95.json',core:'sengoku-v2-core.js',index:'index.html',rep:'data/municipal-representative-release.json',records:'data/c-release/records.csv',status:'data/c-release/status.csv',lock:'docs/release-prep/20261208-ui-pin-priority-allowlist-lock.json'};
const base=Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,read(v)])),doc=JSON.parse(base.catalog);
const outside=f=>{const real=fs.realpathSync(f),r=fs.realpathSync(root);a.ok(real!==r&&!real.startsWith(r+p.sep),'private input/output must be outside repo');return real};
function fixture(mode){
 a.ok(['shigisan','usui'].includes(mode));const red=mode==='shigisan',id=red?'sg2site-a-junkei-shigisan-20261112':'sg2site-a-yoshihiro-usui-20261125',s=doc.sites.find(x=>x.siteId===id),row=red?4925:4937,v=red?'v5':'v3',owner=s.approval.personId,code=s.municipalityCode,ids=[...s.sourceIds],urls=[...s.sourceUrls];
 if(!red){ids.push('sg2src-a-kagekatsu-pos-1473-20261201');urls.push(s.pinReview.positionEvidenceUrl);}
 const E=red?'TEST-ONLY '+code+'\n【見学上の注意】位置WGS84='+s.point[1]+','+s.point[0]+'、見学信号色=赤。園路未整備の石積みは見学できません。TEST-ONLY、安全経路ではありません。':
 'TEST-ONLY '+code+'\n【見学・利用上の注意】TEST-ONLY 概略参照点。\n\n【GEO-20261203-v1｜位置精度】\n元史跡ID='+id+'｜人物ID='+owner+'｜版=v3\n工程人物ID=sg-334f0ad961e2\n精度区分=approximate｜位置種別=歴史地名参照点｜形状=おにぎり三角\n緯度='+s.point[1]+'｜経度='+s.point[0]+'｜見学色=黄\nTEST-ONLY CC BY 4.0';
 const N=ids.join('\n');
 return {mode,approvalRow:row,version:v,name:s.name,body:s.description,E,N,ESHA256:sha(E),NSHA256:sha(N),reviewSHA256:sha('TEST-ONLY independent review fixture'),sourceIds:ids,sourceUrls:urls,approval:{...s.approval,sheetRow:row,version:v},publicationAuthorized:false};
}
let input,expected,stage,mode=process.argv[2];
if(mode==='fixture'){a.equal(process.argv.length,5);input=fixture(process.argv[3]);stage=p.resolve(process.argv[4]);}
else if(mode==='private'){a.equal(process.argv.length,6);input=JSON.parse(fs.readFileSync(outside(process.argv[3]),'utf8'));expected=JSON.parse(fs.readFileSync(outside(process.argv[4]),'utf8'));stage=p.resolve(process.argv[5]);}
else throw Error('fixture LOT NEW_STAGE or private PRIVATE_INPUT PRIVATE_MANIFEST NEW_STAGE required');
outside(p.dirname(stage));a.ok(!fs.existsSync(stage),'stage must be new');a.ok(input.publicationAuthorized===false);
const out=build(base,input,sha);
if(expected)a.deepEqual(out.manifest,expected,'private fixed manifest mismatch');
const oldLock=JSON.parse(base.lock);
a.equal(out.manifest.files.length,99);a.equal(out.manifest.excluded.length,22);a.equal(out.manifest.publicationAuthorized,false);
fs.mkdirSync(stage,{mode:0o700});
const seen=new Set();
for(const f of out.manifest.files){
 a.ok(!seen.has(f.path)&&!out.manifest.excluded.includes(f.path)&&!p.isAbsolute(f.path)&&f.path.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!x.startsWith('.'))&&!/^(docs|tests|scripts|research)\//.test(f.path));seen.add(f.path);
 let raw;
 if(Object.hasOwn(out.files,f.path))raw=Buffer.from(out.files[f.path],'utf8');
 else {const source=p.join(root,f.path);a.ok(fs.lstatSync(source).isFile()&&!fs.lstatSync(source).isSymbolicLink());raw=fs.readFileSync(source);const old=oldLock.files.find(x=>x.path===f.path);a.ok(old&&old.sha256===f.sha256&&old.bytes===f.bytes);}
 a.equal(raw.length,f.bytes);a.equal(sha(raw),f.sha256);
 const dest=p.join(stage,f.path);fs.mkdirSync(p.dirname(dest),{recursive:true,mode:0o700});fs.writeFileSync(dest,raw,{mode:0o600,flag:'wx'});
 a.equal(sha(fs.readFileSync(dest)),f.sha256);
}
const core=require(p.join(stage,'sengoku-v2-core.js')),geo=require(p.join(stage,'geo-precision-runtime.js')),gray=require(p.join(stage,'municipal-representative-pins.js')),known=new Set(JSON.parse(read('data/title-registry.json')).areas.map(x=>x.code)),idx=core.validate(out.doc,known,sha),s=idx.sites.get(input.approval.sourceId);
const rg=geo.buildRegistry(idx,out.geo,out.catalogSHA,sha(JSON.stringify(out.geo)),sha);
a.equal(geo.classify(s,rg),input.mode==='usui'?'approximate':'legacy');a.equal(s.pinApproval.sheetRow,input.approvalRow);
const gm=gray.prepareRelease(idx,out.files['data/municipal-representative-release.json'],read('geo-municipal-review/municipal-display-points.json'),{catalogSHA256:out.catalogSHA,manifestSHA256:sha(out.files['data/municipal-representative-release.json']),pointsSHA256:out.rep.pointsSHA256},out.catalogSHA,sha);a.equal(gm.review.entries.length,47);
const old=core.validate(doc,known,sha),at='2026-12-09T00:00:00Z',seed=Object.fromEntries(doc.relations.filter(r=>r.siteId===s.siteId).map(r=>[r.historyId,{at:'2020-01-01',basis:doc.version,siteId:s.siteId}]));
for(const visited of [{},{[s.codes[0]]:true},{'13209':true},{[s.codes[0]]:true,['m:'+s.codes[0]]:true}]){
 const x=core.award(old,visited,seed,[],at),y=core.award(idx,visited,seed,[],at);a.deepEqual(x.added,y.added);a.deepEqual(core.acquiredSiteIds(old,visited,seed),core.acquiredSiteIds(idx,visited,seed));
}
if(mode==='fixture')for(const alter of [x=>x.approval.sheetRow=4810,x=>x.approval.user='',x=>x.approval.personId='sg-334f0ad961e2',x=>x.ESHA256='0'.repeat(64),x=>x.NSHA256='0'.repeat(64),x=>x.publicationAuthorized=true]){const bad=JSON.parse(JSON.stringify(input));alter(bad);a.throws(()=>build(base,bad,sha));}
// Independent existing CSV exporter reads the candidate from an isolated temp tree.
const tmp=fs.mkdtempSync(p.join(os.tmpdir(),'priority-ledger-check-'));try{
 for(const f of ['index.html','sengoku-v2-core.js','data/title-registry.json','data/c-release/records.csv','data/c-release/status.csv',out.newPath]){const dest=p.join(tmp,f);fs.mkdirSync(p.dirname(dest),{recursive:true});fs.copyFileSync(p.join(stage,f),dest);}
 fs.mkdirSync(p.join(tmp,'scripts'));fs.copyFileSync(p.join(root,'scripts/export-c-release-ledger.cjs'),p.join(tmp,'scripts/export-c-release-ledger.cjs'));
 cp.execFileSync(process.execPath,[p.join(tmp,'scripts/export-c-release-ledger.cjs'),'--check'],{cwd:tmp,stdio:'pipe'});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
console.log('PRIORITY_SITE_STAGE_PASS '+JSON.stringify({lot:input.mode,scope:mode==='fixture'?'synthetic approval fixture':'private exact input',paths:99,excluded:22,ledger:2495,grey:47,precision:geo.classify(s,rg),acquisition:4,publicationAuthorized:false}));
