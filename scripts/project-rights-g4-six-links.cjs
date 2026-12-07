'use strict';
// MGMT-RIGHTS-LINKS-CONFIRM-20261207-v1, B-RIGHTS-RESIDUAL-LINKS-20261207-v1.
// Exact six public display URLs only; no source ID, approval, text, acquisition, original or history edits.
const fs=require('node:fs'),cp=require('node:child_process'),a=require('node:assert/strict'),crypto=require('node:crypto');
const scope=[
  {
    "historyId": "sg2hist-ieyasu-1616-death",
    "approvalRow": 3998,
    "version": "v2",
    "sourceId": "sg2src-b-pin-newrule-59-20261107",
    "urlSHA256": "6ddfc0163f586a8d7a2e8addc656155099d65d1c951992a73b60dbfd4fade45f",
    "retainedUrls": 5
  },
  {
    "historyId": "sg2hist-masamune-1636-death",
    "approvalRow": 3999,
    "version": "v5",
    "sourceId": "sg2src-b-pin-others-128-20261107",
    "urlSHA256": "26702ad3fb873d4881709beac19259f28fb5ba01e2821eae5c0d1c9d545d17ee",
    "retainedUrls": 4
  },
  {
    "historyId": "sg2hist-rikyu-1591-death",
    "approvalRow": 4018,
    "version": "v2",
    "sourceId": "sg2src-b-rikyu-jukoin-map-20261109",
    "urlSHA256": "046e8985c91af7e66df61133e040ace80710c17e1e202103625ecb361ab59851",
    "retainedUrls": 7
  },
  {
    "historyId": "sg2hist-new14-gamou-ujisato-1590-1-20261120",
    "approvalRow": 4066,
    "version": "v1",
    "sourceId": "sg2src-b-pin-others-118-20261107",
    "urlSHA256": "8662d13c6b7eb6650fa779aa6c90e3581464d01c37e10067ecea0b1d835ebf51",
    "retainedUrls": 4
  },
  {
    "historyId": "sg2hist-new14-ashina-moriuji-1553-kurokawa-20261120",
    "approvalRow": 4075,
    "version": "v1",
    "sourceId": "sg2src-b-pin-others-118-20261107",
    "urlSHA256": "8662d13c6b7eb6650fa779aa6c90e3581464d01c37e10067ecea0b1d835ebf51",
    "retainedUrls": 3
  },
  {
    "historyId": "sg2hist-new14-ashina-moriuji-1574-succession-20261120",
    "approvalRow": 4076,
    "version": "v1",
    "sourceId": "sg2src-b-pin-others-118-20261107",
    "urlSHA256": "8662d13c6b7eb6650fa779aa6c90e3581464d01c37e10067ecea0b1d835ebf51",
    "retainedUrls": 3
  }
];

const base='c1c2c91c6ef63ba11d8f4d99f797906b01dd84e0',priorG4='5157ca25a68c371361b010b3fd15f66c640fd0d4';
const g3Path='docs/rights-recovery/20261207-g3-candidate-manifest.json',manifestPath='docs/rights-recovery/20261207-g4-six-links-candidate-manifest.json';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const gitBlob=x=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(x)+'\0').update(x).digest('hex');
const readBase=f=>cp.execFileSync('git',['show',base+':'+f],{encoding:'utf8',maxBuffer:32*1024*1024});
const serialize=x=>JSON.stringify(x,null,2)+'\n';
function requireOnce(s,old,next){a.equal(s.split(old).length,2,'expected one fixed hash');return s.replace(old,next);}
function expected(){
 const g3=JSON.parse(readBase(g3Path)),path=g3.catalogPath,raw=readBase(path);
 a.equal(sha(raw),g3.catalogSHA256);a.equal(gitBlob(raw),'09f76500967c9e7e4c9134f92a703f30e56f703f');
 const original=JSON.parse(raw),doc=JSON.parse(raw);
 a.equal(sha(JSON.stringify(original)),g3.runtimeCatalogSHA256);
 a.equal(scope.length,6);a.equal(new Set(scope.map(t=>t.historyId)).size,6);a.equal(new Set(scope.map(t=>t.urlSHA256)).size,4);
 a.deepEqual(scope.map(t=>t.historyId).sort(),g3.otherHistoryMapFanLinks.slice().sort());
 for(const t of scope){
  const entries=doc.histories.filter(h=>h.historyId===t.historyId);a.equal(entries.length,1,'scope ID count');
  const h=entries[0],ap=h.approval;
  a.ok(ap.sheetRow===t.approvalRow&&ap.version===t.version&&ap.user==='公開OK'&&ap.sourceMatch==='一致','scope approval mismatch');
  a.ok(Array.isArray(h.sourceIds)&&h.sourceIds.filter(id=>id===t.sourceId).length===1,'source ID mismatch');
  a.ok(Array.isArray(h.sourceUrls)&&h.sourceUrls.length===t.retainedUrls+1,'source URL count mismatch');
  const matches=h.sourceUrls.filter(url=>sha(url)===t.urlSHA256);
  a.ok(matches.length===1&&/^https:\/\/mapfan\.com\/spots\/[^?#]+$/.test(matches[0]),'exact URL SHA mismatch');
  h.sourceUrls=h.sourceUrls.filter(url=>sha(url)!==t.urlSHA256);
  a.equal(h.sourceUrls.length,t.retainedUrls);a.ok(h.sourceUrls.every(url=>!url.includes('mapfan.com')));
 }
 const changed=[];
 for(let i=0;i<doc.histories.length;i++){const b=original.histories[i],n=doc.histories[i],t=scope.find(t=>t.historyId===b.historyId);
  if(t){a.ok(JSON.stringify(b.sourceIds)===JSON.stringify(n.sourceIds)&&JSON.stringify(b.approval)===JSON.stringify(n.approval));a.deepEqual(n.sourceUrls,b.sourceUrls.filter(u=>sha(u)!==t.urlSHA256));a.ok(JSON.stringify({...b,sourceUrls:n.sourceUrls})===JSON.stringify(n),'non-URL history change');changed.push(n.historyId);}
  else a.ok(JSON.stringify(b)===JSON.stringify(n),'unrelated history changed');
 }
 a.equal(changed.length,6);a.ok(JSON.stringify({...original,histories:doc.histories})===JSON.stringify(doc),'other catalogue data changed');
 a.ok(!/mapfan\.com/i.test(JSON.stringify(doc)),'old URL still in public catalogue');
 const catalog=serialize(doc),runtimeHash=sha(JSON.stringify(doc)),catalogBlob=gitBlob(catalog);
 const greyPath='data/municipal-representative-release.json',greyOriginal=readBase(greyPath),grey=JSON.parse(greyOriginal);
 a.equal(sha(greyOriginal),g3.manifestSHA256);a.equal(grey.catalogSHA256,g3.runtimeCatalogSHA256);grey.catalogSHA256=runtimeHash;
 const greyRaw=serialize(grey);
 let html=readBase('index.html');a.equal(sha(html),g3.indexSHA256);
 a.equal(html.split(g3.runtimeCatalogSHA256).length,4,'catalog hash occurrence count');
 const geo=html.match(/const geoPrecisionManifest=(\{[^\n]+\});/);a.ok(geo);const geoOld=JSON.parse(geo[1]);a.equal(geoOld.catalogSHA256,g3.runtimeCatalogSHA256);
 const geoHash=sha(JSON.stringify(geoOld));const geoNew={...geoOld,catalogSHA256:runtimeHash};
 html=html.replaceAll(g3.runtimeCatalogSHA256,runtimeHash);
 html=requireOnce(html,'const geoPrecisionManifestSHA="'+geoHash+'";','const geoPrecisionManifestSHA="'+sha(JSON.stringify(geoNew))+'";');
 html=requireOnce(html,g3.manifestSHA256,sha(greyRaw));
 const statusPath='data/c-release/status.csv',statusOld=readBase(statusPath);a.equal(sha(statusOld),g3.statusSHA256);
 const status=requireOnce(statusOld,gitBlob(raw),catalogBlob);
 const manifest={...g3,schema:'RIGHTS-RECOVERY-G4-SIX-LINKS-CANDIDATE-v1',baseG3:base,priorG4,decision:'MGMT-RIGHTS-LINKS-CONFIRM-20261207-v1',independentReview:'B-RIGHTS-RESIDUAL-LINKS-20261207-v1',catalogSHA256:sha(catalog),catalogBlobSHA:catalogBlob,runtimeCatalogSHA256:runtimeHash,manifestSHA256:sha(greyRaw),indexSHA256:sha(html),statusSHA256:sha(status),otherHistoryMapFanLinks:[],removedDisplayLinks:scope,retainedDisplayLinks:scope.reduce((n,t)=>n+t.retainedUrls,0),permissionToPublish:false,scope:'Six exact display URLs removed; all source IDs and approved content preserved; no deployment authorized.'};
 a.equal(manifest.retainedDisplayLinks,26);
 return {files:{[path]:catalog,[greyPath]:greyRaw,'index.html':html,[statusPath]:status,[manifestPath]:serialize(manifest)},manifest};
}
if(require.main===module){
 const {files,manifest}=expected();
 if(process.argv.includes('--apply')){
  for(const [f,expectedText] of Object.entries(files)){const current=fs.existsSync(f)?fs.readFileSync(f,'utf8'):null;const allowed=f===manifestPath?current===null:current===readBase(f);a.ok(allowed||current===expectedText,'unexpected input file: '+f);}
  for(const [f,expectedText] of Object.entries(files))fs.writeFileSync(f,expectedText);
 }
 for(const [f,v] of Object.entries(files))a.ok(fs.readFileSync(f,'utf8')===v,'projected asset byte mismatch: '+f);
 console.log('G4_SIX_LINKS_PASS: six exact display URLs removed; 26 retained; source IDs, approvals, acquisition and all other content unchanged; catalog blob '+manifest.catalogBlobSHA);
}
module.exports={expected,scope,manifestPath};
