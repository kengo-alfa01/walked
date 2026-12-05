"use strict";
const assert=require("node:assert/strict"),{test}=require("node:test"),crypto=require("node:crypto");
const G=require("./precision-runtime.js"),sha=s=>crypto.createHash("sha256").update(s).digest("hex");
function setup(){
 const id="TEST-ONLY",p=[139,35],s={siteId:id,publicPin:true,point:p,locationReviewed:true,rightsReviewed:true,bStatus:"合格",pinApproval:{user:"公開OK",quality:"品質合格",sourceMatch:"一致",kind:"史跡",sourceId:id,rights:"地点確認済・権利OK",sheetRow:2,version:"TEST",sha256:"a".repeat(64)},pinReview:{decision:"可",accessStatus:"green",sourceSheetRow:2}};
 const e={siteId:id,classification:"approximate",bDecision:"B合格",userDecision:"公開OK",approvalRow:2,approvalVersion:"TEST",approvalSHA256:"a".repeat(64),positionReviewRow:2,point:p.slice(),reviewEvidenceSHA256:"b".repeat(64)};
 const c={version:"TEST",sites:new Map([[id,s]])};const m={schema:"GEO-PRECISION-RELEASE-v1",catalogVersion:"TEST",catalogSHA256:"c".repeat(64),entries:[e]};
 return {s,e,c,m};
}
const build=x=>G.buildRegistry(x.c,x.m,"c".repeat(64),sha(JSON.stringify(x.m)),sha);
test("approved approximate and confirmed classification",()=>{let x=setup();assert.equal(G.classify(x.s,build(x)),"approximate");x.e.classification="confirmed";assert.equal(G.classify(x.s,build(x)),"confirmed")});
test("empty manifest keeps legacy",()=>{let x=setup();x.m.entries=[];assert.equal(G.classify(x.s,build(x)),"legacy")});
test("no pin is none",()=>{let x=setup();x.s.publicPin=false;assert.equal(G.classify(x.s,new Map()),"none")});
for(const [n,f] of [["wrong site",x=>x.e.siteId="OTHER"],["unapproved",x=>x.s.pinApproval.user="保留"],["wrong version",x=>x.e.approvalVersion="old"],["wrong SHA",x=>x.e.approvalSHA256="d".repeat(64)],["wrong point",x=>x.e.point=[139.1,35]],["wrong B row",x=>x.e.positionReviewRow=3],["wrong approval row",x=>x.e.approvalRow=3],["wrong catalogue",x=>x.m.catalogVersion="OLD"],["duplicate",x=>x.m.entries.push(x.e)],["missing review hash",x=>delete x.e.reviewEvidenceSHA256],["rights unverified",x=>x.s.rightsReviewed=false]]){
 test(n+" rejected",()=>{const x=setup();f(x);assert.throws(()=>build(x))});
}
test("wrong manifest digest rejected",()=>{let x=setup();assert.throws(()=>G.buildRegistry(x.c,x.m,"c".repeat(64),"d".repeat(64),sha))});
test("new point cannot inherit old classification",()=>{let x=setup(),r=build(x);x.s.point=[139.1,35];assert.equal(G.classify(x.s,r),"legacy")});
