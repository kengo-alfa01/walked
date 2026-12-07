'use strict';
// MGMT-RIGHTS-RESIDUAL-20261207-v1. Local-only G4 dependency/stage proof.
// No deploy, no original data changes, no raw old-coordinate reads, no stage upload.
const fs=require('node:fs'),p=require('node:path'),cp=require('node:child_process'),a=require('node:assert/strict'),crypto=require('node:crypto');
const base='c1c2c91c6ef63ba11d8f4d99f797906b01dd84e0';
const stage=p.resolve('.g4-local-stage'),proof=p.resolve('.g4-proof');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const tracked=new Set(cp.execFileSync('git',['ls-tree','-r','--name-only',base],{encoding:'utf8'}).trim().split('\n'));
a.ok(!fs.existsSync(stage),'stage must be fresh');
a.ok(!fs.existsSync(proof),'proof must be fresh');
fs.mkdirSync(stage);fs.mkdirSync(proof);
const projection=require('./project-rights-g4-six-links.cjs');
const projected=projection.expected();
const manifest=json(projection.manifestPath);
a.ok(JSON.stringify(manifest)===JSON.stringify(projected.manifest));
const disposition=json('docs/rights-recovery/20261207-residual-disposition-proposal.json');
a.equal(manifest.baseline,'16846973d8c40b4ac219fec1837a2c68472c967d');
a.equal(manifest.permissionToPublish,false);
a.equal(disposition.paths.length,24);
const exclude=disposition.paths.filter(x=>x.proposal==='proposed-exclude-from-pages-stage-preserve-git'||x.proposal==='replace-active-and-exclude-old-url');
a.equal(exclude.length,21);
const banned=new Set(exclude.map(x=>x.path));
// User authorized deletion of exactly the 21 obsolete paths; preserve history and active assets.
const currentTracked=new Set(cp.execFileSync('git',['ls-tree','-r','--name-only','HEAD'],{encoding:'utf8'}).trim().split('\n'));
for(const f of banned){a.ok(!currentTracked.has(f)&&!fs.existsSync(f),'obsolete path must be removed from candidate tree: '+f);}
const deletedPaths=[...banned].sort();
console.log('G4_CANDIDATE_DELETIONS_PASS: '+deletedPaths.length+'/21');
const ids=new Set(manifest.targetIds);a.equal(ids.size,11);
const catalog=manifest.catalogPath;
const fixed={
 'index.html':'runtime entry',
 'manifest.webmanifest':'PWA metadata',
 'assets/icon-32.png':'favicon',
 'assets/icon-180.png':'Apple touch icon',
 'assets/icon-192.png':'app and PWA icon',
 'assets/icon-512.png':'PWA icon',
 'regional.css':'regional UI',
 'sengoku-pin-sheet.css':'site detail UI',
 'municipal-representative-pins.css':'grey representative UI',
 'walked-core.js':'visits and backup',
 'publication-runtime.js':'runtime integrity',
 'sengoku-v2-core.js':'approval validator',
 'sengoku-kana-order.js':'person order',
 'sengoku/v2/candidate-delta-20261128.js':'approved related display adapter',
 'sengoku/v2/related-site-presentation-cv3.js':'approved related display data',
 'sengoku-card-cleanup.js':'legacy card compatibility',
 'sengoku-source-links.js':'source link UI',
 'sengoku-pin-approved-v2.js':'pin approval compatibility',
 'sengoku-pin-display.js':'pin UI',
 'sengoku-pin-sheet.js':'pin details',
 'municipal-representative-pins.js':'grey representative runtime',
 'geo-precision-shape.js':'precision shapes',
 'geo-precision-runtime.js':'precision contract',
 'sengoku-chronology.js':'chronology',
 'regional-core.js':'regional validator',
 'regional-ui.js':'regional UI',
 'map-coloring.js':'municipal coloring',
 'data/title-registry.json':'registry and title codes',
 'regional/catalog.json':'approved regional catalogue',
 'sengoku/v2/chronology-release.json':'approved chronology manifest',
 'data/municipal-representative-release.json':'formal grey manifest',
 'geo-municipal-review/municipal-display-points.json':'fixed display-only points',
 'data/c-release/records.csv':'minimal audit ledger',
 'data/c-release/status.csv':'audit status',
 [catalog]:'only active Sengoku catalogue',
 'sagamihara-14151.topojson':'nearby boundary',
 'sagamihara-14152.topojson':'nearby boundary',
 'sagamihara-14153.topojson':'nearby boundary'
};
const registry=json('data/title-registry.json'),codes=new Set(registry.areas.map(x=>x.code));a.equal(codes.size,1892);
for(const f of ['machida-boundaries.topojson','machida-boundaries.geojson'])if(tracked.has(f))fixed[f]='nearby boundary';
a.ok(Object.keys(fixed).some(f=>f.startsWith('machida-boundaries.')),'bundled Machida boundary missing');
for(const f of [...tracked].sort()){
 const match=/^town-data\/(\d{5})\.topojson$/.exec(f);
 if(match&&codes.has(match[1]))fixed[f]='existing bundled nationwide detail boundary';
 // Only exact conventional attribution/license names, never a docs subtree.
 if(/^(?:LICENSE(?:\.txt|\.md)?|(?:NOTICE|ATTRIBUTION|ATTRIBUTIONS|CREDITS)\.(?:txt|md)|town-data\/(?:LICENSE|NOTICE|ATTRIBUTION)\.(?:txt|md))$/i.test(f))fixed[f]='existing attribution/licence';
}
const allowed=Object.keys(fixed).sort();
a.equal(new Set(allowed).size,allowed.length);
const files=[];
for(const f of allowed){
 a.ok(tracked.has(f),'required tracked dependency missing: '+f);
 a.ok(!banned.has(f)&&!f.startsWith('docs/')&&!f.startsWith('tests/')&&!f.startsWith('.git/'),'disallowed path: '+f);
 a.ok(fs.lstatSync(f).isFile()&&!fs.lstatSync(f).isSymbolicLink(),'not a regular file: '+f);
 const raw=fs.readFileSync(f);
 const prior=cp.execFileSync('git',['show',base+':'+f],{maxBuffer:32*1024*1024});
 const expectedBytes=Object.prototype.hasOwnProperty.call(projected.files,f)?Buffer.from(projected.files[f],'utf8'):prior;
 a.ok(hash(raw)===hash(expectedBytes),'unexpected candidate asset change: '+f);
 const dst=p.join(stage,f);fs.mkdirSync(p.dirname(dst),{recursive:true});fs.writeFileSync(dst,raw);
 files.push({path:f,sha256:hash(raw),bytes:raw.length,reason:fixed[f]});
}
const find=f=>files.find(x=>x.path===f);
for(const [f,h] of [[catalog,manifest.catalogSHA256],['index.html',manifest.indexSHA256],['sengoku-v2-core.js',manifest.coreSHA256],['sengoku/v2/related-site-presentation-cv3.js',manifest.relatedSHA256],['data/c-release/records.csv',manifest.recordsSHA256],['data/c-release/status.csv',manifest.statusSHA256],['data/municipal-representative-release.json',manifest.manifestSHA256],['geo-municipal-review/municipal-display-points.json',manifest.pointsSHA256]])a.equal(find(f).sha256,h,'fixed SHA mismatch: '+f);
const html=fs.readFileSync('index.html','utf8');
const localDeps=[...html.matchAll(/(?:src|href)\s*=\s*["'](\.\/[^"']+)["']/g)].map(m=>m[1].slice(2).split(/[?#]/)[0]);
for(const f of localDeps)a.ok(find(f),'missing HTML dependency: '+f);
for(const i of json('manifest.webmanifest').icons)a.ok(find(i.src.replace(/^\.\//,'')),'missing PWA icon');
a.deepEqual([...new Set(html.match(/sengoku\/v2\/approved-[a-zA-Z0-9_.-]+\.json/g))],[catalog]);
const doc=json(catalog),strip=['pinApproval','pinReview','pinApprovalText','pinPersonIds','pinOwnerEvidence','pinPrecision','locationAccuracy'];
a.equal(doc.histories.length,1699);a.equal(doc.sites.length,606);a.equal(doc.people.length,95);
a.equal(doc.sites.filter(s=>s.publicPin).length,554);
const targets=doc.sites.filter(s=>ids.has(s.siteId));a.equal(targets.length,11);
for(const s of targets){a.ok(s.publicPin===false&&s.point===null&&strip.every(k=>!(k in s))&&s.noneApproval?.precision==='none'&&!/mapfan/i.test(JSON.stringify(s)),'target structural check failed');}
const grey=json('data/municipal-representative-release.json');a.equal(grey.prototypeOnly,false);a.equal(grey.entries.length,47);a.equal(new Set(grey.entries.flatMap(e=>e.codes)).size,46);
const pendingLinks=[];
a.ok(!/mapfan\.com/i.test(JSON.stringify(doc)),'old link in catalogue');
const removedDisplayLinks=projection.scope.map(t=>{
 const h=doc.histories.find(x=>x.historyId===t.historyId);
 a.ok(h&&h.approval.sheetRow===t.approvalRow&&h.approval.version===t.version&&h.sourceIds.includes(t.sourceId)&&h.sourceUrls.length===t.retainedUrls);
 return {historyId:t.historyId,approvalRow:t.approvalRow,version:t.version,sourceId:t.sourceId,retainedUrls:h.sourceUrls.length,removed:1};
});
a.equal(removedDisplayLinks.length,6);
a.equal(removedDisplayLinks.reduce((n,x)=>n+x.retainedUrls,0),26);
const prohibitedHashes=new Set(projection.scope.map(t=>t.urlSHA256));
for(const f of allowed.filter(f=>/\.(?:html|js|json|css|csv|md|txt|webmanifest)$/.test(f))){
 const raw=fs.readFileSync(p.join(stage,f),'utf8');
 const links=raw.match(/https:\/\/mapfan\.com\/spots\/[^"' \t\r\n<>()]+/gi)||[];
 a.ok(links.every(u=>!prohibitedHashes.has(hash(u))),'prohibited link remains in stage: '+f);
}
const core=fs.readFileSync('sengoku-v2-core.js','utf8'),coreHits=core.split('\n').filter(l=>[...ids].some(id=>l.includes(id)));
a.equal(coreHits.length,1);a.ok(coreHits[0].includes('const RIGHTS_NONE=Object.freeze('));
const literal=coreHits[0].match(/Object\.freeze\((\{.*\})\);/);a.ok(literal);const none=JSON.parse(literal[1]);a.equal(Object.keys(none).length,11);
function hasPositionField(obj){if(!obj||typeof obj!=='object')return false;return Object.entries(obj).some(([k,v])=>/^(point|coordinates|latitude|longitude|lat|lng|lon|pinReview|pinApproval|pinApprovalText|pinPersonIds|pinOwnerEvidence|pinPrecision|locationAccuracy)$/i.test(k)||hasPositionField(v));}
for(const id of ids)a.ok(none[id]&&!hasPositionField(none[id]));
const related=require('../sengoku/v2/related-site-presentation-cv3.js');
const relatedTargets=related.entries.filter(e=>ids.has(e.siteId));a.equal(relatedTargets.length,2);
for(const e of relatedTargets)a.ok(!hasPositionField(e));
for(const f of ['sengoku-v2-core.js','sengoku/v2/related-site-presentation-cv3.js']){
 const s=fs.readFileSync(f,'utf8');a.ok(!/mapfan/i.test(s));for(const x of banned)a.ok(!s.includes(x),'old runtime path referenced');
}
const ledger=fs.readFileSync('data/c-release/records.csv','utf8');
a.equal(ledger.split(/\r?\n/)[0],'kind,content_id,name,approval_row,approval_version,approval_sha256,person_ids,public_pin,release_version');
a.equal(ledger.trimEnd().split(/\r?\n/).length-1,2495);
a.ok(!/mapfan/i.test(ledger));
for(const e of grey.entries.filter(e=>ids.has(e.siteId)))a.ok(ledger.includes(e.siteId));
const paths=disposition.paths.map(e=>({path:e.path,classification:e.proposal,inStage:!!find(e.path),sha256:find(e.path)?.sha256||null,expectedHttp:banned.has(e.path)?404:200,structuralCheck:banned.has(e.path)?'excluded':'verified',dependency:fixed[e.path]||'none (excluded)'}));
for(const e of paths)a.equal(e.inStage,!banned.has(e.path));
const report={schema:'RIGHTS-RECOVERY-G4-LOCAL-STAGE-PROOF-v1',deletedPaths,candidateTreeDeletionVerified:true,baselineG3:base,finalRelease:false,permissionToPublish:false,proofOnly:true,approvedRecordsUnchangedExceptSixDisplayUrls:true,stageContainsSixPendingLinks:false,stageMustNotBeUploaded:true,pendingLinks,removedDisplayLinks,files,paths,counts:{files:files.length,excluded:21,retained:3,targets:11,grey:47,greyMunicipalities:46,ordinaryPins:554,people:95,histories:1699,sites:606,ledger:2495,representativeCodes:1892}};
fs.writeFileSync(p.join(proof,'stage-manifest.json'),JSON.stringify(report,null,2)+'\n');
console.log('G4_STAGE_LOCAL_PREVIEW_READY',JSON.stringify(report.counts));
