'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const M=require('../municipal-representative-pins.js'),S=require('../publication-runtime.js');
const sha=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
// Entirely synthetic approval/catalogue; only the fixed display master is real.
// Do not infer or simulate actual user approval of the eleven real records.
const fixed=fs.readFileSync('geo-municipal-review/municipal-display-points.json','utf8'),p=JSON.parse(fixed);
const code=p.entries[0].code,person='qa-only-person',siteId='qa-only-site',name='QA専用架空史跡',version='qa-only-release',body='QAのみ';
const approval={user:'公開OK',quality:'品質合格',sourceMatch:'一致',kind:'史跡',sourceId:siteId,personId:person,sheetRow:2,version:'v1',sha256:sha(body)};
const site={siteId,name,codes:[code],personIds:[person],description:body,publicPin:false,point:null,bStatus:'合格',locationReviewed:true,rightsReviewed:true,approval};
const entry={siteId,name,codes:[code],version:'v1',approvalRow:2,approvalSHA256:approval.sha256,reviewEvidenceSHA256:sha('synthetic B only'),bDecision:'B合格',userDecision:'公開OK',approvalMatch:'一致',rights:'自治体確認済・権利OK',precision:'none'};
const hash=sha('synthetic catalogue bytes'),pointsSHA=sha(fixed);
const manifest={schema:'GEO-MUNICIPAL-RELEASE-v1',prototypeOnly:false,catalogVersion:version,catalogSHA256:hash,pointsSHA256:pointsSHA,entries:[entry]};
const makeIndex=(s=site)=>({version,sites:new Map([[s.siteId,s]]),people:new Map([[person,{name:'QA人物'}]])});
function prepare(i=makeIndex(),m=manifest,raw=fixed,config={}){
 const json=JSON.stringify(m);return M.prepareRelease(i,json,raw,{catalogSHA256:hash,manifestSHA256:sha(json),pointsSHA256:pointsSHA,...config},hash,sha);
}
test('fixed master retained byte-for-byte; browser and node hash agree',()=>{
 a.equal(pointsSHA,'a969290c1cf3c0910f8387b99207e0a92a10b739c11988e4cc4d1aa026bb5c9d');a.equal(S.sha256(fixed),pointsSHA);a.equal(p.entries.length,1892);
});
test('synthetic valid manifest: one grey item, no modification to source inputs',()=>{
 const i=makeIndex(),before=JSON.stringify([site,manifest,p]);const d=prepare(i);const g=M.build(i,d.review,d.points,null,new Set([siteId]));
 a.equal(g.size,1);a.equal(g.get(code).sites.length,1);a.equal(g.get(code).sites[0].acquired,true);a.equal(JSON.stringify([site,manifest,p]),before);a.equal(d.review.prototypeOnly,false);
 a.equal(M.build(i,{...d.review},d.points).size,0);a.equal(M.build(i,d.review,{...d.points}).size,0);
});
test('tampered manifest bytes, stale catalog, altered fixed points, draft contract all rejected',()=>{
 for(const f of [()=>prepare(undefined,manifest,fixed,{manifestSHA256:'0'.repeat(64)}),()=>prepare(undefined,{...manifest,catalogVersion:'old'}),()=>prepare(undefined,manifest,fixed+' '),()=>prepare(undefined,{...manifest,prototypeOnly:true}),()=>prepare(undefined,manifest,fixed,{catalogSHA256:'0'.repeat(64)}),()=>prepare(undefined,manifest,fixed,{pointsSHA256:'0'.repeat(64)})])a.throws(f);
});
test('unapproved/stale/duplicate/wrong rights/wrong location or code never becomes a grey pin',()=>{
 for(const e of [{...entry,bDecision:'未審査'},{...entry,userDecision:'未承認'},{...entry,approvalSHA256:'0'.repeat(64)},{...entry,version:'v2'},{...entry,approvalRow:3},{...entry,rights:'保留'},{...entry,codes:['99999']},{...entry,precision:'approximate'}])a.throws(()=>prepare(undefined,{...manifest,entries:[e]}));
 a.throws(()=>prepare(undefined,{...manifest,entries:[entry,entry]}));
 for(const s of [{...site,approval:{...approval,user:'未承認'}},{...site,publicPin:true},{...site,point:[0,0]},{...site,pinReview:{}},{...site,rightsReviewed:false}])a.throws(()=>prepare(makeIndex(s)));
 const i=makeIndex(),d=prepare(i);i.sites.set(siteId,{...site,approval:{...approval,version:'v2'}});a.equal(M.build(i,d.review,d.points).size,0);
});
