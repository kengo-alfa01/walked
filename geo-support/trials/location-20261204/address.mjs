import fs from 'node:fs/promises';
import {normalize} from '@geolonia/normalize-japanese-addresses';
const inputs=[
['302','宮崎県宮崎市佐土原町上田島','墓所を含む公表町域のみ'],
['366','青森県平川市大光寺','町域のみ'],
['371','青森県黒石市浅瀬石','町域のみ'],
['427','熊本県熊本市西区花園4丁目13-1','本妙寺の公表住所'],
['319','京都府京都市中京区上妙覚寺町','旧寺域の一部の現町名のみ'],
['326','埼玉県児玉郡上里町毘沙吐','町指定史跡の公表大字'],
['540','茨城県猿島郡五霞町元栗橋','町域のみ、私有地の座標に使用しない'],
['595','岐阜県高山市国府町八日町660','市指定文化財の公表地番']
];
const rows=[];
for(const [row,input,scope] of inputs){
 const start=Date.now();
 try {
   const r=await Promise.race([normalize(input),new Promise((_,reject)=>{const t=setTimeout(()=>reject(new Error('timeout')),20000);t.unref()})]);
   const point=r.point??{};const lat=Number(point.lat??r.lat),lon=Number(point.lng??r.lng);
   rows.push({row,input,scope,pref:r.pref,city:r.city,town:r.town,addr:r.addr,level:r.level,point_level:point.level??null,latitude:Number.isFinite(lat)?lat:null,longitude:Number.isFinite(lon)?lon:null,elapsed_ms:Date.now()-start,approved:false,warning:'住所・町域の参考座標のみ。史跡本体との一致と権利・精度は独立確認'});
 }catch(e){rows.push({row,input,scope,status:'failed',reason:String(e).slice(0,200),approved:false,elapsed_ms:Date.now()-start})}
}
await fs.writeFile('geo-support/trials/location-20261204/address-results.json',JSON.stringify({run_id:process.env.GITHUB_RUN_ID,engine:'@geolonia/normalize-japanese-addresses 3.2.0',source:'https://github.com/geolonia/normalize-japanese-addresses',rows},null,2));
