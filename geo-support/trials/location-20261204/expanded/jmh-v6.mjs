import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {normalize} from '@geolonia/normalize-japanese-addresses';
const base='https://raw.githubusercontent.com/kazuki-netizen/jp-municipal-heritage/2303e533b4bf96d6e26d0fed7d68849e12c4be7d/data/';
const cases=[
{row:324,pref:'fukuoka',id:'JMH-402176-0009',name:'高橋紹運首塚伝承地',prefix:'福岡県',detailed:'福岡県筑紫野市二日市北2丁目14番1号',area:'福岡県筑紫野市二日市北2丁目'},
{row:326,pref:'saitama',id:'JMH-113859-0025',name:'神流川古戦場',prefix:'埼玉県',area:'埼玉県児玉郡上里町大字毘沙吐'},
{row:418,pref:'saga',id:'JMH-412015-0006',name:'鍋島直茂誕生地',prefix:'佐賀県',detailed:'佐賀県佐賀市本庄町大字本庄836-5',older:'佐賀県佐賀市本庄町大字本庄836-2',area:'佐賀県佐賀市本庄町大字本庄'},
{row:493,pref:'saga',id:'JMH-412015-0071',name:'高麗人の墓碑・逆修碑',prefix:'佐賀県',detailed:'佐賀県佐賀市金立町大字金立3101',area:'佐賀県佐賀市金立町大字金立'},
{row:595,pref:'gifu',id:'JMH-212032-0241',name:'江馬輝盛の墓',prefix:'岐阜県',detailed:'岐阜県高山市国府町八日町660',area:'岐阜県高山市国府町八日町'},
{row:616,pref:'yamanashi',id:'JMH-192139-0062',name:'有馬晴信謫居の跡',private:true}];
const geo={}; const datasets={};
const valid=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=122&&p[0]<=154&&p[1]>=20&&p[1]<=46;
const dist=(a,b)=>{if(!valid(a)||!valid(b))return null;const r=Math.PI/180;const h=Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[0]-a[0])*r/2)**2;return Math.round(63710000*2*Math.asin(Math.sqrt(Math.min(1,h))))/10};
async function get(url){const resp=await fetch(url,{signal:AbortSignal.timeout(25000),headers:{'User-Agent':'NihonKenfurokuGeoResearch/1.0 (https://github.com/kengo-alfa01/walked)'}});if(!resp.ok)throw Error('HTTP '+resp.status);let b=Buffer.from(await resp.arrayBuffer());return [JSON.parse(b.toString('utf8')),{url,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}];}
const start=new Date().toISOString();
for(const p of [...new Set(cases.map(x=>x.pref))]){
 try{const [j,m]=await get(base+p+'.geojson');geo[p]=j.features;datasets[p]={...m,records:j.features.length,precision_counts:j.features.reduce((a,f)=>(a[f.properties.geo_precision]=(a[f.properties.geo_precision]||0)+1,a),{})};}
 catch(e){datasets[p]={error:String(e).slice(0,200)};}
}
async function gsi(query,ref){
 try{const [j,m]=await get('https://msearch.gsi.go.jp/address-search/AddressSearch?q='+encodeURIComponent(query));const a=Array.isArray(j)?j:[];const first=a[0];const point=first?.geometry?.coordinates;return {query,result_count:a.length,first_title:first?.properties?.title??null,first_properties_keys:Object.keys(first?.properties||{}),point_present:valid(point),distance_from_compiled_m:dist(ref,point),sha256:m.sha256,point};}catch(e){return {query,error:String(e).slice(0,200)};}
}
async function geolonia(query,ref){
 try{const v=await Promise.race([normalize(query),new Promise((_,rej)=>{let t=setTimeout(()=>rej(Error('timeout')),25000);t.unref()})]);const point=[Number(v.point?.lng??v.lng),Number(v.point?.lat??v.lat)];return {query,level:v.level,point_level:v.point?.level??null,pref:v.pref,city:v.city,town:v.town,remaining:v.addr??null,point_present:valid(point),distance_from_compiled_m:dist(ref,point),point};}catch(e){return {query,error:String(e).slice(0,200)};}
}
const rows=[];const points={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(const c of cases){
 const f=(geo[c.pref]||[]).find(x=>x.properties.jmh_id===c.id);
 const out={row:c.row,name:c.name,jmh_id:c.id,found:!!f,approved:false};rows.push(out);
 if(!f)continue;
 out.geo_precision=f.properties.geo_precision;out.source=f.properties.source_url;
 if(c.private){out.status='nonpublic_excluded';continue;}
 const xy=f.geometry?.coordinates;if(!valid(xy)){out.status='invalid_compiled_point';continue;}
 const loc=f.properties.location;out.source_location=loc;out.duplicate_count=geo[c.pref].filter(x=>JSON.stringify(x.geometry)===JSON.stringify(f.geometry)).length;
 const original=loc.includes(f.properties.municipality)||loc.startsWith(c.prefix)?loc:c.prefix+f.properties.municipality+loc;
 const qs=[['original',original],['prefixed_original',original.startsWith(c.prefix)?original:c.prefix+original],['area',c.area],['detailed',c.detailed],['older',c.older]].filter(x=>x[1]);
 const cache={};out.gsi={};
 for(const [label,q] of qs){if(!cache[q]){cache[q]=await gsi(q,xy);await sleep(550);}const {point,...rest}=cache[q];out.gsi[label]=rest;}
 const gs=cache[c.detailed||c.area];const ar=cache[c.area];
 out.gsi_detailed_area_distance_m=dist(gs?.point,ar?.point);
 out.geolonia={};
 const qcache={};
 for(const [label,q] of [['area',c.area],['detailed',c.detailed],['older',c.older]].filter(x=>x[1])){if(!qcache[q])qcache[q]=await geolonia(q,xy);const {point,...rest}=qcache[q];out.geolonia[label]=rest;}
 const g=qcache[c.detailed||c.area],a=qcache[c.area];
 out.geolonia_detailed_area_distance_m=dist(g?.point,a?.point);
 out.geolonia_gsi_detailed_distance_m=dist(g?.point,gs?.point);
 if(c.row===324)points[c.row]={compiled:xy,geolonia:g?.point,gsi_detailed:gs?.point};
}
// For the public designated mound only, compare against the exact cadastral polygon from the prior trial.
// Results store only distances and inside flags; no coordinate export for candidate points.
const parcel={row:324,approved:false};
try{
 const [j,m]=await get('https://www.geospatial.jp/ckan/dataset/d59afcb7-be19-4ac1-bfff-6e9d0bb22382/resource/2f544760-4da8-4eaa-9cfb-ccf06d32d3b9/download/40217__2_r_2025.geojson');
 const hits=j.features.filter(f=>String(f.properties['大字名']).includes('二日市北')&&String(f.properties['地番']).normalize('NFKC')==='271-1');
 Object.assign(parcel,m,{feature_count:j.features.length,matches:hits.length,crs:j.crs??null});
 if(hits.length===1){
 const f=hits[0],p=f.properties;parcel.precision=p['精度区分'];parcel.value_kind=p['座標値種別'];
 const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];
 function inRing(pt,r){let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [x,y]=r[i],[u,v]=r[j];if(((y>pt[1])!==(v>pt[1]))&&(pt[0]<(u-x)*(pt[1]-y)/(v-y)+x))yes=!yes;}return yes;}
 function inside(pt){return polys.some(p=>inRing(pt,p[0])&&!p.slice(1).some(r=>inRing(pt,r)));}
 function ringDist(pt,ring){const dx=111320*Math.cos(pt[1]*Math.PI/180),dy=110574;let best=Infinity;for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i],x=(a[0]-pt[0])*dx,y=(a[1]-pt[1])*dy,u=(b[0]-a[0])*dx,v=(b[1]-a[1])*dy,t=Math.max(0,Math.min(1,-(x*u+y*v)/(u*u+v*v||1)));best=Math.min(best,Math.hypot(x+t*u,y+t*v));}return best;}
 parcel.point_comparisons=Object.fromEntries(Object.entries(points[324]||{}).filter(([k,v])=>valid(v)).map(([k,pt])=>[k,{inside:inside(pt),distance_to_polygon_m:inside(pt)?0:Math.round(Math.min(...polys.flatMap(p=>p.map(r=>ringDist(pt,r))))*10)/10}]));
 }
}catch(e){parcel.error=String(e).slice(0,250);}
const result={trial:'GEO-METHOD-TRIAL-20261204-v6',start,end:new Date().toISOString(),source_commit:'2303e533b4bf96d6e26d0fed7d68849e12c4be7d',geolonia_version:'3.2.0',datasets,rows,parcel,approved:false,note:'Candidate distances are not accuracy against surveyed truth. Public designated cadastral polygon is not necessarily full designated extent. No private/nonpublic location queried or saved. No new approval or production change.'};
await fs.writeFile('geo-support/trials/location-20261204/expanded/jmh-v6-results.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({rows:rows.map(r=>({row:r.row,found:r.found,status:r.status,duplicate_count:r.duplicate_count})),parcel:{matches:parcel.matches,error:parcel.error,point_comparisons:parcel.point_comparisons}}));
