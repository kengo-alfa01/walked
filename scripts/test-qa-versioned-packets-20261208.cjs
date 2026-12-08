'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const q=require('./qa-versioned-packets-20261208.cjs');
function row(kind,id,version,f,deps,verdict,an){
 const x=Array(44).fill(''),key=[kind,id,version].join('|');
 const d=deps.join('\n'),e=['E2E-v1',kind,id,version,q.pack(f),q.pack([d,verdict,'',''])].join('␝');
 Object.assign(x,{5:d,6:e,8:e,9:verdict,12:e,17:key,18:'正本条件合格',19:'相互確認済',20:'依存確認済',21:'管理：共有版の⑥提出停止',32:'TRUE',39:an||''});
 return x;
}
const pub=(k,b)=>['PUBLIC-v1',k,b].join('␝');
const person='test-person',owner='test-owner',sid='test-site',hid='test-history',v='v2',code='12345';
const sf=['site','city','text','','',sid,code,'35.1','135.1','','','','',''];
const sk='史跡|'+sid+'|'+v;
const site=row('史跡',sid,v,sf,[],'公開ピン可',pub(sk,q.pack(['site','text',code,code,'35.1','135.1','公開ピン可','黄'])));
const g=Array(16).fill('');Object.assign(g,{1:person,2:sid,3:v,5:'approximate',8:'35.1',9:'135.1',10:'黄',12:'GEO登録条件合格',13:'【GEO】\n元史跡ID='+sid+'｜人物ID='+owner+'｜版='+v+'\n工程人物ID='+person});
const o=Array(16).fill('');o[5]=person;o[6]=owner;
const rf=Array(14).fill('');Object.assign(rf,{8:person,9:hid,10:sid,12:'本人直接',13:'関係上対象'});
const rk='関係|'+person+'>'+hid+'>'+sid+'|'+v;
const rr=row('関係',person+'>'+hid+'>'+sid,v,rf,[sk],'関係採用');
const hf=Array(16).fill('');Object.assign(hf,{0:'person',1:'year',2:'history',3:'text',10:hid,11:person});
const hk='経歴|'+hid+'|'+v;
const inner=q.pack(['person','year','history','text','','',person,'']);
const h=row('経歴',hid,v,hf,[rk],'公開可',pub(hk,q.pack([inner,[person,hid,sid,code].join('>')])));
const all=new Map([[sk,site],[rk,rr]]);
const a=q.generate(site,all,g,o,new Set());assert.equal(a.meta.engineerSeparate,true);assert.equal(a.publication,false);
const b=q.generate(h,all,null,null,new Set());assert.equal(b.relCount,1);
assert.throws(()=>q.generate(h,all,null,null,new Set([sk])));
assert.throws(()=>q.generate(h,all,null,null,new Set([hk])));
assert.throws(()=>q.generate(site,all,{...g,8:'0'},o,new Set()));
assert.throws(()=>q.generate(site,all,g,{...o,6:person},new Set()));
assert.throws(()=>q.requirePublicationApproval(a,'',false));
assert.throws(()=>q.requirePublicationApproval(a,'stale',true));
assert.throws(()=>q.unpack('9:x'));
assert.deepEqual(q.unpack(q.pack(['あ','😀','', 'a␞b'])),['あ','😀','','a␞b']);
const expected={person,history:hid,site:sid,code,text:'reviewed synthetic text',oldVersion:'v1',version:v,oldE:'no direct acquisition'};
const indirect=row('関係',person+'>'+hid+'>'+sid,v,{...rf,length:14} instanceof Array?rf:rf.map((x,i)=>i===12?'間接関連':i===13?'関係上対象外':x),[sk],'非公開');
const old=pub('経歴|'+hid+'|v1',q.pack([inner,'']));
const block=['【人物別関連史跡・承認対象｜RELATED-20261206-v1】','人物ID='+person,'経歴ID='+hid,'史跡ID='+sid,'自治体='+code,'通常経歴獲得=対象外','表示文='+expected.text].join('\n');
const candidate=pub(hk,q.pack([inner,'']))+'␝RELATED-v1␝'+q.pack([block]);
const projection=q.related(old,block,expected.oldE+'\n'+block,candidate,indirect,expected);
assert.equal(projection.awardDelta,0);assert.equal(projection.publication,false);
assert.throws(()=>q.related(old,block,expected.oldE+'\n'+block,candidate,rr,expected));
assert.throws(()=>q.related(old,block,expected.oldE+'\n'+block+'\n'+block,candidate,indirect,expected));
assert.throws(()=>q.related(old,block+'x',expected.oldE+'\n'+block,candidate,indirect,expected));
assert.throws(()=>q.related(old,block,expected.oldE+'\n'+block,old,indirect,expected));
assert.throws(()=>q.requirePublicationApproval(projection,'',false));
// The release catalogue, ledger, and app files remain byte-for-byte fixed.
// Public release bytes only; no unpublished source rows are committed.
const lock=JSON.parse(fs.readFileSync('docs/release-prep/20261208-ui-pin-priority-allowlist-lock.json','utf8'));
assert.equal(lock.files.length,99);
for(const entry of lock.files){const bytes=fs.readFileSync(entry.path);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),entry.sha256,entry.path);assert.equal(bytes.length,entry.bytes,entry.path)}
console.log('PASS: packet generation, RELATED-v1 isolation, negative gates, all 99 release bytes unchanged');
