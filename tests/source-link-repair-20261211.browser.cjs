'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),p=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright');
const root=p.resolve(__dirname,'..'),origin='http://127.0.0.1:8765';
const base='3ed878d3678a775f95024f7665ed000f08b24716';
const version='v2-approved-c-20261210-usui-geo-95';
const usui='sg2site-a-yoshihiro-usui-20261125',url='https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000134300.html';
const gitFile=path=>execFileSync('git',['show',base+':'+path],{cwd:root,maxBuffer:20*1024*1024});
// Fixed department-approved URLs independently recorded from audit X rows 226,227,228,293,296.
const addedFive=Object.freeze({
 'sg2site-a-shinano-zenkoji':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000298900.html',pos:1720,body:2698,color:'green',point:[138.187714,36.661549],sourceId:'sg2src-a-shinano-zenkoji-20261108',primary:'https://www.zenkoji.jp/about/'},
 'sg2site-a-kai-zenkoji':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000088300.html',pos:1721,body:2647,color:'green',point:[138.592606,35.666664],sourceId:'sg2src-a-kai-zenkoji-20261108',primary:'https://www.kai-zenkoji.or.jp/cultural.html'},
 'sg2site-a-kenshin-kyoto-gosho':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000202000.html',pos:1722,body:2885,color:'yellow',point:[135.762144,35.024098],sourceId:'sg2src-a-kunaicho-gosho-20261108',primary:'https://kyoto-gosho.kunaicho.go.jp/'},
 'sg2site-masayuki-yakata':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000060500.html',pos:2053,body:3519,color:'green',point:[138.317503,36.431643],sourceId:'sg2src-b-location-286-20261108',primary:'https://ueda-kanko.or.jp/spot/yakataato/'},
 'sg2site-sakon-tsubai':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000025400.html',pos:2057,body:3312,color:'yellow',point:[135.714679,34.621325],sourceId:'sg2src-b-rule-new-tsubai-20261108',primary:'https://www.pref.nara.lg.jp/ikasu-nara/bunkashigen/main10517.html',raw:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000025400.html。CODH'}
});
const approvedAdditions={...Object.fromEntries(Object.entries(addedFive).map(([id,e])=>[id,e.url])),[usui]:url};
const json=JSON.parse(gitFile('sengoku/v2/approved-c-20261210-usui-geo-95.json'));
const loadOld=path=>{const context={module:{exports:{}},URL};vm.runInNewContext(gitFile(path).toString('utf8'),context);return context.module.exports};
const old=loadOld('sengoku-pin-display.js'),reg=loadOld('sengoku-pin-approved-v2.js');
const View=require('../sengoku-pin-display.js'),Core=require('../sengoku-v2-core.js');
const structured=new Set([
'sg2site-new9-aso-shrine-20261119','sg2site-new9-sagara-grave-20261119','sg2site-new9-oda-castle-20261119','sg2site-new9-ando-wakimoto-20261119','sg2site-new9-sweep-sagara-hitoyoshi-20261120','sg2site-new9-sweep-oda-tsuchiura-20261120','sg2site-new9-sweep-sogo-toramaru-20261120','sg2site-new9-sweep-matsu-todaiji-20261120','sg2site-new9-tozawa-kojoyama-20261119','sg2site-new9-sweep-aso-mifune-20261120','sg2site-new9-sweep-sagara-minamata-20261120','sg2site-new9-sweep-kikkawa-grave-20261120','sg2site-new9-sweep-ando-hiyama-20261120','sg2site-new9-sweep-ando-minato-20261120','sg2site-new9-sweep-aso-hama-20261120','sg2site-a-murakami-katsurao-20261114','sg2site-new9-sweep-sagara-furufumoto-20261120','sg2site-new9-sweep-yamana-fuse-20261120'
]);
const publicSites=json.sites.filter(x=>x.publicPin===true),hidden=json.sites.filter(x=>x.publicPin===false);
const clone=x=>JSON.parse(JSON.stringify(x));
// This expected contract uses only the fixed previously published approval/display
// records, not the candidate renderer or its allowlist. The one newly visible URL
// is separately fixed by ⑥4937v3, ③577 and ⑤2848. Other audit candidates remain held.
const expected=publicSites.map(s=>{
 const r=structured.has(s.siteId)?reg[s.siteId]:s.pinReview;
 a.ok(r,s.siteId);
 if(structured.has(s.siteId)){a.equal(r.positionSourceSheetRow,s.pinReview.sourceSheetRow);a.equal(JSON.stringify(r.expectedPoint),JSON.stringify(s.point));}
 const before=[r.officialInfoUrl,...(r.attributions||[]).map(x=>x.url)].filter(Boolean);
 const labels=(r.attributions||[]).map(x=>x.label);
 const newHref=approvedAdditions[s.siteId]||null;
 const hrefs=[...new Set(before.concat(newHref?[newHref]:[]))];
 return {id:s.siteId,structured:structured.has(s.siteId),before,hrefs,labels,position:addedFive[s.siteId]?.url||s.pinReview.positionEvidenceUrl||null,newHref,approvalRow:s.pinApproval.sheetRow,approvalVersion:s.pinApproval.version,color:r.accessStatus,notice:structured.has(s.siteId)?r.notice:s.pinReview.restriction,body:structured.has(s.siteId)?r.historyText:s.description};
});
class Node{
 constructor(tag,text=''){this.tag=tag;this.own=text;this.children=[];}
 set textContent(s){this.own=String(s);this.children=[];}
 get textContent(){return this.own+this.children.map(n=>n.textContent).join('');}
 append(...nodes){this.children.push(...nodes);}
 find(tag){return this.children.filter(n=>n.tag===tag).concat(...this.children.map(n=>n.find(tag)));}
}
const doc={createElement:t=>new Node(t),createTextNode:t=>new Node('#text',t)};
const links=n=>n.find('a').map(x=>x.href);
test('Fixed prior 554-pin href contract, exact new additions, duplicate rejection and hidden exclusion',()=>{
 a.equal(publicSites.length,554);a.equal(hidden.length,52);a.equal(structured.size,18);a.equal(Object.keys(reg).length,18);
 const counts={already:0,missing:0,noUrl:0,duplicates:0,added:0,withheld:0};
 for(let i=0;i<publicSites.length;i++){
  const s=publicSites[i],e=expected[i],before=old.makePopup(s,Core,doc,reg),after=View.makePopup(s,Core,doc,reg);
  a.equal(!!old.approvedDisplay(s,reg),e.structured,s.siteId);
  a.deepEqual(links(before),e.before,s.siteId+' baseline');
  a.deepEqual(links(after),e.hrefs,s.siteId+' exact candidate');
  a.equal(new Set(links(after)).size,links(after).length);
  for(const label of e.labels)a.ok(after.textContent.includes(label),s.siteId+' credit label');
  a.ok(after.textContent.includes(e.body)&&(!e.notice||after.textContent.includes(e.notice)),s.siteId+' content');
  a.equal(View.statusFor(s,reg),old.statusFor(s,reg),s.siteId+' access');
  if(new Set(e.before).size!==e.before.length)counts.duplicates++;
  if(!e.position)counts.noUrl++;else if(e.before.includes(e.position))counts.already++;else counts.missing++;
  if(e.position&&!e.before.includes(e.position)&&e.hrefs.includes(e.position))counts.added++;
  if(e.position&&!e.hrefs.includes(e.position))counts.withheld++;
 }
 a.deepEqual([counts.already,counts.missing,counts.noUrl,counts.added,counts.withheld],[232,321,1,6,315]);
 a.ok(counts.duplicates>0);
 a.ok(hidden.every(s=>View.positionEvidence(s)===null));
 a.equal(Object.keys(addedFive).length,5);
 for(const [id,e] of Object.entries(addedFive)){
  const s=publicSites.find(x=>x.siteId===id);a.ok(s);a.deepEqual([s.pinApproval.sheetRow,s.pinApproval.version,s.approval.sheetRow,s.approval.version,s.pinReview.accessStatus],[e.pos,'v2',e.body,'v3',e.color]);a.deepEqual(s.point,e.point);a.equal(s.pinReview.positionEvidenceUrl,e.raw||e.url);a.ok(s.sourceIds.includes(e.sourceId)&&s.pinReview.positionSourceIds.includes(e.sourceId)&&s.sourceUrls.includes(e.primary));a.equal(View.positionEvidence(s),e.url);
  const node=View.makePopup(s,Core,doc,reg);a.ok(['日本歴史地名大系','施設・地点項目データセット','CODH','CC BY 4.0','10.20676/00000456'].every(v=>node.textContent.includes(v)),id+' required CODH credit');
  a.equal(links(node).filter(x=>x===e.url).length,1);if(e.raw)a.ok(!links(node).includes(e.raw));
 }
 console.log('CONNECTED5_CONTRACT_PASS 5 exact canonical links; positions/body approvals/credit preserved');
 console.log('SOURCE_LINK_FIXED_CONTRACT_PASS',JSON.stringify({...counts,public:554,hidden:52,structured:18,legacy:536}));
});
test('Version-bound link and strict HTTPS reject injection, missing approval, unapproved and private positions',()=>{
 const s=publicSites.find(x=>x.siteId===usui);a.equal(View.positionEvidence(s),url);
 const badUrls=['javascript:alert(1)','data:text/html,hello','http://geoshape.ex.nii.ac.jp/','//geoshape.ex.nii.ac.jp/','https://user:password@geoshape.ex.nii.ac.jp/','https://@geoshape.ex.nii.ac.jp/','https:///geoshape.ex.nii.ac.jp/','https://%67eoshape.ex.nii.ac.jp/','https://127.0.0.1/','https://[::1]/','https://localhost/','https://host.internal/','https://host.local/','https://host.lan/','https://host.test/','https://geoshape.ex.nii.ac.jp:444/','https://geoshape.ex.nii.ac.jp/%0a','https://geoshape.ex.nii.ac.jp/ bad','https://geoshape.ex.nii.ac.jp\\evil'];
 for(const v of badUrls)a.equal(View.safeUrl(v),false,v);
 a.equal(View.safeUrl(url),true);
 const changes=[x=>x.siteId='unknown',x=>x.publicPin=false,x=>x.rightsReviewed=false,x=>x.locationReviewed=false,x=>x.bStatus='保留',x=>x.pinApproval=null,x=>x.pinApproval.user='未承認',x=>x.pinApproval.quality='未確認',x=>x.pinApproval.rights='権利保留',x=>x.pinApproval.sourceMatch='不一致',x=>x.pinApproval.sheetRow++,x=>x.pinApproval.version='v4',x=>x.pinApproval.sha256='0'.repeat(64),x=>x.pinApproval.personId='other',x=>x.pinReview.sourceSheetRow++,x=>x.pinReview.decision='保留',x=>x.pinReview.positionEvidenceUrl='https://example.com/unapproved',x=>x.pinReview.positionSourceIds=[],x=>x.point[0]+=0.001,x=>x.sourceIds=[],x=>x.sourceUrls=[]];
 for(const mutate of changes){const x=clone(s);mutate(x);a.equal(View.positionEvidence(x),null);}
 // Same common implementation is used after both structured and legacy
 // renderers. A synthetic structured fixture is deliberately not published.
 const r={siteId:s.siteId,expectedPoint:s.point.slice(),positionSourceSheetRow:577,accessStatus:'yellow',historyText:s.description,notice:s.pinReview.restriction,checkedAt:s.pinReview.checkedAt,officialInfoUrl:url,attributions:[{label:'試験用の同一リンク',url}],approval:{sourceId:s.siteId,kind:'史跡',user:'公開OK',quality:'品質合格',bReview:'B合格',sourceMatch:'一致',rights:'地点確認済・権利OK',version:'v2',sheetRow:4937}};
 a.ok(View.approvedDisplay(s,{[usui]:r}));const n=View.makePopup(s,Core,doc,{[usui]:r});
 a.deepEqual(links(n),[url]);a.ok(n.textContent.includes('個別位置根拠：')&&n.textContent.includes('試験用の同一リンク'));
 // A safe-looking unapproved URL is not inferred from the data.
 const unknown=clone(s);unknown.pinReview.positionEvidenceUrl='https://example.com/unapproved';unknown.sourceUrls.push(unknown.pinReview.positionEvidenceUrl);
 a.ok(!links(View.makePopup(unknown,Core,doc,reg)).includes(unknown.pinReview.positionEvidenceUrl));
 console.log('SOURCE_LINK_REJECTION_PASS',JSON.stringify({badUrls:badUrls.length,approvalMutations:changes.length,structuredFixture:true,unapprovedUrl:true}));
 const rejected=[x=>x.approval=null,x=>x.approval.sheetRow++,x=>x.approval.version='v4',x=>x.approval.sha256='0'.repeat(64),x=>x.approval.personId='other',x=>x.approval.user='未承認',x=>x.approval.quality='未確認',x=>x.approval.rights='権利保留',x=>x.approval.sourceMatch='不一致',x=>x.pinApproval.sheetRow++,x=>x.pinApproval.sha256='0'.repeat(64),x=>x.pinReview.accessStatus='red',x=>x.pinReview.sourceSheetRow++,x=>x.pinReview.positionEvidenceUrl+='?unapproved=1',x=>x.sourceUrls=[],x=>x.sourceIds=[],x=>x.pinReview.positionSourceIds=[],x=>x.publicPin=false,x=>x.point[0]+=0.0001];
 for(const [id,e] of Object.entries(addedFive)){
  const s=publicSites.find(x=>x.siteId===id);
  for(const mutate of rejected){const bad=clone(s);mutate(bad);a.equal(View.positionEvidence(bad),null,id);}
  if(e.raw){const bad=clone(s);bad.pinReview.positionEvidenceUrl=e.url;a.equal(View.positionEvidence(bad),null,'raw evidence mutation must fail even though canonical href is fixed');}
 }
 console.log('CONNECTED5_REJECTION_PASS '+(5*rejected.length+1)+' negative mutations');
});
for(const [label,engine,opts] of [['PC',chromium,{viewport:{width:1332,height:717}}],['iPhone',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]])test('All 554 actual detail DOM hrefs '+label,{timeout:300000},async()=>{
 const browser=await engine.launch({headless:true}),ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const f of ['municipalities.topojson','prefectures.topojson'])await page.route('**/'+f,r=>r.fulfill({path:p.join(root,'.qa-assets',f),contentType:'application/json'}));
 await page.route('**/topojson-client@3/dist/topojson-client.min.js',r=>r.fulfill({path:p.join(root,'.qa-assets/topojson-client.min.js'),contentType:'application/javascript'}));
 for(const f of ['leaflet.js','leaflet.css'])await page.route('**/leaflet@1.9.4/dist/'+f,r=>r.fulfill({path:p.join(root,'node_modules/leaflet/dist',f),contentType:f.endsWith('.css')?'text/css':'application/javascript'}));
 await page.route('https://cyberjapandata.gsi.go.jp/**',r=>r.abort());await page.route('https://geoshape.ex.nii.ac.jp/**',r=>r.abort());
 await page.addInitScript(()=>{localStorage.setItem('walked_municipal_v2',JSON.stringify({'13209':{first:'2020-01-01',last:'2020-01-01',source:'QA-only'}}));localStorage.setItem('walked_home_base_v1',JSON.stringify('13209'));});
 try{
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(v=>sengokuV2Catalog?.version===v&&municipalRepData&&state.prefFeatures.length===47&&window.regionEncyclopedia?.previewArea('13209').status==='open',version,{timeout:60000});
  await page.locator('[data-collection-mode="sengoku"]').click();
  await page.waitForFunction(()=>sengokuPins.getLayers().length===554&&municipalRepUI.markers.length===46);
  const result=await page.evaluate(({expected,addedFive})=>{
   const before=JSON.stringify({...currentBackup(),createdAt:null}),failure=[],seen=new Set();let linksChecked=0,structured=0,legacy=0,missing=0,noUrl=0,positionVisible=0,role=0;
   const check=(ok,message)=>{if(!ok)failure.push(message);};
   for(const e of expected){
    const s=sengokuV2Catalog.sites.get(e.id);if(!s){failure.push(e.id+' missing');continue;}
    seen.add(e.id);const opened=sitePinSheet.open(s),sheet=document.querySelector('#sengokuPinSheet'),anchors=[...sheet.querySelectorAll('a[href]')],hrefs=anchors.map(a=>a.getAttribute('href')),t=sheet.textContent;
    check(opened&&!sheet.hidden&&sitePinSheet.activeSiteId===e.id,e.id+' open');
    check(JSON.stringify(hrefs)===JSON.stringify(e.hrefs),e.id+' href set/order '+JSON.stringify({want:e.hrefs.length,got:hrefs.length}));
    check(new Set(hrefs).size===hrefs.length,e.id+' duplicate');
    check(s.pinApproval.sheetRow===e.approvalRow&&s.pinApproval.version===e.approvalVersion,e.id+' version');
    check(SengokuPinDisplay.statusFor(s,SengokuPinApprovedV2)===e.color,e.id+' color');
    check(t.includes(e.body)&&(!e.notice||t.includes(e.notice))&&e.labels.every(l=>t.includes(l)),e.id+' approved text/credit');
    check(!!SengokuPinDisplay.approvedDisplay(s,SengokuPinApprovedV2)===e.structured,e.id+' path');if(e.structured)structured++;else legacy++;
    for(const a of anchors){
     // Bring each real link into the scrollable sheet and check usable rendered
     // geometry + safe link attributes; never navigate to external source sites.
     a.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
     const r=a.getBoundingClientRect(),style=getComputedStyle(a),sc=sheet.querySelector('.sps-scroll').getBoundingClientRect();
     const intersection=Math.min(r.bottom,sc.bottom,innerHeight)-Math.max(r.top,sc.top,0);
     check(r.width>0&&r.height>0&&intersection>0&&style.display!=='none'&&style.visibility==='visible'&&style.pointerEvents!=='none'&&a.target==='_blank'&&a.rel.split(/\s+/).includes('noopener')&&a.rel.split(/\s+/).includes('noreferrer'),e.id+' inaccessible link');
     linksChecked++;
    }
    if(!e.position)noUrl++;else if(hrefs.includes(e.position))positionVisible++;else missing++;
    if(e.newHref){const p=sheet.querySelector('.sengoku-pin-position-evidence');check(p?.querySelector('a')?.getAttribute('href')===e.newHref&&p.textContent.includes('個別位置根拠'),e.id+' role');role++;if(addedFive[e.id]){const f=addedFive[e.id];check(s.pinApproval.sheetRow===f.pos&&s.pinApproval.version==='v2'&&s.approval.sheetRow===f.body&&s.approval.version==='v3'&&s.pinReview.accessStatus===f.color&&JSON.stringify(s.point)===JSON.stringify(f.point),e.id+' position/body binding');check(['日本歴史地名大系','施設・地点項目データセット','CODH','CC BY 4.0','10.20676/00000456'].every(v=>t.includes(v)),e.id+' required CODH credit');check(hrefs.includes(f.primary)&&(!f.raw||!hrefs.includes(f.raw)),e.id+' primary/raw URL');}}
    else check(!sheet.querySelector('.sengoku-pin-position-evidence'),e.id+' unapproved role added');
    sitePinSheet.close();
   }
   const hidden=[...sengokuV2Catalog.sites.values()].filter(s=>!s.publicPin);
   check(hidden.length===52&&hidden.every(s=>SengokuPinDisplay.positionEvidence(s)===null),'nonpublic position exclusion');
   check(before===JSON.stringify({...currentBackup(),createdAt:null}),'storage changed');
   return {seen:seen.size,linksChecked,structured,legacy,positionVisible,missing,noUrl,role,hidden:hidden.length,failures:failure.slice(0,25),failureCount:failure.length};
  },{expected,addedFive});
  console.log('SOURCE_LINK_REAL_DOM_RESULT',JSON.stringify({label,...result}));
  a.equal(result.failureCount,0,JSON.stringify(result.failures));
  a.deepEqual([result.seen,result.structured,result.legacy,result.positionVisible,result.missing,result.noUrl,result.role,result.hidden],[554,18,536,238,315,1,6,52]);
  // Old regional mode only: representative existing article rendering regression,
  // not a new article-by-article rights or approval audit.
  await page.locator('[data-collection-mode="regional"]').click();
  const regional=await page.evaluate(()=>{
   const before=JSON.stringify({...currentBackup(),createdAt:null}),v=regionEncyclopedia.previewArea('13209');
   if(v.status!=='open'||!v.items.length)return {ok:false,reason:'no visited article'};
   const item=v.items[0],opened=regionEncyclopedia.openItem('13209',item.id),d=document.querySelector('#regionalDialog');
   const links=[...d.querySelectorAll('a[href]')].map(a=>({href:a.getAttribute('href'),label:a.textContent,rel:a.rel,target:a.target}));
   const ok=opened&&d.open&&d.textContent.includes(item.name)&&d.textContent.includes('出典')&&links.length>0&&links.every(a=>a.href.startsWith('https://')&&a.label&&a.target==='_blank'&&a.rel.includes('noopener'));
   d.close();return {ok,links:links.length,storage:before===JSON.stringify({...currentBackup(),createdAt:null})};
  });
  a.ok(regional.ok&&regional.storage,JSON.stringify(regional));a.deepEqual(errors,[]);
  console.log('SOURCE_LINK_REAL_DOM_PASS',JSON.stringify({label,public:554,hidden:52,links:result.linksChecked,positionVisible:238,withheld:315,regionalRegression:regional}));
 }finally{await browser.close();}
});
