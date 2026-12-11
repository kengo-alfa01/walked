'use strict';
const fs=require('node:fs'),a=require('node:assert/strict'),{createHash}=require('node:crypto'),p=require('node:path');
const root=p.resolve(__dirname,'..'),read=f=>fs.readFileSync(p.join(root,f),'utf8');
const input=JSON.parse(read('tests/source-link-contract-20261211.json')),raw=read('sengoku/v2/approved-c-20261210-usui-geo-95.json'),sha=s=>createHash('sha256').update(s).digest('hex');
a.equal(sha(raw),input.catalogSHA256);a.equal(input.rows.length,498);a.equal(input.residual.length,37);
const sites=new Map(JSON.parse(raw).sites.map(s=>[s.siteId,s]));
const A=x=>x?[x.sheetRow,x.version,x.sha256,x.sourceId,x.personId??"",x.kind,x.user,x.quality,x.rights,x.sourceMatch,x.handoff]:null;
const signature=s=>{const q=s.pinReview;return [s.publicPin,s.locationReviewed,s.rightsReviewed,s.bStatus,A(s.pinApproval),A(s.approval),s.point,q?.sourceSheetRow,q?.decision,q?.accessStatus,q?.positionEvidenceUrl??null,q?.officialInfoUrl??null,q?.positionSourceIds??null,s.sourceIds??null,s.sourceUrls??null]};
const out={};for(const r of input.rows){const s=sites.get(r.siteId);a.ok(s&&s.publicPin===true&&s.locationReviewed&&s.rightsReviewed&&s.bStatus==='合格'&&s.pinApproval.user==='公開OK'&&s.approval.user==='公開OK'&&s.pinApproval.sheetRow===r.positionRow&&s.pinApproval.version===r.positionVersion&&s.approval.sheetRow===r.bodyRow&&s.approval.version===r.bodyVersion&&r.sourceRefs.length&&!Object.hasOwn(out,r.siteId));out[r.siteId]=[r.role,r.href,r.replace,r.credit,signature(s),r.sourceRefs];}
a.equal(Object.values(out).filter(e=>e[0]==='X').length,487);a.equal(Object.values(out).filter(e=>e[0]==='Y').length,11);
if(process.argv.includes('--emit')){process.stdout.write('const SOURCE_LINKS=Object.freeze('+JSON.stringify(out,null,1)+');\n');process.exit(0)}
const code=read('sengoku-pin-display.js'),generated=JSON.parse('{'+code.split('const SOURCE_LINKS=Object.freeze({')[1].split('\n });')[0].trim().replace(/,$/,'')+'}');a.deepEqual(generated,out);
const legacy=JSON.parse(code.split('const LEGACY_ROLES=Object.freeze(')[1].split(');\n const LICENSE_URL')[0]);
for(const r of input.residual){const s=sites.get(r.siteId);a.ok(s?.publicPin&&s.pinApproval.sheetRow===r.positionRow&&s.pinApproval.version===r.positionVersion&&s.approval.sheetRow===r.bodyRow&&s.approval.version===r.bodyVersion);if(r.mode!=='credit'){const x=legacy[r.siteId];a.ok(x&&x.row===r.auditRow&&x.mode===r.mode&&x.label===r.label&&x.credit===r.credit&&JSON.stringify(x.signature)===JSON.stringify(signature(s)));}}
console.log('SOURCE_CONTRACT_GENERATION_PASS',JSON.stringify({rows:498,X:487,Y:11,residual:37,inputSHA256:sha(read('tests/source-link-contract-20261211.json')),catalogSHA256:sha(raw)}));
