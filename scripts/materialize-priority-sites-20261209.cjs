'use strict';
// Finite isolated materializer; private approval input only. No publication action.
function need(v,m){if(!v)throw Error(m)}

function equal(a,b){return JSON.stringify(a)===JSON.stringify(b)}

function copy(x){return JSON.parse(JSON.stringify(x))}

function one(s,a,b){need(s.split(a).length===2,"anchor mismatch: "+a.slice(0,60));return s.replace(a,b)}

function utf8(s){const b=[];for(const c of s){const n=c.codePointAt(0);if(n<128)b.push(n);else if(n<2048)b.push(192|n>>6,128|n&63);else if(n<65536)b.push(224|n>>12,128|n>>6&63,128|n&63);else b.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|n&63)}return b}

function gitBlob(s){let raw=utf8(s),b=utf8("blob "+raw.length+"\0").concat(raw),n=b.length*8;b.push(128);while(b.length%64!==56)b.push(0);for(let i=7;i>=0;i--)b.push(Math.floor(n/2**(i*8))&255);let h=[0x67452301,0xefcdab89,0x98badcfe,0x10325476,0xc3d2e1f0];const rol=(x,n)=>(x<<n)|(x>>>(32-n));const w=new Int32Array(80);for(let o=0;o<b.length;o+=64){for(let j=0;j<16;j++){let k=o+j*4;w[j]=b[k]<<24|b[k+1]<<16|b[k+2]<<8|b[k+3]}for(let j=16;j<80;j++)w[j]=rol(w[j-3]^w[j-8]^w[j-14]^w[j-16],1);let[a,c,d,e,f]=h;for(let j=0;j<80;j++){let g=j<20?(c&d)|(~c&e):j<40?c^d^e:j<60?(c&d)|(c&e)|(d&e):c^d^e,k=j<20?0x5a827999:j<40?0x6ed9eba1:j<60?0x8f1bbcdc:0xca62c1d6,t=(rol(a,5)+g+f+k+w[j])|0;f=e;e=d;d=rol(c,30);c=a;a=t}h=h.map((v,i)=>(v+[a,c,d,e,f][i])|0)}return h.map(v=>(v>>>0).toString(16).padStart(8,"0")).join("")}

function csv(table){return table.map(row=>row.map(v=>{let s=String(v??"");if(/^[=+\-@]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(",")).join("\n")+"\n"}

function ledger(doc,path,raw){const items=[],seen=new Set();const add=(k,id,name,a,owners,pin)=>{need(a?.user==="公開OK"&&a.sourceMatch==="一致"&&a.sheetRow&&a.version&&a.sha256,"ledger approval missing");const key=k+"|"+id;need(!seen.has(key),"ledger duplicate");seen.add(key);items.push([k,id,name,a.sheetRow,a.version,a.sha256,(Array.isArray(owners)?owners:[owners]).filter(Boolean).join(";"),pin?1:0,doc.version])};for(const p of doc.people){add("人物紹介",p.personId,p.name,p.introduction.approval,p.personId,false);if(p.story)add("完成版ストーリー",p.personId,p.name,p.story.approval,p.personId,false)}for(const h of doc.histories)add("経歴",h.historyId,h.title,h.approval,h.personId,false);for(const s of doc.sites)add("史跡",s.siteId,s.name,s.approval,s.personIds,s.publicPin);return{rows:items,records:csv([["kind","content_id","name","approval_row","approval_version","approval_sha256","person_ids","public_pin","release_version"],...items]),status:csv([["release_version","source_path","source_blob_sha","people","histories","sites","published_pins","ledger_rows"],[doc.version,path,gitBlob(raw),doc.people.length,doc.histories.length,doc.sites.length,doc.sites.filter(s=>s.publicPin).length,items.length]])}}

function build(baseFiles,input,sha){
 const oldVersion="v2-approved-c-20261207-rights-recovery-95",oldPath="sengoku/v2/approved-c-20261207-rights-recovery-95.json",oldHash="f1beeb8e4ffa65f1e4fa484de037b99bc4b4bef893476ae1e793da3cf1e8ddce";
 const configs={shigisan:{id:"sg2site-a-junkei-shigisan-20261112",row:4925,v:"v5",oldRow:3575,oldV:"v3",owner:"sg-master-1337",code:"29342",siteRow:378,day:"2026-12-08",color:"red",relations:4,persons:2,version:"v2-approved-c-20261209-shigisan-red-95"},usui:{id:"sg2site-a-yoshihiro-usui-20261125",row:4937,v:"v3",oldRow:4513,oldV:"v1",owner:"sg-17496a5d9dfa",code:"12212",siteRow:577,day:"2026-12-07",color:"yellow",relations:1,persons:1,version:"v2-approved-c-20261209-usui-geo-95"}};
 const cfg=configs[input.mode];need(cfg&&input.publicationAuthorized===false&&input.approvalRow===cfg.row&&input.version===cfg.v,"finite lot identity");
 const baseLock=JSON.parse(baseFiles.lock);need(sha(baseFiles.lock)==="48cc55162625c8ba2b5c81b31dc84ac0952353051304705950203f6f4328b901","baseline allowlist digest");for(const [key,path] of Object.entries({catalog:oldPath,core:"sengoku-v2-core.js",index:"index.html",rep:"data/municipal-representative-release.json",records:"data/c-release/records.csv",status:"data/c-release/status.csv"})){const f=baseLock.files.find(x=>x.path===path);need(f&&f.sha256===sha(baseFiles[key])&&f.bytes===utf8(baseFiles[key]).length,"baseline file mismatch "+path)}
 const base=JSON.parse(baseFiles.catalog);need(base.version===oldVersion&&sha(JSON.stringify(base))===oldHash&&gitBlob(baseFiles.catalog)==="d57b7573771b4692abfc0f60bb13c5bb8e8c5110","baseline catalog");
 const doc=copy(base),s=doc.sites.find(x=>x.siteId===cfg.id),a=input.approval,E=input.E,N=input.N;need(s&&s.approval.sheetRow===cfg.oldRow&&s.approval.version===cfg.oldV&&s.pinApproval.sheetRow===cfg.oldRow&&s.personIds.length===cfg.persons&&equal(s.approvedPersonIds,[cfg.owner])&&equal(s.pinPersonIds,[cfg.owner])&&equal(s.municipalityCodes,[cfg.code])&&s.pinReview.accessStatus===cfg.color&&doc.relations.filter(x=>x.siteId===cfg.id).length===cfg.relations,"baseline scope");
 need(a?.sheetRow===cfg.row&&a.version===cfg.v&&a.kind==="史跡"&&a.personId===cfg.owner&&a.sourceId===cfg.id&&a.user==="公開OK"&&a.handoff==="C候補（別途公開承認）"&&a.quality==="品質合格"&&a.rights==="地点確認済・権利OK"&&a.sourceMatch==="一致"&&a.sha256===sha(s.description)&&input.name===s.name&&input.body===s.description,"formal approval mismatch");
 need(typeof E==="string"&&E.includes(cfg.code)&&sha(E)===input.ESHA256&&sha(N)===input.NSHA256&&equal(N.split("\n").filter(Boolean),input.sourceIds)&&input.sourceUrls.length===input.sourceIds.length&&input.sourceUrls.every(u=>/^https:\/\//.test(u)&&!u.includes("mapfan.com")),"approved E/N/source mismatch");
 let m;
 if(input.mode==="shigisan"){m=/位置WGS84=([+-]?\d+(?:\.\d+)?),([+-]?\d+(?:\.\d+)?)、見学信号色=赤/.exec(E);need(m&&Number(m[1])===s.point[1]&&Number(m[2])===s.point[0]&&E.includes("園路未整備の石積みは見学できません")&&equal(input.sourceIds,s.sourceIds)&&equal(input.sourceUrls,s.sourceUrls),"red safety/position/source contract");}
 else{m=/緯度=([+-]?\d+(?:\.\d+)?)｜経度=([+-]?\d+(?:\.\d+)?)｜見学色=黄/.exec(E);need(m&&Number(m[1])===s.point[1]&&Number(m[2])===s.point[0]&&E.includes("元史跡ID="+cfg.id+"｜人物ID="+cfg.owner+"｜版=v3")&&E.includes("工程人物ID=sg-334f0ad961e2")&&E.includes("精度区分=approximate｜位置種別=歴史地名参照点｜形状=おにぎり三角")&&E.includes("CC BY 4.0")&&input.sourceIds.includes("sg2src-a-kagekatsu-pos-1473-20261201")&&s.sourceIds.every(id=>input.sourceIds.includes(id)),"Usui GEO contract");}
 const saved=copy(s);s.approval=copy(a);s.pinApproval=copy(a);s.sourceIds=[...input.sourceIds];s.sourceUrls=[...input.sourceUrls];s.pinReview={...s.pinReview,checkedAt:cfg.day,approvedE:E,restriction:E.split("【見学上の注意】")[1]||E.split("【見学・利用上の注意】")[1]?.split("\n\n【GEO")[0]||""};need(s.pinReview.restriction,"restriction missing");
 if(s.pinOwnerEvidence)s.pinOwnerEvidence={...s.pinOwnerEvidence,approvalRow:cfg.row};
 if(input.mode==="usui"){s.pinReview.locationKind="歴史地名参照点";s.pinReview.positionSourceIds=["sg2src-a-kagekatsu-pos-1473-20261201"];}
 if(input.mode==="shigisan")s.pinReview.attributions=[{label:"『日本歴史地名大系』施設・地点項目データセット（CODH作成）doi:10.20676/00000456、CC BY 4.0",url:s.pinReview.positionEvidenceUrl},{label:"CC BY 4.0 利用条件",url:"https://creativecommons.org/licenses/by/4.0/"}];
 need(equal(saved.point,s.point)&&equal(saved.personIds,s.personIds)&&equal(saved.approvedPersonIds,s.approvedPersonIds)&&equal(saved.pinPersonIds,s.pinPersonIds)&&equal(saved.municipalityCodes,s.municipalityCodes)&&saved.description===s.description&&saved.pinReview.accessStatus===s.pinReview.accessStatus,"old scope changed");
 doc.version=cfg.version;need(equal(doc.people,base.people)&&equal(doc.histories,base.histories)&&equal(doc.relations,base.relations)&&equal(doc.municipalityAwards,base.municipalityAwards)&&doc.sites.filter((v,i)=>!equal(v,base.sites[i])).length===1,"non-target content modified");
 const catalogSHA=sha(JSON.stringify(doc)),catalog=JSON.stringify(doc,null,2)+"\n";
 const newPath="sengoku/v2/approved-"+cfg.version.slice("v2-approved-".length)+".json";
 const finiteMeta={ [cfg.id]:[cfg.row,cfg.siteRow,s.point[0],s.point[1],cfg.color,cfg.day,cfg.v] };
 let core=baseFiles.core;
 core=one(core,"  const isSomaVersion=v=>v===NORMAL_SOMA_VERSION||v===RIGHTS_VERSION;",`  const FINITE_PRIORITY_VERSION=${JSON.stringify(cfg.version)};\n  const isRightsVersion=v=>v===RIGHTS_VERSION||v===FINITE_PRIORITY_VERSION;\n  const isSomaVersion=v=>v===NORMAL_SOMA_VERSION||isRightsVersion(v);`);
 core=core.replaceAll("doc.version===RIGHTS_VERSION","isRightsVersion(doc.version)");
 const anchor='?Object.freeze({"sg2site-a-ujiteru-hachioji-20261113":';
 core=one(core,anchor,`?Object.freeze({...(doc.version===FINITE_PRIORITY_VERSION?${JSON.stringify(finiteMeta)}:{}),"sg2site-a-ujiteru-hachioji-20261113":`);
 const guard="      uniqueApproval(s.approval);";
 core=one(core,guard,`      if(doc.version===FINITE_PRIORITY_VERSION&&s.siteId===${JSON.stringify(cfg.id)})check(sha256(JSON.stringify(s))===${JSON.stringify(sha(JSON.stringify(s)))},'優先ロット固定史跡・承認不一致');\n`+guard);
 const re=/const geoPrecisionManifest=(\{[^\n]+\});/,me=re.exec(baseFiles.index);need(me,"GEO manifest anchor");
 const geo=JSON.parse(me[1]);geo.catalogVersion=doc.version;geo.catalogSHA256=catalogSHA;
 if(input.mode==="usui"){need(/^[a-f0-9]{64}$/.test(input.reviewSHA256),"missing independent GEO review evidence");geo.entries.push({siteId:cfg.id,classification:"approximate",positionType:"歴史地名参照点",bDecision:"B合格",userDecision:"公開OK",approvalRow:cfg.row,approvalVersion:cfg.v,approvalSHA256:a.sha256,positionReviewRow:cfg.siteRow,point:s.point,reviewEvidenceSHA256:input.reviewSHA256});}
 const rep=JSON.parse(baseFiles.rep);rep.catalogVersion=doc.version;rep.catalogSHA256=catalogSHA;const repText=JSON.stringify(rep,null,2)+"\n";
 let index=baseFiles.index.replace(re,"const geoPrecisionManifest="+JSON.stringify(geo)+";");
 index=index.replace(/const geoPrecisionManifestSHA="[a-f0-9]{64}";/,"const geoPrecisionManifestSHA="+JSON.stringify(sha(JSON.stringify(geo)))+";");
 index=index.replace(/const municipalRepRelease=(\{[^\n]+\});/,(m,p)=>{const r=JSON.parse(p);r.catalogSHA256=catalogSHA;r.manifestSHA256=sha(repText);return"const municipalRepRelease="+JSON.stringify(r)+";"});
 index=one(index,"fetch('./"+oldPath+"'","fetch('./"+newPath+"'");
 index=one(index,'doc.version!=="'+oldVersion+'"||PublicationRuntime.sha256(JSON.stringify(doc))!=="'+oldHash+'"','doc.version!=="'+doc.version+'"||PublicationRuntime.sha256(JSON.stringify(doc))!=="'+catalogSHA+'"');
 index=one(index,"sengoku-v2-core.js?v=rights20261207-1","sengoku-v2-core.js?v="+input.mode+"20261209-1");
 const oldLedger=ledger(base,oldPath,baseFiles.catalog);need(oldLedger.records===baseFiles.records&&oldLedger.status===baseFiles.status,"baseline ledger differs from actual exporter");
 const l=ledger(doc,newPath,catalog);need(l.rows.length===2495&&l.rows.filter((v,i)=>!equal(v.slice(0,8),oldLedger.rows[i].slice(0,8))).length===1,"unexpected ledger diff");
 const files={[newPath]:catalog,"sengoku-v2-core.js":core,"index.html":index,"data/municipal-representative-release.json":repText,"data/c-release/records.csv":l.records,"data/c-release/status.csv":l.status};
 const lock=JSON.parse(baseFiles.lock);need(lock.files.length===99&&lock.excluded.length===21,"base allowlist");
 const entries=lock.files.map(x=>{const path=x.path===oldPath?newPath:x.path;const t=files[path];return t===undefined?copy(x):{path,sha256:sha(t),bytes:utf8(t).length}}).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const manifest={schema:"SENGOKU-PRIORITY-SITE-20261209-v1",lot:input.mode,approvalRow:cfg.row,version:cfg.v,baseMain:"afc67fa68a3dbd41c5438ada7c17b25856bfe323",catalogVersion:doc.version,catalogSHA256:catalogSHA,catalogBlob:gitBlob(catalog),changedPaths:Object.keys(files).sort(),files:entries,excluded:[...lock.excluded,oldPath].sort(),required:lock.required,publicationAuthorized:false};
 need(entries.length===99&&new Set(entries.map(x=>x.path)).size===99&&manifest.excluded.length===22&&!entries.some(x=>manifest.excluded.includes(x.path)),"candidate allowlist scope");
 return{files,doc,geo,rep,manifest,newPath,catalogSHA,site:s,ledger:l};
}
module.exports={build,ledger,gitBlob};
