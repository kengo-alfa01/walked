/* Source-link presentation only. Does not alter approved history, URLs or awards. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.SengokuSourceLinks=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function validSourceUrl(url){
  if(typeof url!=='string'||!/^https:\/\/[^\s\\\u0000-\u001f\u007f]+$/.test(url)||/[。；、【】]/u.test(url)||/%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(url)||!/^https:\/\/[a-z0-9][a-z0-9.-]*(?::443)?(?:[/?#]|$)/i.test(url))return false;
  try{const p=new URL(url),h=p.hostname.toLowerCase();return p.protocol==='https:'&&!p.username&&!p.password&&!p.port&&/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(h)&&!/\.(?:local|localhost|internal|invalid|test|example|onion|home|lan)$/.test(h)}catch{return false}
 }
 function hiddenSiteUrls(site){return site?.publicPin===false?(site.sourceUrls||[]).filter(u=>/^https:\/\/geoshape\.ex\.nii\.ac\.jp\/nrct-poi\/resource\/\d{2}\/\d+\.html$/.test(u)):[]}
 function hiddenHistoryUrls(history,index){const urls=new Set();for(const site of index?.sites?.values()||[]){if(site.publicPin!==false||!(site.personIds||[]).includes(history.personId))continue;for(const u of hiddenSiteUrls(site))if(history.sourceUrls.includes(u))urls.add(u);}return [...urls]}
 function append(container,urls,document,{role='history',blocked=[]}={}){
  const valid=[...new Set((Array.isArray(urls)?urls:[]).filter(u=>validSourceUrl(u)&&!blocked.includes(u)))];
  if(!valid.length)return 0;
  const links=document.createElement('span');links.className='sengoku-source-links';
  links.append(document.createTextNode(role==='site'?'史跡本文出典（個別位置根拠ではありません）：':'史実・経歴出典（位置・見学案内ではありません）：'));
  valid.forEach((url,i)=>{
   if(i)links.append(document.createTextNode(' / '));
   const a=document.createElement('a');
   a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='出典を読む';
   links.append(a);
  });
  container.append(links);
  return valid.length;
 }
 return {validSourceUrl,append,hiddenSiteUrls,hiddenHistoryUrls};
});
