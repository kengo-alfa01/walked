import fs from 'node:fs/promises';
import {normalize} from '@geolonia/normalize-japanese-addresses';
const cases=[
{row:324,query:'福岡県筑紫野市二日市北2丁目14番1号',source:'https://www.city.chikushino.fukuoka.jp/uploaded/attachment/2333.pdf',kind:'public designated mound; city article shows site and neighborhood, not private residence'},
{row:418,query:'佐賀県佐賀市本庄町大字本庄836-5',source:'https://www.city.saga.lg.jp/site_files/file/2024/202402/p1hn2niog71pbqqa011it9g81cdg5.pdf',kind:'new designated parcel from official meeting PDF text; visual PDF retrieval failed'},
{row:493,query:'佐賀県佐賀市金立町大字金立3101',source:'https://www.city.saga.lg.jp/site_files/file/2025/202508/p1j2j5f6jm48g1fqi1q2ntfhc6d4.pdf',kind:'official designated parcel from list; visual PDF retrieval failed'},
{row:609,query:'長崎県南島原市北有馬町戊2633-11',source:'https://himawari-kankou.jp/learn/000534.php',kind:'public memorial and information board, not historical original seminar site'},
{row:595,query:'岐阜県高山市国府町八日町660',source:'https://www.city.takayama.lg.jp/kurashi/1000021/1000119/1000847/1000954/1004126.html',kind:'public designated grave'}];
let results=[];
for(const x of cases){
 const start=Date.now();
 try{
   const r=await Promise.race([normalize(x.query),new Promise((_,reject)=>{let t=setTimeout(()=>reject(Error('timeout')),25000);t.unref()})]);
   const point=r.point||{},lat=Number(point.lat??r.lat),lon=Number(point.lng??r.lng);
   results.push({...x,level:r.level,point_level:point.level??null,remaining_address:r.addr??null,city:r.city,town:r.town,coordinate_present:lat>=20&&lat<=46&&lon>=122&&lon<=154,seconds:(Date.now()-start)/1000,approved:false});
 }catch(e){results.push({...x,status:'failed',reason:String(e).slice(0,200),approved:false})}
}
await fs.writeFile('geo-support/trials/location-20261204/expanded/targeted-address-results.json',JSON.stringify({run_id:process.env.GITHUB_RUN_ID,results,approved:false},null,2));
