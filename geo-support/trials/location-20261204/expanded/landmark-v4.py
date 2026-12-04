"""One targeted public mountain-landmark trial; not publication."""
import json, math, urllib.request, pathlib, hashlib, datetime
p=pathlib.Path(__file__).parent
lat,lon=33.53969444444444,130.569
z=15;n=2**z
x=int((lon+180)/360*n);y=int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
out={'row':322,'name':'宝満城跡','landmark':'宝満山','search_seed':{'source':'https://ja.dbpedia.org/page/宝満山','purpose':'tile selection only, not adoption'},'tiles':[],'matches':[],'approved':False,'note':'Natural-name labels may not be surveyed summit points. Verify historical association, position kind, safety and rights separately. No private addresses.'}
for xx in range(x-1,x+2):
 for yy in range(y-1,y+2):
  u=f'https://cyberjapandata.gsi.go.jp/xyz/experimental_nnfpt/{z}/{xx}/{yy}.geojson'
  row={'url':u}
  try:
   req=urllib.request.Request(u,headers={'User-Agent':'NihonKenfurokuGeoResearch/1.0'})
   with urllib.request.urlopen(req,timeout=12) as r: data=r.read();row['http_status']=r.status
   j=json.loads(data);fs=j.get('features',[]);row.update(features=len(fs),sha256=hashlib.sha256(data).hexdigest())
   for f in fs:
    props=f.get('properties',{})
    if '宝満山' in [str(v) for v in props.values()] or '竈門山' in [str(v) for v in props.values()]:
     out['matches'].append({'url':u,'geometry':f.get('geometry'),'properties':props})
  except Exception as e: row['error']=str(e)
  out['tiles'].append(row)
out['checked_utc']=datetime.datetime.now(datetime.timezone.utc).isoformat()
(p/'landmark-v4-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out,ensure_ascii=False))
