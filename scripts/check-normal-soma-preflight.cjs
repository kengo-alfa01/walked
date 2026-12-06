'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),m=require('../docs/c-release/20261206-normal-soma-preflight.json');
const pack=xs=>xs.map(x=>{const v=String(x??'');return v.length+':'+v}).join('␞');
const sites=new Map(m.records.filter(x=>x.kind==='史跡').map(x=>[x.id,x])),src=new Map(m.sources.map(x=>[x.id,x])),keys=new Set();
assert.equal(m.records.length,31);assert.equal(m.directRelations.length,9);
for(const r of m.records){
 assert(r.user==='公開OK'&&r.quality==='品質合格'&&r.handoff==='C候補（別途公開承認）'&&r.sourceMatch==='一致');
 const k=r.kind+'|'+r.id+'|'+r.version;assert(!keys.has(k));keys.add(k);assert(r.sourceIds.every(id=>src.has(id)));
 let body;if(r.kind==='史跡')body=pack([r.master.title,r.master.body,r.master.representative,r.master.codes.join(','),r.master.lat,r.master.lon,r.pin?'公開ピン可':'ピンなし獲得可',r.pin?r.pin.color:'未確定（ピンなし）']);
 else if(r.kind==='経歴'){const h=r.master,relations=m.directRelations.filter(x=>x.historyId===r.id).map(x=>x.personId+'>'+x.historyId+'>'+x.siteId+'>'+sites.get(x.siteId).master.codes.join(',')).sort().join('\n');body=pack([pack([h.name,h.yearText,h.title,h.body,h.start,h.end,h.personId,h.order]),relations]);}
 else body=pack([r.name,r.body]);
 assert.equal(['PUBLIC-v1',k,body].join('␝'),r.packet);
 console.log('PREFLIGHT_RECORD_PASS '+JSON.stringify({row:r.row,engineRow:r.engineRow,kind:r.kind,id:r.id,version:r.version,bodySHA256:sha(r.body),packetSHA256:sha(r.packet)}));
}
assert.equal(m.grave.code,'07209');assert.equal(m.grave.user,'ユーザー公開OK');assert.equal(m.grave.sameMunicipalityNoExtraAward,true);
assert(m.directRelations.every(x=>x.bStatus==='合格'&&x.linkDecision==='関係上対象'&&src.size>0&&x.sourceIds.every(id=>src.has(id))));
console.log('SOMA_INPUT_PASS '+JSON.stringify({records:31,histories:17,sites:12,pins:[...sites.values()].filter(x=>x.pin).length,relatedOnly:[...sites.values()].filter(x=>x.relatedOnly).length,relations:9,excluded:m.excludedHistories.length,sourceCount:m.sources.length,snapshotSHA256:sha(fs.readFileSync('docs/c-release/20261206-normal-soma-preflight.json'))}));
