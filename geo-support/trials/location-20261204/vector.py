import json,math,pathlib,urllib.request,hashlib
from shapely.geometry import shape,Point
from shapely.ops import transform,nearest_points
from pyproj import Transformer
P=pathlib.Path('geo-support/trials/location-20261204')
data=json.loads((P/'address-results.json').read_text())
# Only approximate public search seeds. No restricted Google coordinate or private address.
seeds={'302':(32.049977,131.431273),'366':(40.596314,140.553227),'371':(40.619142,140.616873),'427':(32.816349,130.689728),'319':(35.01230813687333,135.75724887399278),'326':(36.275352,139.12885)}
names={'302':['天昌寺','島津家久','豊久'],'366':['大光寺城'],'371':['浅瀬石城'],'427':['浄池廟','本妙寺'],'319':['妙覚寺跡','衣棚'],'326':['神流川古戦場'],'540':['栗橋城'],'595':['江馬輝盛']}
def tiles(lat,lon,z):
    n=2**z;return int((lon+180)/360*n),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
def fetch(layer,lat,lon,z):
    x,y=tiles(lat,lon,z);u=f'https://cyberjapandata.gsi.go.jp/xyz/{layer}/{z}/{x}/{y}.geojson'
    with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'NihonKenpuroku research'}),timeout=25) as r:
        b=r.read(15_000_001)
    if len(b)>15_000_000:raise ValueError('size limit')
    return json.loads(b)['features'],u,hashlib.sha256(b).hexdigest()
out=[]
for row in data['rows']:
    k=row['row'];latlon=seeds.get(k)
    if not latlon and isinstance(row.get('latitude'),(int,float)) and isinstance(row.get('longitude'),(int,float)):latlon=(row['latitude'],row['longitude'])
    o={'row':k,'approved':False,'license_note':'国土地理院ベクトルタイル提供実験、国土地理院コンテンツ利用規約に従う。第三者権利・必要手続は審査。'}
    if not latlon:o['status']='no_search_seed';out.append(o);continue
    try:
        fs,u,h=fetch('experimental_anno',*latlon,15);o.update(source=u,sha256=h,features=len(fs),search_scope='single z15 tile')
        matches=[]
        for f in fs:
            p=f.get('properties',{});s=' '.join(str(v) for v in p.values() if isinstance(v,str))
            if any(n in s for n in names[k]):
                # Do not output candidate point until public object identity is reviewed.
                matches.append({'properties':{key:v for key,v in p.items() if key in ('knj','kana','annoCtg','name','ftCode','type')},'geometry_type':f.get('geometry',{}).get('type')})
        o.update(status='name_match_requires_review' if matches else 'no_name_match_in_tile',matches=matches[:10],match_count=len(matches))
    except Exception as e:o.update(status='fetch_failure',reason=str(e)[:300])
    out.append(o)
road={'row':'319','approved':False,'status':'not_run'}
try:
    lat,lon=seeds['319'];fs,u,h=fetch('experimental_rdcl',lat,lon,16)
    tr=Transformer.from_crs(4326,32653,always_xy=True);back=Transformer.from_crs(32653,4326,always_xy=True)
    p=Point(*tr.transform(lon,lat))
    candidates=[]
    for f in fs:
        g=shape(f['geometry'])
        if g.geom_type in ('LineString','MultiLineString') and not g.is_empty:
            g=transform(tr.transform,g);q=nearest_points(p,g)[1]
            candidates.append((p.distance(q),q,f.get('properties',{})))
    candidates.sort(key=lambda x:x[0])
    if not candidates:raise ValueError('no road lines')
    d,q,props=candidates[0];lng,lt=back.transform(q.x,q.y)
    road.update(status='road_reference_geometry_only',source=u,sha256=h,road_count=len(candidates),offset_m=round(d,2),calculated_point=[lt,lng],properties={k:v for k,v in props.items() if isinstance(v,(int,str)) and k in ('rdCtg','rnkWidth','ftCode','motorway','tollRd')},reason='近傍道路中心線への投影。史跡の公的情報地点、通行安全性、衣棚通との対応は未確定。道路上へのピンの自動設定は禁止。')
except Exception as e:road.update(status='fetch_failure',reason=str(e)[:300])
(P/'vector-results.json').write_text(json.dumps({'run_id':__import__('os').getenv('GITHUB_RUN_ID'),'annotation':out,'road_projection':road},ensure_ascii=False,indent=2))
