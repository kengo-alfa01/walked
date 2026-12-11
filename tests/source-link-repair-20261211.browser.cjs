'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),p=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright');
const root=p.resolve(__dirname,'..'),origin='http://127.0.0.1:8765';
const base='3ed878d3678a775f95024f7665ed000f08b24716';
const version='v2-approved-c-20261210-usui-geo-95';
const usui='sg2site-a-yoshihiro-usui-20261125',url='https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000134300.html';
const gitFile=path=>execFileSync('git',['show',base+':'+path],{cwd:root,maxBuffer:20*1024*1024});
// Fixed department-approved URLs independently recorded from audit X rows 226,227,228,293,296.
const addedFive=Object.freeze({
 'sg2site-a-shinano-zenkoji':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000298900.html',pos:1720,body:2698,color:'green',point:[138.187714,36.661549],sourceId:'sg2src-a-shinano-zenkoji-20261108',primary:'https://www.zenkoji.jp/about/'},
 'sg2site-a-kai-zenkoji':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000088300.html',pos:1721,body:2647,color:'green',point:[138.592606,35.666664],sourceId:'sg2src-a-kai-zenkoji-20261108',primary:'https://www.kai-zenkoji.or.jp/cultural.html'},
 'sg2site-a-kenshin-kyoto-gosho':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000202000.html',pos:1722,body:2885,color:'yellow',point:[135.762144,35.024098],sourceId:'sg2src-a-kunaicho-gosho-20261108',primary:'https://kyoto-gosho.kunaicho.go.jp/'},
 'sg2site-masayuki-yakata':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000060500.html',pos:2053,body:3519,color:'green',point:[138.317503,36.431643],sourceId:'sg2src-b-location-286-20261108',primary:'https://ueda-kanko.or.jp/spot/yakataato/'},
 'sg2site-sakon-tsubai':{url:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000025400.html',pos:2057,body:3312,color:'yellow',point:[135.714679,34.621325],sourceId:'sg2src-b-rule-new-tsubai-20261108',primary:'https://www.pref.nara.lg.jp/ikasu-nara/bunkashigen/main10517.html',raw:'https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000025400.html。CODH'}
});
// QA expectations independently frozen from audit columns X/Y and approval version rows.
 // No dependency on the renderer's permission table. Blank X/Y always means no addition.
 const integratedRoles=Object.freeze({
 "sg2site-nobu-okehazama-tradition":{"row":4,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/98013685-%E6%A1%B6%E7%8B%AD%E9%96%93%E5%8F%A4%E6%88%A6%E5%A0%B4%E4%BC%9D%E8%AA%AC%E5%9C%B0%20_%E9%99%84_%E6%88%A6%E4%BA%BA%E5%A1%9A.html","replace":null,"pos":465,"posVersion":"v2","body":4049,"bodyVersion":"v4","credit":null},
 "sg2site-nobu-komakiyama":{"row":5,"role":"X","href":"https://www.city.komaki.aichi.jp/admin/soshiki/kyoiku/bunkazai/1_1/5/1/9473.html","replace":null,"pos":466,"posVersion":"v2","body":4050,"bodyVersion":"v4","credit":null},
 "sg2site-nobu-gifu":{"row":6,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000161100.html","replace":null,"pos":467,"posVersion":"v2","body":4051,"bodyVersion":"v4","credit":"poi"},
 "sg2site-nobu-toji":{"row":7,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000399300.html","replace":null,"pos":468,"posVersion":"v2","body":4052,"bodyVersion":"v3","credit":"poi"},
 "sg2site-nobu-shitaragahara":{"row":8,"role":"excluded","href":null,"replace":null,"pos":1554,"posVersion":"v2","body":4053,"bodyVersion":"v4","credit":null},
 "sg2site-nobu-azuchi":{"row":9,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000189100.html","replace":null,"pos":469,"posVersion":"v2","body":4054,"bodyVersion":"v4","credit":"poi"},
 "sg2site-nobu-honnoji-old":{"row":10,"role":"X","href":"https://www2.city.kyoto.lg.jp/somu/rekishi/fm/ishibumi/html/na149.html","replace":null,"pos":1555,"posVersion":"v2","body":2895,"bodyVersion":"v3","credit":null},
 "sg2site-nobu-shotokuji-disputed":{"row":11,"role":"X","href":"https://www.city.ichinomiya.aichi.jp/rekimin/1010272/1067871.html","replace":null,"pos":1556,"posVersion":"v2","body":2896,"bodyVersion":"v3","credit":null},
 "sg2site-nobu-kiyosu-old":{"row":12,"role":"X","href":"https://www.city.kiyosu.aichi.jp/shisetsu_annai/kanko_shisetsu_sonota/kiyosu_koen.html","replace":null,"pos":470,"posVersion":"v2","body":4055,"bodyVersion":"v4","credit":null},
 "sg2site-nobu-kanegasaki":{"row":13,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/18/180000237500.html","replace":null,"pos":471,"posVersion":"v2","body":4056,"bodyVersion":"v4","credit":"poi"},
 "sg2site-nobu-anegawa":{"row":14,"role":"X","href":"https://kitabiwako.jp/spot/spot_2012","replace":null,"pos":1557,"posVersion":"v2","body":4057,"bodyVersion":"v4","credit":null},
 "sg2site-nobu-enryakuji":{"row":15,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000049700.html","replace":null,"pos":1558,"posVersion":"v2","body":2863,"bodyVersion":"v3","credit":"poi"},
 "sg2site-nobu-ichijodani":{"row":16,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/18/180000130500.html","replace":null,"pos":472,"posVersion":"v2","body":4058,"bodyVersion":"v4","credit":"poi"},
 "sg2site-nobu-odani":{"row":17,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000355200.html","replace":null,"pos":473,"posVersion":"v2","body":2899,"bodyVersion":"v3","credit":"poi"},
 "sg2site-nobu-nagashima-castle":{"row":18,"role":"X","href":"https://shirobito.jp/castle/1722","replace":null,"pos":1559,"posVersion":"v2","body":1559,"bodyVersion":"v2","credit":null},
 "sg2site-nobu-azuchi-town":{"row":19,"role":"X","href":"https://www.omi8.com/spot/detail_1197.html","replace":null,"pos":1560,"posVersion":"v2","body":2900,"bodyVersion":"v3","credit":null},
 "sg2site-nobu-arioka":{"row":20,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/29/290000116400.html","replace":null,"pos":474,"posVersion":"v2","body":2906,"bodyVersion":"v3","credit":"poi"},
 "sg2site-nobu-ishiyama-honganji":{"row":21,"role":"X","href":"https://www.city.osaka.lg.jp/chuo/page/0000641506.html","replace":null,"pos":1561,"posVersion":"v2","body":2901,"bodyVersion":"v3","credit":null},
 "sg2site-nobu-ohkawachi":{"row":22,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/24/240000198300.html","replace":null,"pos":475,"posVersion":"v2","body":475,"bodyVersion":"v2","credit":"poi"},
 "sg2site-nobu-inou-battle-commemorative":{"row":23,"role":"X","href":"https://www.city.nagoya.jp/nishi/profile/1020328/1020335.html","replace":null,"pos":476,"posVersion":"v2","body":2907,"bodyVersion":"v3","credit":null},
 "sg2site-nobu-fujisan-hongu-sengen":{"row":24,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000135900.html","replace":null,"pos":477,"posVersion":"v2","body":4656,"bodyVersion":"v4","credit":"poi"},
 "sg2site-nobu-inuyama":{"row":25,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/23/230000161600.html","replace":null,"pos":478,"posVersion":"v2","body":478,"bodyVersion":"v2","credit":"poi"},
 "sg2site-hideyoshi-birth-memorial":{"row":26,"role":"X","href":"https://japanheritage.jp/ja/aichi/heritage/nakamura-park","replace":null,"pos":479,"posVersion":"v2","body":2853,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-nagahama":{"row":27,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000319900.html","replace":null,"pos":480,"posVersion":"v2","body":3254,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-himeji":{"row":28,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/98018180-%E5%A7%AB%E8%B7%AF%E5%9F%8E%E5%A4%A7%E5%A4%A9%E5%AE%88.html","replace":null,"pos":481,"posVersion":"v2","body":2879,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-bitchu-takamatsu":{"row":29,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/34/340000230800.html","replace":null,"pos":1562,"posVersion":"v2","body":2880,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-shizugatake":{"row":30,"role":"X","href":"https://www.biwako-visitors.jp/spot/detail/1648/","replace":null,"pos":1563,"posVersion":"v2","body":2881,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-osaka-castle":{"row":31,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/98017291-%E5%A4%A7%E9%98%AA%E5%9F%8E%E5%A4%A9%E5%AE%88%E9%96%A3.html","replace":null,"pos":482,"posVersion":"v2","body":2883,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-gakuden":{"row":32,"role":"excluded","href":null,"replace":null,"pos":1564,"posVersion":"v2","body":2854,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-juraku":{"row":33,"role":"X","href":"https://www2.city.kyoto.lg.jp/somu/rekishi/fm/ishibumi/html/ka052.html","replace":null,"pos":1565,"posVersion":"v2","body":3255,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-kitano":{"row":34,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000264900.html","replace":null,"pos":483,"posVersion":"v2","body":2884,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-ishigakiyama":{"row":35,"role":"X","href":"https://www.city.odawara.kanagawa.jp/public-i/park/ishigaki-p.html","replace":null,"pos":484,"posVersion":"v2","body":2855,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-odawara":{"row":36,"role":"X","href":"https://www.city.odawara.kanagawa.jp/kanko/corridor/castle/p09978.html","replace":null,"pos":485,"posVersion":"v2","body":3256,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-hizen-nagoya":{"row":37,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/42/420000134400.html","replace":null,"pos":486,"posVersion":"v2","body":2882,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-fushimi-shigetsu":{"row":38,"role":"excluded","href":null,"replace":null,"pos":1566,"posVersion":"v2","body":3257,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-fushimi-kohata":{"row":39,"role":"excluded","href":null,"replace":null,"pos":1567,"posVersion":"v2","body":2856,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-daigoji":{"row":40,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000157600.html","replace":null,"pos":487,"posVersion":"v2","body":2857,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-miki":{"row":41,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/29/290000467500.html","replace":null,"pos":488,"posVersion":"v2","body":2886,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-hiraiyama":{"row":42,"role":"X","href":"https://www.city.miki.lg.jp/site/mikirekishishiryokan/13248.html","replace":null,"pos":489,"posVersion":"v2","body":2887,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-tottori":{"row":43,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/32/320000033000.html","replace":null,"pos":490,"posVersion":"v2","body":4129,"bodyVersion":"v4","credit":"poi"},
 "sg2site-hideyoshi-negoroji":{"row":44,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/31/310000079800.html","replace":null,"pos":491,"posVersion":"v2","body":2859,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-kurokawa":{"row":45,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/07/070000336500.html","replace":null,"pos":492,"posVersion":"v2","body":2860,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-odoi-hirano":{"row":46,"role":"X","href":"https://www2.city.kyoto.lg.jp/html/somu/rekishi/fm/ishibumi/html/ki015.html","replace":null,"pos":493,"posVersion":"v2","body":2861,"bodyVersion":"v3","credit":null},
 "sg2site-hideyoshi-yamazaki-castle":{"row":47,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000078000.html","replace":null,"pos":494,"posVersion":"v2","body":4660,"bodyVersion":"v4","credit":"poi"},
 "sg2site-ieyasu-okazaki":{"row":48,"role":"X","href":"https://www.city.okazaki.lg.jp/shisei/machi/1002990/1012419/1003013/1003014.html","replace":null,"pos":495,"posVersion":"v2","body":2635,"bodyVersion":"v3","credit":null},
 "sg2site-ieyasu-odaka":{"row":49,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/23/230000109500.html","replace":null,"pos":496,"posVersion":"v2","body":2701,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ieyasu-honshoji":{"row":50,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/23/230000308500.html","replace":null,"pos":497,"posVersion":"v2","body":2707,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ieyasu-kakegawa":{"row":51,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000295200.html","replace":null,"pos":498,"posVersion":"v2","body":2637,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ieyasu-hamamatsu":{"row":52,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000398900.html","replace":null,"pos":499,"posVersion":"v2","body":2679,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ieyasu-saigagake":{"row":53,"role":"X","href":"https://adeac.jp/hamamatsu-city/catalog/mp001590-2022","replace":null,"pos":500,"posVersion":"v2","body":500,"bodyVersion":"v2","credit":null},
 "sg2site-ieyasu-takatenjin":{"row":54,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000287700.html","replace":null,"pos":501,"posVersion":"v2","body":2693,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ieyasu-sunpu":{"row":55,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000168700.html","replace":null,"pos":502,"posVersion":"v2","body":3140,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ieyasu-edo":{"row":56,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/13/130000023600.html","replace":null,"pos":1546,"posVersion":"v2","body":3258,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ieyasu-momokubari":{"row":57,"role":"X","href":"https://linkdata.org/work/rdf1s884i/SekigaharaLocationData.html","replace":null,"pos":503,"posVersion":"v2","body":2673,"bodyVersion":"v3","credit":null},
 "sg2site-ieyasu-jinbano":{"row":58,"role":"X","href":"https://herica.net/detail/card/51/","replace":null,"pos":504,"posVersion":"v2","body":2672,"bodyVersion":"v3","credit":null},
 "sg2site-ieyasu-nijo":{"row":59,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/98022874-%E4%BA%8C%E6%9D%A1%E5%9F%8E.html","replace":null,"pos":505,"posVersion":"v2","body":2644,"bodyVersion":"v3","credit":null},
 "sg2site-ieyasu-chausu":{"row":60,"role":"X","href":"https://www.city.osaka.lg.jp/kensetsu/page/0000524172.html","replace":null,"pos":506,"posVersion":"v2","body":2703,"bodyVersion":"v3","credit":null},
 "sg2site-ieyasu-nagakute":{"row":61,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/23/230000020400.html","replace":null,"pos":508,"posVersion":"v2","body":3141,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ieyasu-nikko-toshogu":{"row":62,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/09/090000182300.html","replace":null,"pos":510,"posVersion":"v2","body":2908,"bodyVersion":"v3","credit":"poi"},
 "sg2site-hideyoshi-taiheiji":{"row":63,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/47/470000123400.html","replace":null,"pos":1553,"posVersion":"v2","body":1553,"bodyVersion":"v2","credit":"poi"},
 "sg2site-soun-bitchu-takakoshi":{"row":64,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/34/340000319100.html","replace":null,"pos":1517,"posVersion":"v2","body":2648,"bodyVersion":"v3","credit":"poi"},
 "sg2site-soun-koukokuji":{"row":65,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000102500.html","replace":null,"pos":1568,"posVersion":"v2","body":2642,"bodyVersion":"v3","credit":"poi"},
 "sg2site-soun-horigoe":{"row":66,"role":"X","href":"https://www.city.izunokuni.shizuoka.jp/bunka_bunkazai/manabi/bunkazai/kunishite/index.html","replace":null,"pos":1569,"posVersion":"v2","body":2670,"bodyVersion":"v3","credit":null},
 "sg2site-soun-nirayama":{"row":67,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000033100.html","replace":null,"pos":1570,"posVersion":"v2","body":2676,"bodyVersion":"v3","credit":"poi"},
 "sg2site-soun-okazaki":{"row":68,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/14/140000174700.html","replace":null,"pos":1571,"posVersion":"v3","body":2636,"bodyVersion":"v4","credit":"poi"},
 "sg2site-soun-tamanawa":{"row":69,"role":"X","href":"https://www.city.kamakura.kanagawa.jp/rekibun/sengoku.html","replace":null,"pos":1572,"posVersion":"v3","body":2732,"bodyVersion":"v4","credit":null},
 "sg2site-soun-sumiyoshi":{"row":70,"role":"X","href":"https://www.city.yokosuka.kanagawa.jp/2120/culture_info/miura_ichizoku/outline4.html","replace":null,"pos":1573,"posVersion":"v3","body":2654,"bodyVersion":"v4","credit":null},
 "sg2site-soun-arai":{"row":71,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/14/140000127400.html","replace":null,"pos":1574,"posVersion":"v3","body":2659,"bodyVersion":"v4","credit":"poi"},
 "sg2site-soun-sounji":{"row":72,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/14/140000207800.html","replace":null,"pos":1575,"posVersion":"v2","body":2724,"bodyVersion":"v3","credit":"poi"},
 "sg2site-soun-hosenji-documents":{"row":73,"role":"X","href":"https://www.pref.okayama.jp/page/detail-50787.html","replace":null,"pos":1576,"posVersion":"v3","body":2681,"bodyVersion":"v4","credit":null},
 "sg2site-soun-oba":{"row":74,"role":"Y","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/14/index.html","replace":null,"pos":1577,"posVersion":"v2","body":3142,"bodyVersion":"v3","credit":"poi"},
 "sg2site-satomi-hyakushu":{"row":75,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000405000.html","replace":null,"pos":1578,"posVersion":"v3","body":2678,"bodyVersion":"v4","credit":"poi"},
 "sg2site-satomi-inamura":{"row":76,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000454500.html","replace":null,"pos":1579,"posVersion":"v2","body":2632,"bodyVersion":"v3","credit":"poi"},
 "sg2site-satomi-inukake":{"row":77,"role":"X","href":"https://www.city.tateyama.chiba.jp/satomi/kanzenban/kan_2shou/k2shou_4/k2shou_4min.html","replace":null,"pos":1580,"posVersion":"v2","body":2643,"bodyVersion":"v3","credit":null},
 "sg2site-satomi-takita":{"row":78,"role":"X","href":"https://tateyama-field-museum.jp/archives/3628","replace":null,"pos":1581,"posVersion":"v2","body":4658,"bodyVersion":"v4","credit":null},
 "sg2site-satomi-minagami":{"row":79,"role":"X","href":"https://www.city.futtsu.lg.jp/cmsfiles/contents/0000002/2836/futtsu.his2025.pdf","replace":null,"pos":1582,"posVersion":"v2","body":2680,"bodyVersion":"v3","credit":null},
 "sg2site-satomi-sanuki":{"row":80,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000401300.html","replace":null,"pos":1583,"posVersion":"v2","body":2650,"bodyVersion":"v3","credit":"poi"},
 "sg2site-satomi-kururi":{"row":81,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000386300.html","replace":null,"pos":1584,"posVersion":"v2","body":2641,"bodyVersion":"v3","credit":"poi"},
 "sg2site-satomi-konodai":{"row":82,"role":"X","href":"https://www.city.ichikawa.lg.jp/page/7810.html","replace":null,"pos":1585,"posVersion":"v2","body":2717,"bodyVersion":"v3","credit":null},
 "sg2site-satomi-mifune-hojo":{"row":83,"role":"X","href":"https://www.city.kimitsu.lg.jp/site/kanko/501.html","replace":null,"pos":1586,"posVersion":"v2","body":1586,"bodyVersion":"v2","credit":null},
 "sg2site-masamune-yonezawa":{"row":84,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000016100.html","replace":null,"pos":1611,"posVersion":"v2","body":3514,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masamune-hitotoribashi":{"row":85,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/07/070000193300.html","replace":null,"pos":1612,"posVersion":"v2","body":3515,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masamune-nihonmatsu":{"row":86,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/07/070000201100.html","replace":null,"pos":1613,"posVersion":"v2","body":2726,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masamune-tateyama":{"row":87,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000024600.html","replace":null,"pos":518,"posVersion":"v2","body":2731,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masamune-suriagehara":{"row":88,"role":"X","href":"https://wwwcms.pref.fukushima.jp/site/ken-no-sugata/chusei.html","replace":null,"pos":1614,"posVersion":"v2","body":3146,"bodyVersion":"v3","credit":null},
 "sg2site-masamune-sukagawa":{"row":89,"role":"excluded","href":null,"replace":null,"pos":1228,"posVersion":"v2","body":2722,"bodyVersion":"v3","credit":null},
 "sg2site-masamune-iwadeyama":{"row":90,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000160100.html","replace":null,"pos":1616,"posVersion":"v2","body":2714,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masamune-sendai":{"row":91,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000076100.html","replace":null,"pos":1617,"posVersion":"v2","body":2723,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masamune-godaido":{"row":92,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000072200.html","replace":null,"pos":519,"posVersion":"v2","body":519,"bodyVersion":"v2","credit":"poi"},
 "sg2site-masamune-osaki-hachimangu":{"row":93,"role":"X","href":"https://www.sendai-c.ed.jp/~bunkazai/shiteidb/c00001.html","replace":null,"pos":520,"posVersion":"v2","body":520,"bodyVersion":"v2","credit":null},
 "sg2site-masamune-kokubunji":{"row":94,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000097000.html","replace":null,"pos":521,"posVersion":"v2","body":521,"bodyVersion":"v2","credit":"poi"},
 "sg2site-masamune-zuiganji":{"row":95,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000070300.html","replace":null,"pos":522,"posVersion":"v2","body":522,"bodyVersion":"v2","credit":"poi"},
 "sg2site-masamune-tsukinoura":{"row":96,"role":"X","href":"https://www.pref.miyagi.jp/soshiki/bunkazai/01tunenaga.html","replace":null,"pos":1618,"posVersion":"v3","body":3516,"bodyVersion":"v4","credit":null},
 "sg2site-masamune-wakabayashi":{"row":97,"role":"excluded","href":null,"replace":null,"pos":1619,"posVersion":"v3","body":1619,"bodyVersion":"v3","credit":null},
 "sg2site-motonari-sarukake":{"row":98,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/35/350000240600.html","replace":null,"pos":1620,"posVersion":"v3","body":2663,"bodyVersion":"v4","credit":"poi"},
 "sg2site-motonari-koriyama":{"row":99,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/35/350000239100.html","replace":null,"pos":1621,"posVersion":"v3","body":3260,"bodyVersion":"v4","credit":"poi"},
 "sg2site-motonari-arita":{"row":100,"role":"X","href":"https://www.town.kitahiroshima.lg.jp/site/kominkan/35994.html","replace":null,"pos":1622,"posVersion":"v3","body":3147,"bodyVersion":"v4","credit":null},
 "sg2site-motonari-arita-field":{"row":101,"role":"X","href":"https://www.town.kitahiroshima.lg.jp/site/kominkan/35994.html","replace":null,"pos":1623,"posVersion":"v3","body":2686,"bodyVersion":"v4","credit":null},
 "sg2site-motonari-kagamiyama":{"row":102,"role":"X","href":"https://www.city.higashihiroshima.lg.jp/soshiki/kyoikuiinkaishogaigakushu/3/11/bunkazai/town/saijo/43655.html","replace":null,"pos":1518,"posVersion":"v3","body":4130,"bodyVersion":"v4","credit":null},
 "sg2site-motonari-ginzan":{"row":103,"role":"X","href":"https://www.city.hiroshima.lg.jp/asaminamiku/machi/1027731/1007521.html","replace":null,"pos":1624,"posVersion":"v3","body":2640,"bodyVersion":"v4","credit":null},
 "sg2site-motonari-sakurao":{"row":104,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/35/350000269800.html","replace":null,"pos":1625,"posVersion":"v3","body":2651,"bodyVersion":"v4","credit":"poi"},
 "sg2site-motonari-miyanoo":{"row":105,"role":"X","href":"https://www.miyajima.or.jp/history/gassen.html","replace":null,"pos":1626,"posVersion":"v3","body":3148,"bodyVersion":"v4","credit":null},
 "sg2site-motonari-tounooka":{"row":106,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/35/350000277900.html","replace":null,"pos":1628,"posVersion":"v3","body":3291,"bodyVersion":"v4","credit":"poi"},
 "sg2site-motonari-niitakayama":{"row":107,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/35/350000165500.html","replace":null,"pos":1629,"posVersion":"v3","body":3564,"bodyVersion":"v5","credit":"poi"},
 "sg2site-motonari-toda":{"row":108,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/33/330000072400.html","replace":null,"pos":1630,"posVersion":"v3","body":4131,"bodyVersion":"v5","credit":"poi"},
 "sg2site-motonari-iwami":{"row":109,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/33/330000173000.html","replace":null,"pos":1519,"posVersion":"v3","body":2890,"bodyVersion":"v4","credit":"poi"},
 "sg2site-motonari-grave":{"row":110,"role":"X","href":"https://www.akitakata.jp/ja/hakubutsukan/assets/mouri/","replace":null,"pos":1520,"posVersion":"v3","body":2683,"bodyVersion":"v4","credit":null},
 "sg2site-masamune-edo-sakurada":{"row":111,"role":"X","href":"https://www.city.sendai.jp/tokyojimu/shise/tokyo/masamuneko/kamiyashiki1.html","replace":null,"pos":1690,"posVersion":"v2","body":1690,"bodyVersion":"v2","credit":null},
 "sg2site-motochika-hakuchi":{"row":112,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/37/370000077100.html","replace":null,"pos":1695,"posVersion":"v2","body":3284,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-residence":{"row":113,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000068600.html","replace":null,"pos":1588,"posVersion":"v2","body":2706,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-uehara":{"row":114,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000115700.html","replace":null,"pos":1589,"posVersion":"v2","body":1589,"bodyVersion":"v2","credit":"poi"},
 "sg2site-shingen-kuwabara":{"row":115,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000111900.html","replace":null,"pos":1590,"posVersion":"v2","body":1590,"bodyVersion":"v2","credit":"poi"},
 "sg2site-shingen-takato":{"row":116,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000136900.html","replace":null,"pos":1591,"posVersion":"v2","body":2692,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-uedahara":{"row":117,"role":"excluded","href":null,"replace":null,"pos":658,"posVersion":"v2","body":2696,"bodyVersion":"v3","credit":null},
 "sg2site-shingen-toishi":{"row":118,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000085400.html","replace":null,"pos":1592,"posVersion":"v2","body":3143,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-ryuo-kawayo":{"row":119,"role":"X","href":"https://www.city.kai.yamanashi.jp/page/3868.html","replace":null,"pos":1593,"posVersion":"v2","body":2658,"bodyVersion":"v3","credit":null},
 "sg2site-shingen-kaizu":{"row":120,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000325300.html","replace":null,"pos":1594,"posVersion":"v2","body":2690,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-kawanakajima":{"row":121,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000324200.html","replace":null,"pos":1595,"posVersion":"v2","body":2700,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-erinji":{"row":122,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000057100.html","replace":null,"pos":1596,"posVersion":"v2","body":2691,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-minowa":{"row":123,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/10/100000109300.html","replace":null,"pos":1597,"posVersion":"v2","body":3259,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-takiyama":{"row":124,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/13/130000431400.html","replace":null,"pos":1598,"posVersion":"v2","body":2702,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-mimase":{"row":125,"role":"X","href":"https://www.town.aikawa.kanagawa.jp/sports_bunka/bunka/bunkazaihogo/bunkazai/6763.html","replace":null,"pos":659,"posVersion":"v2","body":2720,"bodyVersion":"v3","credit":null},
 "sg2site-shingen-futamata":{"row":126,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000377500.html","replace":null,"pos":1599,"posVersion":"v2","body":2675,"bodyVersion":"v3","credit":"poi"},
 "sg2site-shingen-mikatagahara":{"row":127,"role":"X","href":"https://www.city.hamamatsu.shizuoka.jp/bunkazai/info/bunkazaijyoho95.html","replace":null,"pos":663,"posVersion":"v2","body":2694,"bodyVersion":"v3","credit":null},
 "sg2site-shingen-nodajo":{"row":128,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/23/230000468700.html","replace":null,"pos":1600,"posVersion":"v2","body":1600,"bodyVersion":"v2","credit":"poi"},
 "sg2site-kenshin-umayabashi":{"row":129,"role":"excluded","href":null,"replace":null,"pos":1606,"posVersion":"v2","body":2888,"bodyVersion":"v3","credit":null},
 "sg2site-kanbei-gochaku":{"row":130,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/29/290000586100.html","replace":null,"pos":1631,"posVersion":"v2","body":3262,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kanbei-umagatake":{"row":131,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000434700.html","replace":null,"pos":1632,"posVersion":"v2","body":3264,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kanbei-nakatsu":{"row":132,"role":"X","href":"https://www.city-nakatsu.jp/doc/2013100100011/file_contents/nakatsujo.pdf","replace":null,"pos":1633,"posVersion":"v2","body":3265,"bodyVersion":"v3","credit":null},
 "sg2site-kenshin-kasugayama":{"row":133,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/15/150000114000.html","replace":null,"pos":1601,"posVersion":"v2","body":2695,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kenshin-rinsenji":{"row":134,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/15/150000113500.html","replace":null,"pos":1602,"posVersion":"v2","body":2688,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kenshin-tochio":{"row":135,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/15/150000300200.html","replace":null,"pos":1603,"posVersion":"v2","body":2674,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kenshin-joanji":{"row":136,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/15/150000299600.html","replace":null,"pos":1604,"posVersion":"v2","body":2657,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kenshin-sakado":{"row":137,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/15/150000182000.html","replace":null,"pos":1605,"posVersion":"v2","body":3144,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kenshin-tsurugaoka":{"row":138,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/14/140000095300.html","replace":null,"pos":1607,"posVersion":"v2","body":4132,"bodyVersion":"v4","credit":"poi"},
 "sg2site-kenshin-iiyama":{"row":139,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000391300.html","replace":null,"pos":1608,"posVersion":"v2","body":3145,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kenshin-masuyama":{"row":140,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/16/160000364500.html","replace":null,"pos":1609,"posVersion":"v2","body":2662,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kenshin-nanao":{"row":141,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/17/170000284600.html","replace":null,"pos":1610,"posVersion":"v2","body":2889,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kanbei-ishigakibaru":{"row":142,"role":"X","href":"https://www.city.beppu.oita.jp/gakusyuu/bunkazai/kassen_index.html","replace":null,"pos":1634,"posVersion":"v2","body":3266,"bodyVersion":"v3","credit":null},
 "sg2site-kanbei-jissoji":{"row":143,"role":"X","href":"https://www.city.beppu.oita.jp/gakusyuu/bunkazai/kassen_index.html","replace":null,"pos":1635,"posVersion":"v2","body":3267,"bodyVersion":"v3","credit":null},
 "sg2site-kanbei-yanagawa":{"row":144,"role":"X","href":"https://artsandculture.google.com/story/%E7%AC%AC%EF%BC%93%E7%AB%A0%EF%BD%9E%E7%AC%AC%EF%BC%96%E7%AB%A0-%E7%AB%8B%E8%8A%B1%E5%AE%97%E8%8C%82%E3%81%A8%E6%9F%B3%E5%B7%9D%E3%81%AE%E6%AD%A6%E5%A3%AB%E3%81%9F%E3%81%A1-tachibana-museum/KgWRWPxXFzYZIQ?hl=ja","replace":null,"pos":1636,"posVersion":"v2","body":4133,"bodyVersion":"v4","credit":null},
 "sg2site-kanbei-fukuoka":{"row":145,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000143500.html","replace":null,"pos":1638,"posVersion":"v2","body":3270,"bodyVersion":"v3","credit":"poi"},
 "sg2site-sanada-ueda":{"row":146,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000076900.html","replace":null,"pos":1639,"posVersion":"v2","body":2697,"bodyVersion":"v3","credit":"poi"},
 "sg2site-sanada-rengejoin":{"row":147,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/31/310000024500.html","replace":null,"pos":1640,"posVersion":"v2","body":2709,"bodyVersion":"v3","credit":"poi"},
 "sg2site-sanada-kudoyama":{"row":148,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/31/310000036300.html","replace":null,"pos":1641,"posVersion":"v2","body":2699,"bodyVersion":"v3","credit":"poi"},
 "sg2site-sanada-sanadamaru":{"row":149,"role":"X","href":"https://www.city.osaka.lg.jp/tennoji/page/0000652750.html","replace":null,"pos":1642,"posVersion":"v2","body":2660,"bodyVersion":"v3","credit":null},
 "sg2site-ujiyasu-ozawa":{"row":150,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/14/140000022500.html","replace":null,"pos":1645,"posVersion":"v2","body":2721,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ujiyasu-kawagoe":{"row":151,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/11/110000103200.html","replace":null,"pos":1646,"posVersion":"v2","body":2713,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ujiyasu-matsuyama":{"row":152,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/11/110000165400.html","replace":null,"pos":1650,"posVersion":"v2","body":2729,"bodyVersion":"v3","credit":"poi"},
 "sg2site-maeda-arako":{"row":153,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/23/230000091200.html","replace":null,"pos":1652,"posVersion":"v2","body":2848,"bodyVersion":"v3","credit":"poi"},
 "sg2site-maeda-fuchu":{"row":154,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/18/180000200200.html","replace":null,"pos":1653,"posVersion":"v2","body":2849,"bodyVersion":"v3","credit":"poi"},
 "sg2site-maeda-komaru":{"row":155,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/17/170000285300.html","replace":null,"pos":1654,"posVersion":"v2","body":3271,"bodyVersion":"v3","credit":"poi"},
 "sg2site-maeda-kanazawa":{"row":156,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/17/170000114600.html","replace":null,"pos":1655,"posVersion":"v2","body":2850,"bodyVersion":"v3","credit":"poi"},
 "sg2site-maeda-suemori":{"row":157,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/17/170000234400.html","replace":null,"pos":1656,"posVersion":"v2","body":2851,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mitsuhide-usayama":{"row":158,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000039000.html","replace":null,"pos":1658,"posVersion":"v2","body":2864,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mitsuhide-sakamoto":{"row":159,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000065100.html","replace":null,"pos":1659,"posVersion":"v2","body":3272,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mitsuhide-kameyama":{"row":160,"role":"X","href":"https://www.city.kameoka.kyoto.jp/site/kirin/1244.html","replace":null,"pos":1660,"posVersion":"v2","body":2865,"bodyVersion":"v3","credit":null},
 "sg2site-mitsuhide-yakami":{"row":161,"role":"X","href":"https://www.city.tambasasayama.lg.jp/soshikikarasagasu/shinbunkazai/keikaku/yakamihozonkatsuyou.html","replace":null,"pos":1661,"posVersion":"v2","body":2866,"bodyVersion":"v3","credit":null},
 "sg2site-mitsuhide-kuroi":{"row":162,"role":"X","href":"https://www.city.tamba.lg.jp/soshiki/shakaikyoikubunkazaika/gyomuannai/7/1/1922.html","replace":null,"pos":1662,"posVersion":"v2","body":2867,"bodyVersion":"v3","credit":null},
 "sg2site-mitsuhide-fukuchiyama":{"row":163,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000171300.html","replace":null,"pos":1663,"posVersion":"v2","body":3273,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mitsuhide-atago":{"row":164,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000425600.html","replace":null,"pos":1664,"posVersion":"v2","body":3274,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mitsuhide-shoryuji":{"row":165,"role":"X","href":"https://www.city.nagaokakyo.lg.jp/0000008493.html","replace":null,"pos":1665,"posVersion":"v2","body":2868,"bodyVersion":"v3","credit":null},
 "sg2site-mitsuhide-yamazaki":{"row":166,"role":"X","href":"https://kyoto-oyamazaki-fsci.or.jp/view/kosenjohi/","replace":null,"pos":1666,"posVersion":"v2","body":2869,"bodyVersion":"v3","credit":null},
 "sg2site-mitsuhide-bush":{"row":167,"role":"X","href":"https://www2.city.kyoto.lg.jp/somu/rekishi/fm/ishibumi/html/hu008.html","replace":null,"pos":1667,"posVersion":"v2","body":2870,"bodyVersion":"v3","credit":null},
 "sg2site-takakage-kimura":{"row":168,"role":"X","href":"https://www.city.takehara.lg.jp/soshikikarasagasu/bunkashogaigakushuka/gyomuannai/9/1/1/2445.html","replace":null,"pos":1668,"posVersion":"v2","body":2685,"bodyVersion":"v3","credit":null},
 "sg2site-takakage-takayama":{"row":169,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/35/350000165400.html","replace":null,"pos":1669,"posVersion":"v2","body":2649,"bodyVersion":"v3","credit":"poi"},
 "sg2site-takakage-mihara":{"row":170,"role":"X","href":"https://www.city.mihara.hiroshima.jp/soshiki/50/139854.html","replace":null,"pos":1670,"posVersion":"v2","body":2652,"bodyVersion":"v3","credit":null},
 "sg2site-takakage-yuzuki":{"row":171,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000137200.html","replace":null,"pos":1671,"posVersion":"v2","body":2671,"bodyVersion":"v3","credit":"poi"},
 "sg2site-takakage-najima":{"row":172,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000170100.html","replace":null,"pos":1672,"posVersion":"v2","body":2682,"bodyVersion":"v3","credit":"poi"},
 "sg2site-takakage-hakozaki":{"row":173,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000168800.html","replace":null,"pos":1673,"posVersion":"v2","body":2689,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshihiro-izaku":{"row":174,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/47/470000080800.html","replace":null,"pos":1675,"posVersion":"v2","body":4134,"bodyVersion":"v4","credit":"poi"},
 "sg2site-yoshihiro-iwatsurugi":{"row":175,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/47/470000170300.html","replace":null,"pos":1676,"posVersion":"v2","body":2871,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshihiro-gamou":{"row":176,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/47/470000166400.html","replace":null,"pos":1677,"posVersion":"v2","body":2872,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshihiro-obi":{"row":177,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/46/460000108100.html","replace":null,"pos":1678,"posVersion":"v2","body":3276,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshihiro-iino":{"row":178,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/46/460000138600.html","replace":null,"pos":1679,"posVersion":"v2","body":2873,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshihiro-kizakibaru":{"row":179,"role":"X","href":"https://www.city.ebino.lg.jp/soshiki/shakaikyoiku/5/896.html","replace":null,"pos":1680,"posVersion":"v2","body":3277,"bodyVersion":"v3","credit":null},
 "sg2site-yoshihiro-nejiro":{"row":180,"role":"X","href":"https://www.town.kijo.lg.jp/sosikikarasagasu/kyouikuiinkai_kyouikuka/1_1/1/3299.html","replace":null,"pos":1682,"posVersion":"v2","body":2891,"bodyVersion":"v3","credit":null},
 "sg2site-yoshihiro-chosa":{"row":181,"role":"X","href":"https://www.city.aira.lg.jp/bunkazai/kanko/bunka/bunkazai/shisiteisiseki.html","replace":null,"pos":1683,"posVersion":"v2","body":2874,"bodyVersion":"v3","credit":null},
 "sg2site-yoshihiro-sekigahara":{"row":182,"role":"X","href":"https://sekigahara.pref.gifu.lg.jp/shimazu-yoshihiro/","replace":null,"pos":1684,"posVersion":"v2","body":2875,"bodyVersion":"v3","credit":null},
 "sg2site-yoshihiro-hiramatsu":{"row":183,"role":"X","href":"https://www.city.aira.lg.jp/bunkazai/kanko/bunka/bunkazai/shisiteisiseki.html","replace":null,"pos":1686,"posVersion":"v2","body":2876,"bodyVersion":"v3","credit":null},
 "sg2site-yoshihiro-kajiki":{"row":184,"role":"X","href":"https://www.city.aira.lg.jp/bunkazai/kanko/bunka/bunkazai/shisiteisiseki.html","replace":null,"pos":1687,"posVersion":"v2","body":2877,"bodyVersion":"v3","credit":null},
 "sg2site-kanbei-agaura1576":{"row":185,"role":"X","href":"https://www.limonbus.com/tabitabi/hyogo/tourism/650/","replace":null,"pos":1689,"posVersion":"v2","body":3279,"bodyVersion":"v3","credit":null},
 "sg2site-ujiyasu-sunakubo":{"row":186,"role":"X","href":"https://www.city.kawagoe.saitama.jp/kurashi/bunka/1003787/1003798/1004071.html","replace":null,"pos":1648,"posVersion":"v2","body":1648,"bodyVersion":"v2","credit":null},
 "sg2site-ujiyasu-hirai":{"row":187,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/10/100000102700.html","replace":null,"pos":1649,"posVersion":"v2","body":2730,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ujiyasu-yamanaka":{"row":188,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000026000.html","replace":null,"pos":1651,"posVersion":"v2","body":2735,"bodyVersion":"v3","credit":"poi"},
 "sg2site-sanada-yasuijinja":{"row":189,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/28/280000213800.html","replace":null,"pos":1643,"posVersion":"v2","body":2631,"bodyVersion":"v3","credit":"poi"},
 "sg2site-sanada-shinganji":{"row":190,"role":"X","href":"https://www.city.osaka.lg.jp/toshikeikaku/page/0000258471.html","replace":null,"pos":1644,"posVersion":"v2","body":1644,"bodyVersion":"v2","credit":null},
 "sg2site-satomi-enmeiji":{"row":191,"role":"X","href":"https://tateyama-field-museum.jp/archives/3628","replace":null,"pos":1587,"posVersion":"v2","body":1587,"bodyVersion":"v2","credit":null},
 "sg2site-kanbei-dazaifu":{"row":192,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000201500.html","replace":null,"pos":1637,"posVersion":"v2","body":3269,"bodyVersion":"v3","credit":"poi"},
 "sg2site-maeda-grave":{"row":193,"role":"X","href":"https://www4.city.kanazawa.lg.jp/soshikikarasagasu/bunkazaihogoka/gyomuannai/3/1/2/5011.html","replace":null,"pos":1657,"posVersion":"v2","body":2852,"bodyVersion":"v3","credit":null},
 "sg2site-takakage-yoneyama":{"row":194,"role":"X","href":"https://dive-hiroshima.com/explore/1274/","replace":null,"pos":1674,"posVersion":"v2","body":3517,"bodyVersion":"v3","credit":null},
 "sg2site-yoshihiro-takajo":{"row":195,"role":"X","href":"https://www.town.kijo.lg.jp/sosikikarasagasu/kyouikuiinkai_kyouikuka/1_1/1/513.html","replace":null,"pos":1681,"posVersion":"v2","body":3292,"bodyVersion":"v3","credit":null},
 "sg2site-yoshihiro-utouzaka":{"row":196,"role":"X","href":"https://sekigahara.pref.gifu.lg.jp/shimazu-yoshihiro/","replace":null,"pos":1685,"posVersion":"v2","body":3278,"bodyVersion":"v3","credit":null},
 "sg2site-yoshihiro-fukushoji":{"row":197,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/47/470000037100.html","replace":null,"pos":1688,"posVersion":"v2","body":4143,"bodyVersion":"v4","credit":"poi"},
 "sg2site-motochika-okou":{"row":198,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/40/400000083700.html","replace":null,"pos":1691,"posVersion":"v2","body":3280,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motochika-tonomoto":{"row":199,"role":"X","href":"https://www.city.kochi.kochi.jp/site/kanko/tonomotokosenjyou.html","replace":null,"pos":1692,"posVersion":"v2","body":3281,"bodyVersion":"v3","credit":null},
 "sg2site-motochika-asakura":{"row":200,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/40/400000112800.html","replace":null,"pos":1693,"posVersion":"v2","body":3282,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motochika-aki":{"row":201,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/40/400000033600.html","replace":null,"pos":1694,"posVersion":"v2","body":3283,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motochika-shouzui":{"row":202,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/37/370000019300.html","replace":null,"pos":1696,"posVersion":"v2","body":3285,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motochika-otakasaka":{"row":203,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/40/400000102500.html","replace":null,"pos":1697,"posVersion":"v2","body":3286,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motochika-urado":{"row":204,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/40/400000121300.html","replace":null,"pos":1698,"posVersion":"v2","body":3287,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motochika-hetugi":{"row":205,"role":"X","href":"https://oitacity-archive.jp/special/nenpyou/","replace":null,"pos":1699,"posVersion":"v2","body":3288,"bodyVersion":"v3","credit":null},
 "sg2site-motochika-grave":{"row":206,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/40/400000122100.html","replace":null,"pos":1700,"posVersion":"v2","body":4649,"bodyVersion":"v4","credit":"poi"},
 "sg2site-kanetsugu-untouan":{"row":207,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/15/150000180700.html","replace":null,"pos":1701,"posVersion":"v2","body":2633,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kanetsugu-yoita":{"row":208,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/15/150000268700.html","replace":null,"pos":1702,"posVersion":"v2","body":2687,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kanetsugu-aizu-residence":{"row":209,"role":"X","href":"https://www.thr.mlit.go.jp/koriyama/top/menu/route/32.html","replace":null,"pos":1703,"posVersion":"v2","body":2666,"bodyVersion":"v3","credit":null},
 "sg2site-kanetsugu-hasedo":{"row":210,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000093000.html","replace":null,"pos":1704,"posVersion":"v2","body":2704,"bodyVersion":"v3","credit":"poi"},
 "sg2site-kanetsugu-dike":{"row":211,"role":"X","href":"https://www.city.yonezawa.yamagata.jp/category/kanko_iju/2/5108.html","replace":null,"pos":1705,"posVersion":"v2","body":2668,"bodyVersion":"v3","credit":null},
 "sg2site-kanetsugu-guns":{"row":212,"role":"X","href":"https://www.city.yonezawa.yamagata.jp/category/kanko_iju/2/5141.html","replace":null,"pos":1706,"posVersion":"v2","body":3151,"bodyVersion":"v3","credit":null},
 "sg2site-kanetsugu-grave":{"row":213,"role":"X","href":"https://www.pref.yamagata.jp/cgi-bin/yamagata-takara/?id=1591&m=detail","replace":null,"pos":1707,"posVersion":"v2","body":2667,"bodyVersion":"v3","credit":null},
 "sg2site-katsuie-kamewari":{"row":214,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000206700.html","replace":null,"pos":1708,"posVersion":"v2","body":3290,"bodyVersion":"v3","credit":"poi"},
 "sg2site-katsuie-kitanosho":{"row":215,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/18/180000100000.html","replace":null,"pos":1709,"posVersion":"v2","body":3293,"bodyVersion":"v3","credit":"poi"},
 "sg2site-katsuie-tsukumo":{"row":216,"role":"X","href":"https://www.nihonisan-ishigatari.jp/heritage/detail.php?id=14","replace":null,"pos":1710,"posVersion":"v2","body":3294,"bodyVersion":"v3","credit":null},
 "sg2site-katsuie-uozu":{"row":217,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/16/160000060900.html","replace":null,"pos":1711,"posVersion":"v2","body":3295,"bodyVersion":"v3","credit":"poi"},
 "sg2site-katsuie-genba":{"row":218,"role":"X","href":"https://bunkazai.pref.fukui.lg.jp/search_category/content?detail_id=609-0","replace":null,"pos":1712,"posVersion":"v2","body":3296,"bodyVersion":"v3","credit":null},
 "sg2site-katsuie-saikoji":{"row":219,"role":"X","href":"https://fuku-iro.jp/spot/detail_10206.html","replace":null,"pos":1713,"posVersion":"v2","body":3297,"bodyVersion":"v3","credit":null},
 "sg2site-ujimasa-sekiyado":{"row":220,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000047300.html","replace":null,"pos":1714,"posVersion":"v2","body":4144,"bodyVersion":"v4","credit":"poi"},
 "sg2site-ujimasa-nagurumi":{"row":221,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/10/100000033200.html","replace":null,"pos":1715,"posVersion":"v2","body":1715,"bodyVersion":"v2","credit":"poi"},
 "sg2site-ujimasa-hachigata":{"row":222,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/11/110000238300.html","replace":null,"pos":1716,"posVersion":"v2","body":2677,"bodyVersion":"v3","credit":"poi"},
 "sg2site-ujimasa-tamura":{"row":223,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct/resource/14/140000217700.html","replace":null,"pos":1717,"posVersion":"v2","body":1717,"bodyVersion":"v2","credit":"nrct"},
 "sg2site-ujimasa-grave":{"row":224,"role":"X","href":"https://www.city.odawara.kanagawa.jp/field/lifelong/property/cultural/historic/s-uzimasa.html","replace":null,"pos":1718,"posVersion":"v2","body":1718,"bodyVersion":"v2","credit":null},
 "sg2site-a-shiojiri-nagaisaka":{"row":225,"role":"X","href":"https://www.city.shiojiri.lg.jp/soshiki/35/3946.html","replace":null,"pos":1719,"posVersion":"v2","body":2634,"bodyVersion":"v3","credit":null},
 "sg2site-a-shinano-zenkoji":{"row":226,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000298900.html","replace":null,"pos":1720,"posVersion":"v2","body":2698,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-kai-zenkoji":{"row":227,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000088300.html","replace":null,"pos":1721,"posVersion":"v2","body":2647,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-kenshin-kyoto-gosho":{"row":228,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000202000.html","replace":null,"pos":1722,"posVersion":"v2","body":2885,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-maeda-moribe":{"row":229,"role":"X","href":"https://www.town.anpachi.lg.jp/0000000392.html","replace":null,"pos":1723,"posVersion":"v2","body":2847,"bodyVersion":"v3","credit":null},
 "sg2site-a-watarigawa-monument":{"row":230,"role":"X","href":"https://www.shimanto-kankou.com/kunekune/archives/spot/286","replace":null,"pos":1724,"posVersion":"v2","body":3320,"bodyVersion":"v3","credit":null},
 "sg2site-a-naoe-uroko-yashiki":{"row":231,"role":"X","href":"https://www.pref.yamagata.jp/documents/4922/09_tokyonoyamagata2019010.pdf","replace":null,"pos":2656,"posVersion":"v4","body":2656,"bodyVersion":"v4","credit":null},
 "sg2site-a-tedorigawa-monument":{"row":232,"role":"X","href":"https://www.hot-ishikawa.jp/spot/detail_13448.html","replace":null,"pos":1725,"posVersion":"v2","body":3321,"bodyVersion":"v3","credit":null},
 "sg2site-kanbei-aga":{"row":233,"role":"X","href":"https://www.himeji-kanko.jp/fc/article.php?eid=00117","replace":null,"pos":2011,"posVersion":"v2","body":4648,"bodyVersion":"v3","credit":null},
 "sg2site-mogami-yamagata-castle":{"row":234,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000085500.html","replace":null,"pos":2000,"posVersion":"v2","body":2653,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mogami-sakenobe":{"row":235,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000166300.html","replace":null,"pos":2001,"posVersion":"v2","body":2719,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mogami-yachi":{"row":236,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000130400.html","replace":null,"pos":2002,"posVersion":"v2","body":2665,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mogami-tendo":{"row":237,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000110400.html","replace":null,"pos":2004,"posVersion":"v2","body":2669,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mogami-senshoji":{"row":238,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000086300.html","replace":null,"pos":2006,"posVersion":"v2","body":2661,"bodyVersion":"v3","credit":"poi"},
 "sg2site-mogami-kitadate":{"row":239,"role":"X","href":"https://www.maff.go.jp/tohoku/nouson/kokuei/mogami_karyu/history.html","replace":null,"pos":2008,"posVersion":"v2","body":2733,"bodyVersion":"v3","credit":null},
 "sg2site-takamoto-itsukushima-tenjin":{"row":240,"role":"X","href":"https://www.miyajima.or.jp/history/chronology.html","replace":null,"pos":2034,"posVersion":"v2","body":2645,"bodyVersion":"v3","credit":null},
 "sg2site-takamoto-sasabe-death":{"row":241,"role":"X","href":"https://www.akitakata.jp/ja/shisei/section/kyouiku/shisekibunkazai/cultural_asset/shiseki_shi/mouritakamotoseikyo/","replace":null,"pos":2035,"posVersion":"v2","body":2684,"bodyVersion":"v3","credit":null},
 "sg2site-terumoto-hiroshima-castle":{"row":242,"role":"X","href":"https://museums.yamato-kenkou.com/hiroshima/hiroshima-castle/","replace":null,"pos":2036,"posVersion":"v2","body":2734,"bodyVersion":"v3","credit":null},
 "sg2site-terumoto-hagi-castle":{"row":243,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/36/360000213000.html","replace":null,"pos":2037,"posVersion":"v2","body":2728,"bodyVersion":"v3","credit":"poi"},
 "sg2site-tadakatsu-birth-okazaki":{"row":244,"role":"X","href":"https://www.city.okazaki.lg.jp/bunka/torikumi_bunka/1004568/1004592/1004726/1004739.html","replace":null,"pos":2042,"posVersion":"v2","body":2426,"bodyVersion":"v3","credit":null},
 "sg2site-tadakatsu-hitokotozaka":{"row":245,"role":"X","href":"https://kanko-iwata.jp/spot/tanoshimu-2454/","replace":null,"pos":2043,"posVersion":"v2","body":2430,"bodyVersion":"v3","credit":null},
 "sg2site-tadakatsu-otaki-castle":{"row":246,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000312500.html","replace":null,"pos":2044,"posVersion":"v2","body":2427,"bodyVersion":"v3","credit":"poi"},
 "sg2site-tadakatsu-kuwana-castle":{"row":247,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/24/240000030500.html","replace":null,"pos":2046,"posVersion":"v2","body":2428,"bodyVersion":"v3","credit":"poi"},
 "sg2site-tadakatsu-jodoji":{"row":248,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/24/240000033000.html","replace":null,"pos":2047,"posVersion":"v2","body":4650,"bodyVersion":"v4","credit":"poi"},
 "sg2site-masayuki-unnozuka":{"row":249,"role":"X","href":"https://www.city.numata.gunma.jp/kyouiku/bunkazai/ichiran/shi/1000880.html","replace":null,"pos":2055,"posVersion":"v2","body":3152,"bodyVersion":"v3","credit":null},
 "sg2site-mogami-sagae":{"row":250,"role":"excluded","href":null,"replace":null,"pos":2003,"posVersion":"v2","body":2638,"bodyVersion":"v3","credit":null},
 "sg2site-tadakatsu-ryougenji":{"row":251,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000313400.html","replace":null,"pos":2045,"posVersion":"v2","body":2045,"bodyVersion":"v2","credit":"poi"},
 "sg2site-nobuyuki-numata-castle":{"row":252,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/10/100000036700.html","replace":null,"pos":2048,"posVersion":"v2","body":2446,"bodyVersion":"v3","credit":"poi"},
 "sg2site-nobuyuki-inubushi-yakushido":{"row":253,"role":"X","href":"https://sano-kankokk.jp/?sightseeing=%E7%8A%AC%E4%BC%8F%E6%96%B0%E7%94%BA%E8%96%AC%E5%B8%AB%E5%A0%82","replace":null,"pos":2049,"posVersion":"v2","body":2447,"bodyVersion":"v3","credit":null},
 "sg2site-nobuyuki-chokokuji-reido":{"row":254,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000327600.html","replace":null,"pos":2051,"posVersion":"v2","body":2448,"bodyVersion":"v3","credit":"poi"},
 "sg2site-nobuyuki-daihoji-tomb":{"row":255,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000333000.html","replace":null,"pos":2052,"posVersion":"v2","body":2449,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshiteru-bueijin":{"row":256,"role":"X","href":"https://www2.city.kyoto.lg.jp/somu/rekishi/fm/ishibumi/html/ka080.html","replace":null,"pos":2026,"posVersion":"v2","body":3308,"bodyVersion":"v3","credit":null},
 "sg2site-yoshiteru-nakao":{"row":257,"role":"X","href":"https://www.tachibana-u.ac.jp/documents_and_works/page16.html","replace":null,"pos":3565,"posVersion":"v5","body":3565,"bodyVersion":"v5","credit":null},
 "sg2site-yoshiteru-kogenin":{"row":258,"role":"excluded","href":null,"replace":null,"pos":2028,"posVersion":"v2","body":2903,"bodyVersion":"v3","credit":null},
 "sg2site-mogami-jugorigahara":{"row":259,"role":"X","href":"https://www.pref.yamagata.jp/cgi-bin/yamagata-takara/?id=1612&m=detail","replace":null,"pos":2005,"posVersion":"v2","body":2655,"bodyVersion":"v3","credit":null},
 "sg2site-mogami-kouzenji":{"row":260,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000088200.html","replace":null,"pos":2007,"posVersion":"v2","body":2646,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-mogami-risshakuji":{"row":261,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000100200.html","replace":null,"pos":2009,"posVersion":"v2","body":2009,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-iehisa-kushikino-castle":{"row":262,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/47/470000098300.html","replace":null,"pos":2071,"posVersion":"v2","body":4135,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-iehisa-takaharu-castle":{"row":263,"role":"Y","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/46/index.html","replace":null,"pos":2072,"posVersion":"v2","body":4136,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-iehisa-mie-matsuo-castle":{"row":264,"role":"X","href":"https://www.bungo-ohno.jp/docs/2015022000585/","replace":null,"pos":2073,"posVersion":"v2","body":4137,"bodyVersion":"v3","credit":null},
 "sg2site-rikyu-sakai-residence":{"row":265,"role":"excluded","href":null,"replace":null,"pos":2063,"posVersion":"v2","body":3319,"bodyVersion":"v3","credit":null},
 "sg2site-rikyu-taian":{"row":266,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000080100.html","replace":null,"pos":2065,"posVersion":"v2","body":4139,"bodyVersion":"v3","credit":"poi"},
 "sg2site-rikyu-juraku-residence":{"row":267,"role":"X","href":"https://www2.city.kyoto.lg.jp/html/somu/rekishi/fm/ishibumi/html/ka121.html","replace":null,"pos":2066,"posVersion":"v2","body":4140,"bodyVersion":"v3","credit":null},
 "sg2site-rikyu-daitokuji-sanmon":{"row":268,"role":"X","href":"https://ja.kyoto.travel/tourism/single01.php?category_id=7&tourism_id=410","replace":null,"pos":2067,"posVersion":"v2","body":4141,"bodyVersion":"v3","credit":null},
 "sg2site-terumoto-tenjuin-grave":{"row":269,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/36/360000214000.html","replace":null,"pos":2038,"posVersion":"v3","body":2716,"bodyVersion":"v4","credit":"poi"},
 "sg2site-nagamasa-norada":{"row":270,"role":"excluded","href":null,"replace":null,"pos":2012,"posVersion":"v2","body":3298,"bodyVersion":"v3","credit":null},
 "sg2site-nagamasa-yokoyama":{"row":271,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000336300.html","replace":null,"pos":2013,"posVersion":"v2","body":3299,"bodyVersion":"v3","credit":"poi"},
 "sg2site-nagamasa-yamamotoyama":{"row":272,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000352500.html","replace":null,"pos":2014,"posVersion":"v2","body":3300,"bodyVersion":"v3","credit":"poi"},
 "sg2site-nagamasa-toragozen":{"row":273,"role":"X","href":"https://www.biwako-visitors.jp/spot/detail/852/","replace":null,"pos":2015,"posVersion":"v2","body":2015,"bodyVersion":"v2","credit":null},
 "sg2site-nagamasa-tokushoji":{"row":274,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000326700.html","replace":null,"pos":2016,"posVersion":"v2","body":3301,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshiaki-honkokuji":{"row":275,"role":"excluded","href":null,"replace":null,"pos":2018,"posVersion":"v2","body":3302,"bodyVersion":"v3","credit":null},
 "sg2site-yoshiaki-old-nijo":{"row":276,"role":"X","href":"https://www.kyoto-be.ne.jp/bunkazai/cms/?p=2267","replace":null,"pos":2019,"posVersion":"v2","body":3303,"bodyVersion":"v3","credit":null},
 "sg2site-yoshiaki-makishima":{"row":277,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000075700.html","replace":null,"pos":2020,"posVersion":"v2","body":3304,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshiaki-wakae":{"row":278,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/28/280000304400.html","replace":null,"pos":2021,"posVersion":"v2","body":3305,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshiaki-yura-koukokuji":{"row":279,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/31/310000197800.html","replace":null,"pos":2022,"posVersion":"v2","body":3306,"bodyVersion":"v3","credit":"poi"},
 "sg2site-yoshiaki-komatsu":{"row":280,"role":"X","href":"https://www.fukuyama-kanko.com/travel/tourist/detail.php?id=108","replace":null,"pos":2023,"posVersion":"v2","body":2023,"bodyVersion":"v2","credit":null},
 "sg2site-yoshiaki-tomo-castle":{"row":281,"role":"excluded","href":null,"replace":null,"pos":2024,"posVersion":"v2","body":3307,"bodyVersion":"v3","credit":null},
 "sg2site-yoshiaki-jokokuji":{"row":282,"role":"X","href":"https://fukubun.net/collection/381","replace":null,"pos":2025,"posVersion":"v2","body":2025,"bodyVersion":"v2","credit":null},
 "sg2site-yoshiteru-kutsuki-garden":{"row":283,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000398900.html","replace":null,"pos":2027,"posVersion":"v2","body":3310,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motoharu-hino":{"row":284,"role":"X","href":"https://gosenzo.net/yamajiro/2022/02/11/%E3%80%90%E5%BA%83%E5%B3%B6%E7%9C%8C%E3%80%91%E6%97%A5%E5%B1%B1%E5%9F%8E%E3%80%90%E5%B1%B1%E7%9C%8C%E9%83%A1%E5%8C%97%E5%BA%83%E5%B3%B6%E7%94%BA%E6%96%B0%E5%BA%84%E3%80%91/","replace":null,"pos":2029,"posVersion":"v2","body":2727,"bodyVersion":"v3","credit":null},
 "sg2site-motoharu-residence":{"row":285,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/35/350000255000.html","replace":null,"pos":2030,"posVersion":"v2","body":2715,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motoharu-grave":{"row":286,"role":"X","href":"https://www.japan47go.travel/ja/detail/b541da96-716b-46e5-8bc2-d3c3ea8dd842","replace":null,"pos":2031,"posVersion":"v2","body":2031,"bodyVersion":"v2","credit":null},
 "sg2site-motoharu-kozuki":{"row":287,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/29/290000671400.html","replace":null,"pos":2032,"posVersion":"v2","body":3311,"bodyVersion":"v3","credit":"poi"},
 "sg2site-motoharu-kokura-old":{"row":288,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000384800.html","replace":null,"pos":2033,"posVersion":"v2","body":3518,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masakage-kanbara-castle":{"row":289,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/22/220000144600.html","replace":null,"pos":2039,"posVersion":"v2","body":2412,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masakage-nagashino-castle":{"row":290,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/23/230000453200.html","replace":null,"pos":2040,"posVersion":"v2","body":2040,"bodyVersion":"v2","credit":"poi"},
 "sg2site-masakage-memorial-shitaragahara":{"row":291,"role":"X","href":"https://www.higashimikawa.pref.aichi.jp/busyo/spot60.html","replace":null,"pos":2041,"posVersion":"v2","body":2413,"bodyVersion":"v3","credit":null},
 "sg2site-nobuyuki-shogakuji-komatsu":{"row":292,"role":"excluded","href":null,"replace":null,"pos":2050,"posVersion":"v2","body":2050,"bodyVersion":"v2","credit":null},
 "sg2site-masayuki-yakata":{"row":293,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000060500.html","replace":null,"pos":2053,"posVersion":"v2","body":3519,"bodyVersion":"v3","credit":"poi"},
 "sg2site-masayuki-honjo":{"row":294,"role":"X","href":"https://museum.umic.jp/bunkazai/document/dot116.php","replace":null,"pos":2054,"posVersion":"v2","body":3520,"bodyVersion":"v3","credit":null},
 "sg2site-masayuki-hasedera-tomb":{"row":295,"role":"excluded","href":null,"replace":null,"pos":2056,"posVersion":"v2","body":3521,"bodyVersion":"v3","credit":null},
 "sg2site-sakon-tsubai":{"row":296,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000025400.html","replace":null,"pos":2057,"posVersion":"v2","body":3312,"bodyVersion":"v3","credit":"poi"},
 "sg2site-sakon-seiryoji":{"row":297,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000282700.html","replace":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000282700.html。CODH","pos":2058,"posVersion":"v2","body":4651,"bodyVersion":"v4","credit":"poi"},
 "sg2site-sakon-kuisegawa":{"row":298,"role":"X","href":"https://www.kankou-gifu.jp/spot/detail_6452.html","replace":null,"pos":2059,"posVersion":"v2","body":3314,"bodyVersion":"v3","credit":null},
 "sg2site-sakon-sekigahara":{"row":299,"role":"X","href":"https://www.kankou-gifu.jp/spot/detail_6734.html","replace":null,"pos":2060,"posVersion":"v2","body":3315,"bodyVersion":"v3","credit":null},
 "sg2site-iehisa-sadowara":{"row":300,"role":"hold","href":null,"replace":null,"pos":2061,"posVersion":"v2","body":3316,"bodyVersion":"v3","credit":null},
 "sg2site-iehisa-okitanawate":{"row":301,"role":"X","href":"https://www.city.shimabara.lg.jp/rekishi/page2793.html","replace":null,"pos":2062,"posVersion":"v2","body":3317,"bodyVersion":"v3","credit":null},
 "sg2site-a-muromachi-stones":{"row":302,"role":"X","href":"https://www2.city.kyoto.lg.jp/somu/rekishi/fm/ishibumi/html/ka041.html","replace":null,"pos":2069,"posVersion":"v2","body":3322,"bodyVersion":"v3","credit":null},
 "sg2site-a-terumoto-shirakami-shrine-20261109":{"row":303,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/35/350000208400.html","replace":null,"pos":2074,"posVersion":"v2","body":2074,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-iehisa-hioki-baitenji-20261109":{"row":304,"role":"X","href":"https://www.city.hioki.kagoshima.jp/bunkazai/kurashi/kosodate-kyoiku/shakaikyoiku/bunkazai/fukiage/baitenjiato.html","replace":null,"pos":2075,"posVersion":"v2","body":2075,"bodyVersion":"v2","credit":null},
 "sg2site-a-rikyu-shokokuji-20261109":{"row":305,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/27/270000204100.html","replace":null,"pos":2076,"posVersion":"v2","body":4145,"bodyVersion":"v4","credit":"poi"},
 "sg2site-shingen-yogaizan":{"row":306,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000084000.html","replace":null,"pos":2010,"posVersion":"v2","body":2708,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-joun-iwaya-20261111":{"row":307,"role":"hold","href":null,"replace":null,"pos":2081,"posVersion":"v2","body":4146,"bodyVersion":"v3","credit":null},
 "sg2site-a-kazumasu-kanie-20261111":{"row":308,"role":"X","href":"https://www.kaninavi.jp/gallery/gallery-552/","replace":null,"pos":3566,"posVersion":"v5","body":3566,"bodyVersion":"v5","credit":null},
 "sg2site-a-kazumasu-choshoji-20261111":{"row":309,"role":"excluded","href":null,"replace":null,"pos":2082,"posVersion":"v2","body":3329,"bodyVersion":"v3","credit":null},
 "sg2site-a-katsuyori-akechi-20261111":{"row":310,"role":"hold","href":null,"replace":null,"pos":2084,"posVersion":"v2","body":4147,"bodyVersion":"v3","credit":null},
 "sg2site-a-katsuyori-shinpu-20261111":{"row":311,"role":"hold","href":null,"replace":null,"pos":2085,"posVersion":"v2","body":4148,"bodyVersion":"v3","credit":null},
 "sg2site-a-katsuyori-keitokuin-20261111":{"row":312,"role":"hold","href":null,"replace":null,"pos":2086,"posVersion":"v2","body":4149,"bodyVersion":"v4","credit":null},
 "sg2site-a-nobutora-iidagawara-20261111":{"row":313,"role":"Y","href":"https://kotobank.jp/word/飯田河原古戦場跡-3057177","replace":null,"pos":2232,"posVersion":"v3","body":4150,"bodyVersion":"v4","credit":null},
 "sg2site-a-nobutora-kamijogawara-20261111":{"row":314,"role":"Y","href":"https://kotobank.jp/word/飯田河原古戦場跡-3057177","replace":null,"pos":2233,"posVersion":"v3","body":4151,"bodyVersion":"v4","credit":null},
 "sg2site-a-nobutora-daisenji-20261111":{"row":315,"role":"hold","href":null,"replace":null,"pos":2087,"posVersion":"v2","body":3522,"bodyVersion":"v3","credit":null},
 "sg2site-a-nobutora-keisenin-20261111":{"row":316,"role":"hold","href":null,"replace":null,"pos":2088,"posVersion":"v2","body":4152,"bodyVersion":"v3","credit":null},
 "sg2site-a-takeda-nobushige-tenkyuji-20261111":{"row":317,"role":"excluded","href":null,"replace":null,"pos":2089,"posVersion":"v2","body":4153,"bodyVersion":"v4","credit":null},
 "sg2site-a-hanbei-omido-birth-20261111":{"row":318,"role":"X","href":"https://www.kankou-gifu.jp/spot/detail_7117.html","replace":null,"pos":3567,"posVersion":"v5","body":3567,"bodyVersion":"v5","credit":null},
 "sg2site-a-hanbei-bodaizan-20261111":{"row":319,"role":"hold","href":null,"replace":null,"pos":2090,"posVersion":"v2","body":4154,"bodyVersion":"v3","credit":null},
 "sg2site-a-hanbei-hirai-camp-20261111":{"row":320,"role":"X","href":"https://www.city.miki.lg.jp/site/mikirekishishiryokan/3014.html","replace":null,"pos":3568,"posVersion":"v5","body":3568,"bodyVersion":"v5","credit":null},
 "sg2site-a-hanbei-hirai-grave-20261111":{"row":321,"role":"X","href":"https://www.kita-harima.jp/spot/94/","replace":null,"pos":3569,"posVersion":"v5","body":3569,"bodyVersion":"v5","credit":null},
 "sg2site-a-hanbei-zendoji-20261111":{"row":322,"role":"excluded","href":null,"replace":null,"pos":2091,"posVersion":"v2","body":3335,"bodyVersion":"v3","credit":null},
 "sg2site-a-hanbei-gomyo-inari-20261111":{"row":323,"role":"X","href":"https://www.nisimino.com/nisimino/tokusyu/taiga/","replace":null,"pos":3570,"posVersion":"v5","body":3570,"bodyVersion":"v5","credit":null},
 "sg2site-a-dosetsu-tachibanajo-20261111":{"row":324,"role":"hold","href":null,"replace":null,"pos":2092,"posVersion":"v2","body":4155,"bodyVersion":"v3","credit":null},
 "sg2site-a-dosetsu-baigakuji-20261111":{"row":325,"role":"hold","href":null,"replace":null,"pos":2093,"posVersion":"v2","body":4652,"bodyVersion":"v4","credit":null},
 "sg2site-a-muneshige-takatorii-20261111":{"row":326,"role":"excluded","href":null,"replace":null,"pos":2094,"posVersion":"v2","body":3338,"bodyVersion":"v3","credit":null},
 "sg2site-a-muneshige-otsu-20261111":{"row":327,"role":"hold","href":null,"replace":null,"pos":2095,"posVersion":"v2","body":3339,"bodyVersion":"v3","credit":null},
 "sg2site-a-muneshige-terayama-20261111":{"row":328,"role":"X","href":"https://www.town.tanagura.fukushima.jp/kasseika-kannkoubussann/kanko/rekishi-bunka/page000304.html","replace":null,"pos":3571,"posVersion":"v5","body":3571,"bodyVersion":"v5","credit":null},
 "sg2site-a-muneshige-hara-20261111":{"row":329,"role":"hold","href":null,"replace":null,"pos":2096,"posVersion":"v2","body":3342,"bodyVersion":"v3","credit":null},
 "sg2site-a-muneshige-fukugonji-20261111":{"row":330,"role":"hold","href":null,"replace":null,"pos":2097,"posVersion":"v2","body":3343,"bodyVersion":"v3","credit":null},
 "sg2site-a-kazumasu-yadacastle-20261111":{"row":331,"role":"hold","href":null,"replace":null,"pos":2098,"posVersion":"v2","body":4157,"bodyVersion":"v3","credit":null},
 "sg2site-a-muneshige-old-kotokuji-20261111":{"row":332,"role":"X","href":"https://www.city.taito.lg.jp/gakushu/shogaigakushu/shogaigakushusisetsu/syougaigakusyuucente/centernews/R7Centernews.files/2025.9.pdf","replace":null,"pos":2239,"posVersion":"v3","body":2239,"bodyVersion":"v3","credit":null},
 "sg2site-shingen-komaba":{"row":333,"role":"excluded","href":null,"replace":null,"pos":2077,"posVersion":"v1","body":2077,"bodyVersion":"v1","credit":null},
 "sg2site-kenshin-tsumeyama":{"row":334,"role":"X","href":"https://www.city.nagano.nagano.jp/n205100/contents/p003148.html","replace":null,"pos":2078,"posVersion":"v1","body":2078,"bodyVersion":"v1","credit":null},
 "sg2site-kanbei-aoyama":{"row":335,"role":"X","href":"https://www.aoyamagolf.com/kosenjyo/","replace":null,"pos":2079,"posVersion":"v1","body":3263,"bodyVersion":"v2","credit":null},
 "sg2site-kanbei-soufuku":{"row":336,"role":"excluded","href":null,"replace":null,"pos":2080,"posVersion":"v1","body":2080,"bodyVersion":"v1","credit":null},
 "sg2site-a-muneshige-nerima-current-kotokuji-20261111":{"row":337,"role":"X","href":"https://www.city.nerima.tokyo.jp/kankomoyoshi/annai/rekishiwoshiru/rekishibunkazai/kakarikara/kokuchi.html","replace":null,"pos":2099,"posVersion":"v1","body":2099,"bodyVersion":"v1","credit":null},
 "sg2site-a-takatora-iga-ueno-20261114":{"row":338,"role":"X","href":"https://www.info.city.tsu.mie.jp/kosodate_kyouiku/kyouikuiinkai/1004357/1004663/1004713/1004735.html","replace":null,"pos":2913,"posVersion":"v2","body":2913,"bodyVersion":"v2","credit":null},
 "sg2site-a-audit-nabe-ise-shrine-20261114":{"row":339,"role":"X","href":"https://crd.ndl.go.jp/reference/entry/index.php?id=1000247517&page=ref_view","replace":null,"pos":3593,"posVersion":"v3","body":3593,"bodyVersion":"v3","credit":null},
 "sg2site-a-takatora-uwajima-20261114":{"row":340,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000240200.html","replace":null,"pos":2910,"posVersion":"v2","body":2910,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-sorin-usuki-castle-20261114":{"row":341,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/45/450000220800.html","replace":null,"pos":3591,"posVersion":"v3","body":4172,"bodyVersion":"v4","credit":"poi"},
 "sg2site-a-miy-koshimizu-20261114":{"row":342,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/29/290000072700.html","replace":null,"pos":3681,"posVersion":"v2","body":3681,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-miy-akutagawa-20261114":{"row":343,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/9860-%E8%8A%A5%E5%B7%9D%E5%B1%B1%E5%9F%8E.html","replace":null,"pos":3585,"posVersion":"v3","body":4169,"bodyVersion":"v4","credit":null},
 "sg2site-a-kaki-castle-20261114":{"row":344,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/15/150000067300.html","replace":null,"pos":2254,"posVersion":"v1","body":4170,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-shigezane-kakuda-20261112":{"row":345,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000022700.html","replace":null,"pos":2241,"posVersion":"v2","body":4159,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-tamenobu-kakushu-20261112":{"row":346,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/02/020000183800.html","replace":null,"pos":2247,"posVersion":"v2","body":2247,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-murakami-katsurao-20261114":{"row":347,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000293600.html","replace":null,"pos":2259,"posVersion":"v1","body":3701,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-tamenobu-iwakisan-20261112":{"row":348,"role":"X","href":"https://kenshi-archives.pref.aomori.lg.jp/il/meta_pub/G0000004pic_07580-04","replace":null,"pos":2249,"posVersion":"v2","body":4164,"bodyVersion":"v3","credit":null},
 "sg2site-a-joun-1583-konomi-20261113":{"row":349,"role":"X","href":"https://www.city.munakata.lg.jp/kanko/kiji0032483/index.html","replace":null,"pos":3577,"posVersion":"v4","body":3577,"bodyVersion":"v4","credit":null},
 "sg2site-a-tamenobu-kunohe-20261112":{"row":350,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/03/030000207100.html","replace":null,"pos":3573,"posVersion":"v4","body":3573,"bodyVersion":"v4","credit":"poi"},
 "sg2site-a-kunohe-kubizuka-20261114":{"row":351,"role":"X","href":"https://www.pref.iwate.jp/kenpoku/nino_chiiki/1053577/1053581/index.html","replace":null,"pos":3583,"posVersion":"v2","body":3583,"bodyVersion":"v2","credit":null},
 "sg2site-a-kunohe-sanohazama-20261114":{"row":352,"role":"X","href":"https://www.pref.iwate.jp/kenpoku/nino_chiiki/1053577/1053581/index.html","replace":null,"pos":3527,"posVersion":"v2","body":3527,"bodyVersion":"v2","credit":null},
 "sg2site-a-kiyomasa-kumamoto-castle-20261115":{"row":353,"role":"X","href":"https://castle.kumamoto-guide.jp/news/detail/1459","replace":null,"pos":3597,"posVersion":"v2","body":3597,"bodyVersion":"v2","credit":null},
 "sg2site-a-kunohe-kumanodate-20261114":{"row":354,"role":"X","href":"https://www.vill.kunohe.iwate.jp/docs/204.html","replace":null,"pos":3584,"posVersion":"v2","body":3584,"bodyVersion":"v2","credit":null},
 "sg2site-a-junkei-koriyama-20261112":{"row":355,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/95001748-%E9%83%A1%E5%B1%B1%E5%9F%8E%E8%B7%A1.html","replace":null,"pos":2190,"posVersion":"v1","body":4165,"bodyVersion":"v2","credit":null},
 "sg2site-a-tamenobu-hirosaki-20261112":{"row":356,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/02/020000160800.html","replace":null,"pos":2248,"posVersion":"v2","body":4163,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-takanobu-imayama-20261113":{"row":357,"role":"X","href":"https://www.saga-otakara.jp/search/detail.html?cultureId=2220","replace":null,"pos":3596,"posVersion":"v2","body":3596,"bodyVersion":"v2","credit":null},
 "sg2site-a-takatora-imabari-20261114":{"row":358,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000087300.html","replace":null,"pos":2911,"posVersion":"v2","body":2911,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-nanbu-sannohe-20261114":{"row":359,"role":"X","href":"https://www.town.sannohe.aomori.jp/soshiki/machidukuri/kankou/1/204.html","replace":null,"pos":2198,"posVersion":"v1","body":4168,"bodyVersion":"v2","credit":null},
 "sg2site-a-sue-wakayama-20261114":{"row":360,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/36/360000080000.html","replace":null,"pos":3589,"posVersion":"v3","body":3589,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-junkei-shigisan-20261112":{"row":361,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/30/300000020100.html","replace":null,"pos":4925,"posVersion":"v5","body":4925,"bodyVersion":"v5","credit":"poi"},
 "sg2site-a-haruhisa-shingu-20261113":{"row":362,"role":"X","href":"https://www.pref.shimane.lg.jp/life/bunka/bunkazai/event/plusonline/online2.data/1kou.pdf","replace":null,"pos":3581,"posVersion":"v3","body":3581,"bodyVersion":"v3","credit":null},
 "sg2site-a-takanobu-mizugae-20261113":{"row":363,"role":"X","href":"https://www.city.saga.lg.jp/material/files/group/63/s26052_20101216041834.pdf","replace":null,"pos":3578,"posVersion":"v3","body":3578,"bodyVersion":"v3","credit":null},
 "sg2site-a-nanbu-seijuji-20261114":{"row":364,"role":"X","href":"https://www.town.aomori-nanbu.lg.jp/page/1378.html","replace":null,"pos":3598,"posVersion":"v3","body":3598,"bodyVersion":"v3","credit":null},
 "sg2site-a-tamenobu-ishikawa-20261112":{"row":365,"role":"X","href":"https://arealog.net/572240/","replace":null,"pos":2935,"posVersion":"v2","body":2935,"bodyVersion":"v2","credit":null},
 "sg2site-a-muneshige-akadate-20261111":{"row":366,"role":"X","href":"https://www.town.tanagura.fukushima.jp/data/doc/1748234952_doc_28_0.pdf","replace":null,"pos":2238,"posVersion":"v2","body":4158,"bodyVersion":"v3","credit":null},
 "sg2site-a-takanobu-muranaka-20261113":{"row":367,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/42/420000068600.html","replace":null,"pos":2195,"posVersion":"v1","body":4167,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-kita-taki-residence-20261114":{"row":368,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/103201-%E5%A4%9A%E6%B0%97%E5%8C%97%E7%95%A0%E6%B0%8F%E9%81%BA%E8%B7%A1%EF%BC%88%E5%8C%97%E7%95%A0%E6%B0%8F%E9%A4%A8%E8%B7%A1%EF%BC%89.html","replace":null,"pos":3588,"posVersion":"v3","body":3588,"bodyVersion":"v3","credit":null},
 "sg2site-a-junkei-tamon-20261112":{"row":369,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/30/300000272000.html","replace":null,"pos":2188,"posVersion":"v1","body":2188,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-satake-ota-20261113":{"row":370,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/141332-%E5%A4%AA%E7%94%B0%E5%9F%8E%E8%B7%A1.html","replace":null,"pos":2193,"posVersion":"v1","body":2193,"bodyVersion":"v1","credit":null},
 "sg2site-a-tamenobu-oura-20261112":{"row":371,"role":"X","href":"https://www.city.hirosaki.aomori.jp/gikai/R3-1-4yosankessan.pdf","replace":null,"pos":2934,"posVersion":"v2","body":2934,"bodyVersion":"v2","credit":null},
 "sg2site-a-shigezane-omori-20261112":{"row":372,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/07/070000213200.html","replace":null,"pos":2240,"posVersion":"v2","body":2240,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-yoshitaka-ouchi-20261113":{"row":373,"role":"X","href":"https://gosenzo.net/yamajiro/2025/06/07/%E3%80%90%E5%B1%B1%E5%8F%A3%E7%9C%8C%E3%80%91%E5%A4%A7%E5%86%85%E6%B0%8F%E9%A4%A8%E8%B7%A1%E3%80%90%E5%B1%B1%E5%8F%A3%E5%B8%82%E5%A4%A7%E6%AE%BF%E5%A4%A7%E8%B7%AF%E3%80%91/","replace":null,"pos":3579,"posVersion":"v3","body":3579,"bodyVersion":"v3","credit":null},
 "sg2site-a-yoshitaka-taineiji-20261113":{"row":374,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/36/360000186500.html","replace":null,"pos":3580,"posVersion":"v3","body":3580,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-sorin-funai-residence-20261114":{"row":375,"role":"X","href":"https://www.city.oita.oita.jp/o204/20200605teienopen/2000605teienopen.html","replace":null,"pos":3599,"posVersion":"v2","body":3599,"bodyVersion":"v2","credit":null},
 "sg2site-a-junkei-tatsuichi-20261112":{"row":376,"role":"X","href":"https://kojousi.sakura.ne.jp/kojousi.tatsuichi.htm","replace":null,"pos":3574,"posVersion":"v2","body":3574,"bodyVersion":"v2","credit":null},
 "sg2site-a-yoshitaka-tsukiyama-20261113":{"row":377,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/36/360000098700.html","replace":null,"pos":2196,"posVersion":"v1","body":4653,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-takatora-tsu-20261114":{"row":378,"role":"X","href":"https://www.info.city.tsu.mie.jp/kosodate_kyouiku/kyouikuiinkai/1004357/1004663/1004713/1004735.html","replace":null,"pos":2912,"posVersion":"v2","body":2912,"bodyVersion":"v2","credit":null},
 "sg2site-a-junkei-denkoji-20261112":{"row":379,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/30/300000249000.html","replace":null,"pos":2192,"posVersion":"v1","body":2192,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-haruhisa-grave-20261113":{"row":380,"role":"X","href":"https://www.kankou-shimane.com/destination/21340","replace":null,"pos":2299,"posVersion":"v1","body":2299,"bodyVersion":"v1","credit":null},
 "sg2site-a-junkei-grave-20261112":{"row":381,"role":"X","href":"https://www.yk-kankou.jp/spotDetail.html?cid=40","replace":null,"pos":3576,"posVersion":"v3","body":3576,"bodyVersion":"v3","credit":null},
 "sg2site-a-junkei-tsutsui-castle-20261112":{"row":382,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/30/300000219800.html","replace":null,"pos":3594,"posVersion":"v2","body":3594,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-dosan-mound-20261114":{"row":383,"role":"X","href":"https://www.city.gifu.lg.jp/kankoubunka/bunkazai/1005549/1021043/1021031/1032838.html","replace":null,"pos":3590,"posVersion":"v3","body":3590,"bodyVersion":"v3","credit":null},
 "sg2site-a-shigezane-shiroishi-20261112":{"row":384,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000035400.html","replace":null,"pos":3572,"posVersion":"v4","body":3572,"bodyVersion":"v4","credit":"poi"},
 "sg2site-a-ujiteru-hachioji-20261113":{"row":385,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/13/130000433500.html","replace":null,"pos":4860,"posVersion":"v4","body":4860,"bodyVersion":"v4","credit":"poi"},
 "sg2site-a-miy-iimori-20261114":{"row":386,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/28/280000292000.html","replace":null,"pos":3586,"posVersion":"v3","body":3586,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-joun-1583-komenoyama-20261113":{"row":387,"role":"X","href":"https://www.city.dazaifu.lg.jp/uploaded/attachment/26270.pdf","replace":null,"pos":3397,"posVersion":"v1","body":3397,"bodyVersion":"v1","credit":null},
 "sg2site-a-tamenobu-horikoshi-20261112":{"row":388,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/02/020000181500.html","replace":null,"pos":2246,"posVersion":"v2","body":4162,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-audit-sorin-moji-castle-20261114":{"row":389,"role":"X","href":"https://jmapps.ne.jp/kitakyu2/det.html?data_id=5139","replace":null,"pos":3592,"posVersion":"v3","body":3592,"bodyVersion":"v3","credit":null},
 "sg2site-a-tamenobu-namioka-20261112":{"row":390,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/02/020000119200.html","replace":null,"pos":2244,"posVersion":"v2","body":4161,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-takatora-wakayama-20261114":{"row":391,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/31/310000117500.html","replace":null,"pos":2909,"posVersion":"v2","body":2909,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-shigezane-watari-20261112":{"row":392,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000041400.html","replace":null,"pos":2243,"posVersion":"v2","body":4160,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-kaki-ryogonji-20261114":{"row":393,"role":"X","href":"https://kotobank.jp/word/%E6%A5%9E%E5%8E%B3%E5%AF%BA-2878868","replace":null,"pos":3587,"posVersion":"v3","body":4171,"bodyVersion":"v4","credit":null},
 "sg2site-new9-aso-shrine-20261119":{"row":394,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3600,"posVersion":"v1","body":3686,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-sagara-grave-20261119":{"row":395,"role":"X","href":"https://heritagemap.nabunken.go.jp/statistic/182869-%E7%9B%B8%E8%89%AF%E7%BE%A9%E9%99%BD%E3%81%AE%E5%A2%93_%E7%9B%B8%E8%89%AF%E7%BE%A9%E9%99%BD%E5%A2%93_%E9%A6%96%E5%A1%9A.html","replace":null,"pos":3601,"posVersion":"v1","body":3687,"bodyVersion":"v2","credit":null},
 "sg2site-new9-sagara-hibikinohara-20261119":{"row":396,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3602,"posVersion":"v1","body":4044,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-oda-castle-20261119":{"row":397,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3603,"posVersion":"v1","body":3688,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-ando-wakimoto-20261119":{"row":398,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3604,"posVersion":"v1","body":3689,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-sogo-castle-20261119":{"row":399,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3605,"posVersion":"v1","body":4045,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-sweep-sagara-hitoyoshi-20261120":{"row":400,"role":"X","href":"https://www.city.hitoyoshi.lg.jp/toppage/r8_jishin/r8_jishin_chui/2504759","replace":null,"pos":3606,"posVersion":"v1","body":3690,"bodyVersion":"v2","credit":null},
 "sg2site-new9-sweep-sagara-furufumoto-20261120":{"row":401,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3607,"posVersion":"v1","body":4046,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-sweep-yamana-fuse-20261120":{"row":402,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3608,"posVersion":"v1","body":4047,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-sweep-oda-tsuchiura-20261120":{"row":403,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3609,"posVersion":"v1","body":3691,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-sweep-sogo-toramaru-20261120":{"row":404,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3610,"posVersion":"v1","body":4048,"bodyVersion":"v3","credit":"poi"},
 "sg2site-new9-sweep-matsu-todaiji-20261120":{"row":405,"role":"X","href":"https://www.todaiji.or.jp/information/haikan/","replace":null,"pos":3611,"posVersion":"v1","body":3693,"bodyVersion":"v2","credit":null},
 "sg2site-new9-tozawa-kojoyama-20261119":{"row":406,"role":"X","href":"https://common3.pref.akita.lg.jp/heritage-map/ruins/detail.html?ruins_id=3503","replace":null,"pos":3673,"posVersion":"v1","body":3694,"bodyVersion":"v2","credit":null},
 "sg2site-new9-sweep-aso-hama-20261120":{"row":407,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/index.html.ja","replace":null,"pos":3674,"posVersion":"v1","body":3700,"bodyVersion":"v2","credit":"poi"},
 "sg2site-new9-sweep-aso-mifune-20261120":{"row":408,"role":"X","href":"https://www.mifune-kankou.jp/spot/499/","replace":null,"pos":3675,"posVersion":"v1","body":3695,"bodyVersion":"v2","credit":null},
 "sg2site-new9-sweep-sagara-minamata-20261120":{"row":409,"role":"X","href":"https://www.city.minamata.lg.jp/kiji0034843/index.html","replace":null,"pos":3676,"posVersion":"v1","body":3696,"bodyVersion":"v2","credit":null},
 "sg2site-new9-sweep-kikkawa-grave-20261120":{"row":410,"role":"X","href":"https://rekishi0606.wordpress.com/category/%E5%90%89%E5%B7%9D%E6%B0%8F%E3%83%BB%E5%B0%8F%E6%97%A9%E5%B7%9D%E6%B0%8F/","replace":null,"pos":3677,"posVersion":"v1","body":4173,"bodyVersion":"v3","credit":null},
 "sg2site-new9-sweep-ando-hiyama-20261120":{"row":411,"role":"X","href":"https://www.city.noshiro.lg.jp/up/files/www/res/rekishi/hakkutsu-chosa/hiyamajo-ato/archives/H_4.pdf","replace":null,"pos":3678,"posVersion":"v1","body":3698,"bodyVersion":"v2","credit":null},
 "sg2site-new9-sweep-ando-minato-20261120":{"row":412,"role":"X","href":"https://www.akita-yulala.jp/selection/5000011209","replace":null,"pos":3679,"posVersion":"v1","body":3699,"bodyVersion":"v2","credit":null},
 "sg2site-a-masakage-asuke-castle-20261115":{"row":413,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/23/230000424400.html","replace":null,"pos":3682,"posVersion":"v1","body":3682,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a2-nobuyuki-hosenji-komatsu-20261116":{"row":414,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000080600.html","replace":null,"pos":3683,"posVersion":"v1","body":3683,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a1-kiyomasa-hondo-castle-20261116":{"row":415,"role":"X","href":"https://www.city.amakusa.kumamoto.jp/kiji0037216/index.html","replace":null,"pos":3684,"posVersion":"v1","body":3684,"bodyVersion":"v1","credit":null},
 "sg2site-a2post-toyama-castle-20261118":{"row":416,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/16/160000180800.html","replace":null,"pos":3685,"posVersion":"v1","body":3685,"bodyVersion":"v1","credit":"poi"},
 "sg2site-dosan-ogawa-20261121":{"row":417,"role":"X","href":"https://www.pref.gifu.lg.jp/page/506877.html","replace":null,"pos":3889,"posVersion":"v1","body":3889,"bodyVersion":"v1","credit":null},
 "sg2site-dosan-sagiyama-20261121":{"row":418,"role":"X","href":"https://www.city.gifu.lg.jp/kankoubunka/bunkazai/1005545/1037915.html","replace":null,"pos":3890,"posVersion":"v1","body":3890,"bodyVersion":"v1","credit":null},
 "sg2site-a5-kita-mise-yakata-20261121":{"row":419,"role":"excluded","href":null,"replace":null,"pos":4477,"posVersion":"v2","body":4477,"bodyVersion":"v2","credit":null},
 "sg2site-a6-nanbu-asamizu-20261121":{"row":420,"role":"X","href":"https://www.town.aomori-nanbu.lg.jp/page/1842.html","replace":null,"pos":4479,"posVersion":"v2","body":4479,"bodyVersion":"v2","credit":null},
 "sg2site-a8-honda-sekigahara-jin-20261121":{"row":421,"role":"X","href":"https://sekigahara.pref.gifu.lg.jp/tokugawa-ieyasu/","replace":null,"pos":3893,"posVersion":"v1","body":3893,"bodyVersion":"v1","credit":null},
 "sg2site-a10-nobuyuki-sanadabori-20261121":{"row":422,"role":"X","href":"https://kunishitei.bunka.go.jp/heritage/detail/401/722","replace":null,"pos":3894,"posVersion":"v1","body":3894,"bodyVersion":"v1","credit":null},
 "sg2site-a12-iehisa-ise-naiku-1575-20261121":{"row":423,"role":"X","href":"https://crd.ndl.go.jp/reference/detail?page=ref_view&id=1000333343","replace":null,"pos":3895,"posVersion":"v1","body":3895,"bodyVersion":"v1","credit":null},
 "sg2site-a16-katsuyori-ono-shrine-20261121":{"row":424,"role":"X","href":"https://www.city.shiojiri.lg.jp/site/bunkazaihouhou/29648.html","replace":null,"pos":3896,"posVersion":"v1","body":3896,"bodyVersion":"v1","credit":null},
 "sg2site-a16-katsuyori-suwahara-20261121":{"row":425,"role":"X","href":"https://www.pref.shizuoka.jp/kankosports/bunkageijutsu/bunkazai/1002825/1041003/1041886/1004979/1021251.html","replace":null,"pos":3897,"posVersion":"v1","body":3897,"bodyVersion":"v1","credit":null},
 "sg2site-a16-katsuyori-maeyamaji-20261121":{"row":426,"role":"X","href":"https://museum.umic.jp/bunkazai/document2/100.php","replace":null,"pos":3898,"posVersion":"v1","body":3898,"bodyVersion":"v1","credit":null},
 "sg2site-a25-takatora-zeze-20261121":{"row":427,"role":"X","href":"https://www.pref.shiga.lg.jp/ab00/23188.html","replace":null,"pos":3899,"posVersion":"v1","body":3899,"bodyVersion":"v1","credit":null},
 "sg2site-a25-takatora-sasayama-20261121":{"row":428,"role":"X","href":"https://rekihaku.pref.hyogo.lg.jp/castle/sasayama/","replace":null,"pos":3900,"posVersion":"v1","body":3900,"bodyVersion":"v1","credit":null},
 "sg2site-a25-takatora-nanzenji-sanmon-20261121":{"row":429,"role":"X","href":"https://www.nanzenji.or.jp/equipment/sanmon","replace":null,"pos":3901,"posVersion":"v1","body":3901,"bodyVersion":"v1","credit":null},
 "sg2site-a25-takatora-yao-jokoji-20261121":{"row":430,"role":"X","href":"https://www.pref.osaka.lg.jp/o070080/toshimiryoku/osakathemuseum/toyotomihideyoshi.html","replace":null,"pos":3902,"posVersion":"v1","body":3902,"bodyVersion":"v1","credit":null},
 "sg2site-a26-nabe-saga-castle-20261121":{"row":431,"role":"X","href":"https://www.pref.saga.lg.jp/kiji0031643/index.html","replace":null,"pos":3903,"posVersion":"v1","body":3903,"bodyVersion":"v1","credit":null},
 "sg2site-a28-murakami-shioda-20261121":{"row":432,"role":"hold","href":null,"replace":null,"pos":3904,"posVersion":"v1","body":3904,"bodyVersion":"v1","credit":null},
 "sg2site-a28-murakami-nechi-20261121":{"row":433,"role":"hold","href":null,"replace":null,"pos":3905,"posVersion":"v1","body":3905,"bodyVersion":"v1","credit":null},
 "sg2site-a30-takanobu-seifukuji-1559-20261121":{"row":434,"role":"excluded","href":null,"replace":null,"pos":4480,"posVersion":"v2","body":4480,"bodyVersion":"v2","credit":null},
 "sg2site-a30-takanobu-suko-20261121":{"row":435,"role":"hold","href":null,"replace":null,"pos":4481,"posVersion":"v2","body":4481,"bodyVersion":"v2","credit":null},
 "sg2site-a33-haruhisa-nakayama-shrine-1559-20261121":{"row":436,"role":"X","href":"https://kunishitei.bunka.go.jp/heritage/detail/102/3024","replace":null,"pos":3908,"posVersion":"v1","body":3908,"bodyVersion":"v1","credit":null},
 "sg2site-a34-naoie-toishi-20261121":{"row":437,"role":"X","href":"https://www.city.setouchi.lg.jp/soshiki/23/3525.html","replace":null,"pos":3909,"posVersion":"v1","body":3909,"bodyVersion":"v1","credit":null},
 "sg2site-a34-naoie-otogo-20261121":{"row":438,"role":"X","href":"https://www.city.okayama.jp/0000054792.html","replace":null,"pos":4469,"posVersion":"v2","body":4469,"bodyVersion":"v2","credit":null},
 "sg2site-a34-naoie-shinjoyama-20261121":{"row":439,"role":"X","href":"https://www.city.okayama.jp/0000054792.html","replace":null,"pos":4470,"posVersion":"v2","body":4470,"bodyVersion":"v2","credit":null},
 "sg2site-a34-naoie-kameyama-bizen-20261121":{"row":440,"role":"X","href":"https://www.city.okayama.jp/life/0000041845.html","replace":null,"pos":4471,"posVersion":"v2","body":4471,"bodyVersion":"v2","credit":null},
 "sg2site-a34-naoie-meizenji-20261121":{"row":441,"role":"X","href":"https://www.city.okayama.jp/0000067159.html","replace":null,"pos":4472,"posVersion":"v2","body":4472,"bodyVersion":"v2","credit":null},
 "sg2site-a34-naoie-kanagawa-20261121":{"row":442,"role":"X","href":"https://www.city.okayama.jp/life/0000041843.html","replace":null,"pos":4473,"posVersion":"v2","body":4473,"bodyVersion":"v2","credit":null},
 "sg2site-a34-naoie-tenjinyama-bizen-20261121":{"row":443,"role":"X","href":"https://www.pref.okayama.jp/site/kodai/628749.html","replace":null,"pos":4474,"posVersion":"v2","body":4474,"bodyVersion":"v2","credit":null},
 "sg2site-a38-kiyomasa-nagoya-tenshudai-20261121":{"row":444,"role":"X","href":"https://www.nagoyajo.city.nagoya.jp/learn/history/kinse/","replace":null,"pos":3916,"posVersion":"v1","body":3916,"bodyVersion":"v1","credit":null},
 "sg2site-a39-gamou-matsugashima-20261121":{"row":445,"role":"X","href":"https://www.city.matsusaka.mie.jp/site/culture-info/matsugashimajyoato.html","replace":null,"pos":4475,"posVersion":"v2","body":4475,"bodyVersion":"v2","credit":null},
 "sg2site-a39-gamou-rinkaku-20261121":{"row":446,"role":"X","href":"https://www.pref.fukushima.lg.jp/sec/41340a/www-wakamatsu-kensetsu74.html","replace":null,"pos":3918,"posVersion":"v1","body":3918,"bodyVersion":"v1","credit":null},
 "sg2site-a40-yoshimoto-zentokuji-20261121":{"row":447,"role":"X","href":"https://houunji.jp/aboutus/matsuji-zentokuji/","replace":null,"pos":3919,"posVersion":"v1","body":3919,"bodyVersion":"v1","credit":null},
 "sg2site-a40-yoshimoto-hanakurajo-20261121":{"row":448,"role":"X","href":"https://www.city.fujieda.shizuoka.jp/kyodomuse/11/shizuokaisantop/24500.html","replace":null,"pos":3920,"posVersion":"v1","body":3920,"bodyVersion":"v1","credit":null},
 "sg2site-a40-yoshimoto-azukizaka-20261121":{"row":449,"role":"X","href":"https://www.city.okazaki.lg.jp/bunka/torikumi_bunka/1004568/1004592/1004726/1004757.html","replace":null,"pos":4467,"posVersion":"v2","body":4467,"bodyVersion":"v2","credit":null},
 "sg2site-a40-yoshimoto-ansho-20261121":{"row":450,"role":"excluded","href":null,"replace":null,"pos":3922,"posVersion":"v1","body":3922,"bodyVersion":"v1","credit":null},
 "sg2site-a43-ishida-birthplace-monument-20261121":{"row":451,"role":"X","href":"https://nagahama-rekihaku.jp/exhibit/604","replace":null,"pos":3923,"posVersion":"v1","body":3923,"bodyVersion":"v1","credit":null},
 "sg2site-a43-ishida-sangenin-20261121":{"row":452,"role":"X","href":"https://ja.kyoto.travel/tourism/single01.php?category_id=7&tourism_id=589","replace":null,"pos":3924,"posVersion":"v1","body":3924,"bodyVersion":"v1","credit":null},
 "sg2site-a43-ishida-oshi-20261121":{"row":453,"role":"X","href":"https://www.city.gyoda.lg.jp/soshiki/shougaigakusyubu/bunkazaihogo/gyomu/rekishi_bunkazai/1/2261.html","replace":null,"pos":3925,"posVersion":"v1","body":3925,"bodyVersion":"v1","credit":null},
 "sg2site-a43-ishida-levee-20261121":{"row":454,"role":"X","href":"https://www.city.gyoda.lg.jp/soshiki/shougaigakusyubu/bunkazaihogo/gyomu/rekishi_bunkazai/1/2282.html","replace":null,"pos":3926,"posVersion":"v1","body":3926,"bodyVersion":"v1","credit":null},
 "sg2site-a46-yoshihisa-tomikuma-20261121":{"row":455,"role":"X","href":"https://www.city-kirishima.jp/bunka/kyoiku/rekishi/bunkazai/shitebunkazai/bunka-hayato.html","replace":null,"pos":3929,"posVersion":"v1","body":3929,"bodyVersion":"v1","credit":null},
 "sg2site-a46-yoshihisa-maizuru-20261121":{"row":456,"role":"excluded","href":null,"replace":null,"pos":4493,"posVersion":"v2","body":4493,"bodyVersion":"v2","credit":null},
 "sg2site-a47-ujiteru-oyama-gion-20261121":{"row":457,"role":"X","href":"https://www.city.oyama.tochigi.jp/kankou-bunka/rekishi_bunka/bunkazai/page000030.html","replace":null,"pos":3932,"posVersion":"v1","body":3932,"bodyVersion":"v1","credit":null},
 "sg2site-a48-satake-mito-castle-20261121":{"row":458,"role":"X","href":"https://www.city.mito.lg.jp/site/education/4400.html","replace":null,"pos":3933,"posVersion":"v1","body":3933,"bodyVersion":"v1","credit":null},
 "sg2site-a48-satake-suwagu-20261121":{"row":459,"role":"X","href":"https://www.akitasuwagu.jp/pages/7/","replace":null,"pos":3934,"posVersion":"v1","body":3934,"bodyVersion":"v1","credit":null},
 "sg2site-a51-yamana-myoshinji-torinin-20261121":{"row":460,"role":"X","href":"https://tusyoji.wixsite.com/tusyojinokai/sarasojyunotera","replace":null,"pos":3935,"posVersion":"v1","body":3935,"bodyVersion":"v1","credit":null},
 "sg2site-a58-katakura-kessanji-1608-20261121":{"row":461,"role":"X","href":"https://www.city.shiroishi.miyagi.jp/soshiki/17/922.html","replace":null,"pos":3940,"posVersion":"v1","body":3940,"bodyVersion":"v1","credit":null},
 "sg2site-a58-katakura-mausoleum-1680-20261121":{"row":462,"role":"X","href":"https://www.city.shiroishi.miyagi.jp/soshiki/30/30773.html","replace":null,"pos":3941,"posVersion":"v1","body":3941,"bodyVersion":"v1","credit":null},
 "sg2site-a59-ashina-hanamigamori-20261121":{"row":463,"role":"X","href":"https://www.aizukanko.com/spot/142/","replace":null,"pos":3942,"posVersion":"v1","body":3942,"bodyVersion":"v1","credit":null},
 "sg2site-a60-nagano-chonenji-graves-20261121":{"row":464,"role":"X","href":"https://www.city.takasaki.gunma.jp/site/cultural-assets/5513.html","replace":null,"pos":4476,"posVersion":"v2","body":4476,"bodyVersion":"v2","credit":null},
 "sg2site-a61-sogo-kanshinji-1560-20261121":{"row":465,"role":"X","href":"https://adeac.jp/kawachinagano-city/catalog/c00000329","replace":null,"pos":3944,"posVersion":"v1","body":3944,"bodyVersion":"v1","credit":null},
 "sg2site-a61-sogo-rikyu-hachimangu-1549-20261121":{"row":466,"role":"X","href":"https://online.bunka.go.jp/db/heritages/detail/134387","replace":null,"pos":3945,"posVersion":"v1","body":3945,"bodyVersion":"v1","credit":null},
 "sg2site-a5-kita-douzuka-20261121":{"row":467,"role":"X","href":"https://web-odai.info/look/look-4874.html","replace":null,"pos":4489,"posVersion":"v2","body":4489,"bodyVersion":"v2","credit":null},
 "sg2site-a5-kita-kiriyama-castle-20261121":{"row":468,"role":"X","href":"https://www.bunka.pref.mie.lg.jp/Miebunka/detail?cls=cult_col01&pkey=0000000673","replace":null,"pos":3947,"posVersion":"v1","body":3947,"bodyVersion":"v1","credit":null},
 "sg2site-a6-nanbu-shizukuishi-20261121":{"row":469,"role":"X","href":"https://www.town.shizukuishi.iwate.jp/shoukai/ayumi.html","replace":null,"pos":4478,"posVersion":"v2","body":4478,"bodyVersion":"v2","credit":null},
 "sg2site-a6-nanbu-nagau-20261121":{"row":470,"role":"X","href":"https://common3.pref.akita.lg.jp/heritage-map/ruins/detail.html?ruins_id=476","replace":null,"pos":4490,"posVersion":"v2","body":4490,"bodyVersion":"v2","credit":null},
 "sg2site-a7-kunohe-chokoji-20261121":{"row":471,"role":"X","href":"https://www.vill.kunohe.iwate.jp/docs/230.html","replace":null,"pos":3950,"posVersion":"v1","body":3950,"bodyVersion":"v1","credit":null},
 "sg2site-a7-kunohe-shrine1538-20261121":{"row":472,"role":"X","href":"https://vill.kunohe.iwate.jp/docs/233.html","replace":null,"pos":3951,"posVersion":"v1","body":3951,"bodyVersion":"v1","credit":null},
 "sg2site-a30-takanobu-kamachi-108-memorial-20261121":{"row":473,"role":"X","href":"https://www.city.yanagawa.fukuoka.jp/rekishibunka/bunkazai/yanagawabunkazai/5766.html","replace":null,"pos":4492,"posVersion":"v2","body":4492,"bodyVersion":"v2","credit":null},
 "sg2site-a31-sue-daiganji-maritime-20261121":{"row":474,"role":"X","href":"https://proto.harisen.jp/koramu/itsukusima-sakai1.htm","replace":null,"pos":3954,"posVersion":"v1","body":3954,"bodyVersion":"v1","credit":null},
 "sg2site-a39-gamou-kotokuji-20261121":{"row":475,"role":"X","href":"https://www.city.aizuwakamatsu.fukushima.jp/docs/2012110900048/","replace":null,"pos":3956,"posVersion":"v1","body":3956,"bodyVersion":"v1","credit":null},
 "sg2site-a40-yoshimoto-daishoji-20261121":{"row":476,"role":"X","href":"https://www.toyokawa-map.net/spot/000080.html","replace":null,"pos":3957,"posVersion":"v1","body":3957,"bodyVersion":"v1","credit":null},
 "sg2site-a43-ishida-kannonji-tradition-20261121":{"row":477,"role":"X","href":"https://www.nagahama-sengoku.jp/story/mitsunari/","replace":null,"pos":3958,"posVersion":"v1","body":3958,"bodyVersion":"v1","credit":null},
 "sg2site-a44-miyoshi-kenponji-motonaga-20261121":{"row":478,"role":"X","href":"https://kenponji.com/introduction.html","replace":null,"pos":3959,"posVersion":"v1","body":3959,"bodyVersion":"v1","credit":null},
 "sg2site-a49-aso-iwao-castle-20261121":{"row":479,"role":"excluded","href":null,"replace":null,"pos":4485,"posVersion":"v2","body":4485,"bodyVersion":"v2","credit":null},
 "sg2site-a60-nagano-haruna-shrine-20261121":{"row":480,"role":"X","href":"https://archive.keiyou.jp/gpa/komonjo/catalog/h20-5%E4%B8%AD%E4%B8%96","replace":null,"pos":3962,"posVersion":"v1","body":3962,"bodyVersion":"v1","credit":null},
 "sg2site-a31-sue-dounji-grave-20261121":{"row":481,"role":"X","href":"https://www.city.hatsukaichi.hiroshima.jp/jtbp/trip01/index.html","replace":null,"pos":3963,"posVersion":"v1","body":3963,"bodyVersion":"v1","credit":null},
 "sg2site-a35-hideie-hachijo-grave-20261121":{"row":482,"role":"X","href":"https://www.town.hachijo.tokyo.jp/bunkazai/tokyo/shisekikyusekimeishotennen/ukitahideiehaka/","replace":null,"pos":3964,"posVersion":"v1","body":3964,"bodyVersion":"v1","credit":null},
 "sg2site-a37-sorin-tsukumi-grave-20261121":{"row":483,"role":"X","href":"https://www.city.tsukumi.oita.jp/site/kanko2/1522.html","replace":null,"pos":3965,"posVersion":"v1","body":3965,"bodyVersion":"v1","credit":null},
 "sg2site-a41-matsunaga-darumaji-grave-20261121":{"row":484,"role":"X","href":"https://www.pref.nara.lg.jp/ikasu-nara/bunkashigen/main00099.html","replace":null,"pos":3966,"posVersion":"v1","body":3966,"bodyVersion":"v1","credit":null},
 "sg2site-a51-yamana-hitoi-toge-tomb-20261121":{"row":485,"role":"excluded","href":null,"replace":null,"pos":4494,"posVersion":"v2","body":4494,"bodyVersion":"v2","credit":null},
 "sg2site-a42-murakami-genshoji-grave-20261121":{"row":486,"role":"X","href":"https://www.suouoshima.com/kanko/rekishi.html","replace":null,"pos":4468,"posVersion":"v2","body":4468,"bodyVersion":"v2","credit":null},
 "sg2site-a38-kiyomasa-myogyoji-20261121":{"row":487,"role":"excluded","href":null,"replace":null,"pos":4483,"posVersion":"v2","body":4483,"bodyVersion":"v2","credit":null},
 "sg2site-a52-kikkawa-fukumitsu-castle-20261121":{"row":488,"role":"X","href":"https://www.kankou-shimane.com/destination/20554","replace":null,"pos":4487,"posVersion":"v2","body":4487,"bodyVersion":"v2","credit":null},
 "sg2site-a59-ashina-soeiji-20261121":{"row":489,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/07/070000344900.html","replace":null,"pos":3978,"posVersion":"v1","body":3978,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a29-yamanaka-wakasa-onigajo-20261121":{"row":490,"role":"X","href":"https://www.town.wakasa.tottori.jp/soshikikarasagasu/kyoikuiinkai/1/5/591.html","replace":null,"pos":3979,"posVersion":"v1","body":3979,"bodyVersion":"v1","credit":null},
 "sg2site-a44-miyoshi-shibojyo-birthtradition-20261121":{"row":491,"role":"excluded","href":null,"replace":null,"pos":4484,"posVersion":"v2","body":4484,"bodyVersion":"v2","credit":null},
 "sg2site-a61-sogo-kishiwada-1558-20261121":{"row":492,"role":"X","href":"https://www.city.kishiwada.lg.jp/page/36-kishiwadajorinyuarl.html","replace":null,"pos":3982,"posVersion":"v1","body":3982,"bodyVersion":"v1","credit":null},
 "sg2site-a4-kaki-murakami-20261121":{"row":493,"role":"X","href":"https://www.city.murakami.lg.jp/soshiki/80/shiseki-murakami.html","replace":null,"pos":3983,"posVersion":"v1","body":3983,"bodyVersion":"v1","credit":null},
 "sg2site-a9-masanobu-ueno-castle-20261121":{"row":494,"role":"X","href":"https://www.tourismtoyota.jp/spots/detail/2175/","replace":null,"pos":4491,"posVersion":"v2","body":4491,"bodyVersion":"v2","credit":null},
 "sg2site-a27-ujitsuna-taisekiji-1537-20261121":{"row":495,"role":"hold","href":null,"replace":null,"pos":3986,"posVersion":"v1","body":3986,"bodyVersion":"v1","credit":null},
 "sg2site-a33-haruhisa-yamabuki-1556-20261121":{"row":496,"role":"excluded","href":null,"replace":null,"pos":4482,"posVersion":"v2","body":4482,"bodyVersion":"v2","credit":null},
 "sg2site-a50-sagara-yunomae-castle-20261121":{"row":497,"role":"excluded","href":null,"replace":null,"pos":4486,"posVersion":"v2","body":4486,"bodyVersion":"v2","credit":null},
 "sg2site-a53-oda-kidayu-castle-20261121":{"row":498,"role":"excluded","href":null,"replace":null,"pos":4495,"posVersion":"v2","body":4495,"bodyVersion":"v2","credit":null},
 "sg2site-a55-tozawa-numadate-castle-20261121":{"row":499,"role":"excluded","href":null,"replace":null,"pos":4488,"posVersion":"v2","body":4488,"bodyVersion":"v2","credit":null},
 "sg2site-a60-nagano-chojunji-20261121":{"row":500,"role":"X","href":"https://www.city.takasaki.gunma.jp/site/cultural-assets/5509.html","replace":null,"pos":3996,"posVersion":"v1","body":3996,"bodyVersion":"v1","credit":null},
 "sg2site-a-nanbu-kenyoshi-20261114":{"row":501,"role":"X","href":"https://www.town.aomori-nanbu.lg.jp/page/1839.html","replace":null,"pos":4174,"posVersion":"v2","body":4174,"bodyVersion":"v2","credit":null},
 "sg2site-new14-asakura-final-20261120":{"row":502,"role":"X","href":"https://www.library-archives.pref.fukui.lg.jp/fukui/07/nenpyo/rekishi/chrn24.html","replace":null,"pos":4436,"posVersion":"v1","body":4436,"bodyVersion":"v1","credit":null},
 "sg2site-new14-gamou-matsusaka-20261120":{"row":503,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/24/240000184000.html","replace":null,"pos":4437,"posVersion":"v1","body":4437,"bodyVersion":"v1","credit":"poi"},
 "sg2site-new14-gamou-hino-20261120":{"row":504,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000169900.html","replace":null,"pos":4438,"posVersion":"v1","body":4438,"bodyVersion":"v1","credit":"poi"},
 "sg2site-new14-yamanaka-ai-20261120":{"row":505,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/34/340000332800.html","replace":null,"pos":4439,"posVersion":"v1","body":4439,"bodyVersion":"v1","credit":"poi"},
 "sg2site-new14-ukita-okayama-20261120":{"row":506,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/34/340000185900.html","replace":null,"pos":4440,"posVersion":"v1","body":4440,"bodyVersion":"v1","credit":"poi"},
 "sg2site-new14-murakami-noshima-20261120":{"row":507,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000073500.html","replace":null,"pos":4441,"posVersion":"v1","body":4441,"bodyVersion":"v1","credit":"poi"},
 "sg2site-new14-ishida-sawayama-20261120":{"row":508,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000296900.html","replace":null,"pos":4442,"posVersion":"v1","body":4442,"bodyVersion":"v1","credit":"poi"},
 "sg2site-new14-ishida-sekigahara-20261120":{"row":509,"role":"X","href":"https://sekigahara.pref.gifu.lg.jp/tokugawa-ieyasu/","replace":null,"pos":4443,"posVersion":"v1","body":4443,"bodyVersion":"v1","credit":null},
 "sg2site-new14-ukita-sekigahara-20261120":{"row":510,"role":"X","href":"https://sekigahara.pref.gifu.lg.jp/fukushima-masanori/","replace":null,"pos":4444,"posVersion":"v1","body":4444,"bodyVersion":"v1","credit":null},
 "sg2site-new14-ashina-mukaihaguro-20261120":{"row":511,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/07/070000316200.html","replace":null,"pos":4445,"posVersion":"v1","body":4445,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-hachijo-hideie-residence-20261123":{"row":512,"role":"X","href":"https://map.yahoo.co.jp/v3/place/CN2nNRRFBf6","replace":null,"pos":4446,"posVersion":"v1","body":4446,"bodyVersion":"v1","credit":null},
 "sg2site-a36-yoshitaka-hakozaki-honden-haiden-20261121":{"row":513,"role":"X","href":"https://bunkazai.city.fukuoka.lg.jp/sp/cultural_properties/detail/137","replace":null,"pos":4447,"posVersion":"v2","body":4447,"bodyVersion":"v2","credit":null},
 "sg2site-a-katsuyori-tano-20261111":{"row":514,"role":"tano","href":null,"replace":null,"pos":4496,"posVersion":"v3","body":4496,"bodyVersion":"v3","credit":null},
 "sg2site-a-yoshihiro-hachi-20261125":{"row":515,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000452200.html","replace":null,"pos":4512,"posVersion":"v1","body":4512,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-yoshihiro-usui-20261125":{"row":516,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000134300.html","replace":null,"pos":4937,"posVersion":"v3","body":4937,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-yoshihiro-okamoto-20261125":{"row":517,"role":"hold","href":null,"replace":null,"pos":4514,"posVersion":"v1","body":4514,"bodyVersion":"v1","credit":null},
 "sg2site-a-hirotsuna-utsunomiya-20261125":{"row":518,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/09/090000131400.html","replace":null,"pos":4524,"posVersion":"v1","body":4524,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-hirotsuna-tobiyama-20261125":{"row":519,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/09/090000154300.html","replace":null,"pos":4526,"posVersion":"v1","body":4526,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-hirotsuna-grave-20261125":{"row":520,"role":"X","href":"https://bunkazai.pref.tochigi.lg.jp/cultural/%E3%80%90%E5%AE%87%E9%83%BD%E5%AE%AE%E5%AE%B6%E3%81%AE%E5%A2%93%E6%89%80%E3%80%91/","replace":null,"pos":4530,"posVersion":"v1","body":4530,"bodyVersion":"v1","credit":null},
 "sg2site-a-matsumae-odate-20261125":{"row":521,"role":"X","href":"https://www.town.matsumae.hokkaido.jp/bunkazai/detail/00001634.html","replace":null,"pos":4545,"posVersion":"v1","body":4545,"bodyVersion":"v1","credit":null},
 "sg2site-a-matsumae-fukuyama-20261125":{"row":522,"role":"X","href":"https://www.town.matsumae.hokkaido.jp/bunkazai/detail_sp/00001681.html","replace":null,"pos":4546,"posVersion":"v1","body":4546,"bodyVersion":"v1","credit":null},
 "sg2site-a-anegakoji-sakurabora-20261125":{"row":523,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000336100.html","replace":null,"pos":4563,"posVersion":"v1","body":4563,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-anegakoji-tenjinyama-20261125":{"row":524,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000359700.html","replace":null,"pos":4564,"posVersion":"v1","body":4564,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-anegakoji-matsukura-20261125":{"row":525,"role":"X","href":"https://www.hidatakayama.or.jp/spot/detail_5817.html","replace":null,"pos":4565,"posVersion":"v1","body":4565,"bodyVersion":"v1","credit":null},
 "sg2site-a-anegakoji-senkoji-20261125":{"row":526,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000354500.html","replace":null,"pos":4566,"posVersion":"v1","body":4566,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-anegakoji-kuzu-20261125":{"row":527,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000336400.html","replace":null,"pos":4567,"posVersion":"v1","body":4567,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-anegakoji-takahara-20261125":{"row":528,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000388400.html","replace":null,"pos":4570,"posVersion":"v1","body":4570,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-anegakoji-kojima-20261125":{"row":529,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000375800.html","replace":null,"pos":4572,"posVersion":"v1","body":4572,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-anegakoji-kotakari-20261125":{"row":530,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000378700.html","replace":null,"pos":4573,"posVersion":"v1","body":4573,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-anegakoji-hirose-20261125":{"row":531,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000371400.html","replace":null,"pos":4574,"posVersion":"v1","body":4574,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-hirotsuna-moka-20261125":{"row":532,"role":"Y","href":"https://www.city.moka.lg.jp/kakuka/shokokanko/oshirase/27596.html","replace":null,"pos":4575,"posVersion":"v2","body":4575,"bodyVersion":"v2","credit":null},
 "sg2site-a-hirotsuna-sotome-20261125":{"row":533,"role":"X","href":"https://sakura-navi.net/tourism-speciality/tourist-spot/sightseeing/history/oshu-highway/","replace":null,"pos":4576,"posVersion":"v2","body":4576,"bodyVersion":"v2","credit":null},
 "sg2site-a-hirotsuna-takou-20261125":{"row":534,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/09/090000127000.html","replace":null,"pos":4577,"posVersion":"v2","body":4577,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-anegakoji-furukawa-20261125":{"row":535,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000377400.html","replace":null,"pos":4578,"posVersion":"v2","body":4578,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-matsumae-graves-20261125":{"row":536,"role":"X","href":"https://kunishitei.bunka.go.jp/heritage/detail/401/62","replace":null,"pos":4581,"posVersion":"v2","body":4581,"bodyVersion":"v2","credit":null},
 "sg2site-a-kono-zennoji-20261126":{"row":537,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000106500.html","replace":null,"pos":4611,"posVersion":"v1","body":4611,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-kono-iwagara-20261126":{"row":538,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000111700.html","replace":null,"pos":4612,"posVersion":"v1","body":4612,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-kono-senyuji-20261126":{"row":539,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000070100.html","replace":null,"pos":4613,"posVersion":"v1","body":4613,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-kono-iwashimizu-20261126":{"row":540,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000048200.html","replace":null,"pos":4614,"posVersion":"v1","body":4614,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-kono-kannenji-20261126":{"row":541,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000061200.html","replace":null,"pos":4615,"posVersion":"v1","body":4615,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-kono-oyamazumi-20261126":{"row":542,"role":"X","href":"https://www.city.imabari.ehime.jp/kanko/spot/?a=226","replace":null,"pos":4616,"posVersion":"v1","body":4616,"bodyVersion":"v1","credit":null},
 "sg2site-a-arima-hinoe-20261127":{"row":543,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/43/430000110700.html","replace":null,"pos":4627,"posVersion":"v1","body":4627,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-arima-katsumoto-20261127":{"row":544,"role":"X","href":"https://jmapps.ne.jp/nagasaki_maibun_iseki/det.html?data_id=268","replace":null,"pos":4628,"posVersion":"v1","body":4628,"bodyVersion":"v1","credit":null},
 "sg2site-a-arima-urakami-20261127":{"row":545,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct/resource/43/430000037600.html","replace":null,"pos":4633,"posVersion":"v2","body":4633,"bodyVersion":"v2","credit":"nrct"},
 "sg2site-a-arima-kuchino-20261127":{"row":546,"role":"X","href":"https://data.bodik.jp/organization/422142","replace":null,"pos":4640,"posVersion":"v3","body":4640,"bodyVersion":"v3","credit":null},
 "sg2site-a-arima-nagasaki-20261127":{"row":547,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/43/430000018700.html","replace":null,"pos":4641,"posVersion":"v3","body":4641,"bodyVersion":"v3","credit":"poi"},
 "sg2site-a-arima-kora-20261127":{"row":548,"role":"excluded","href":null,"replace":null,"pos":4642,"posVersion":"v3","body":4642,"bodyVersion":"v3","credit":null},
 "sg2site-a-soma-odaka-2026-11-28":{"row":549,"role":"Y","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/","replace":null,"pos":4667,"posVersion":"v1","body":4667,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-soma-shinchi-2026-11-28":{"row":550,"role":"Y","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/","replace":null,"pos":4668,"posVersion":"v1","body":4668,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-soma-koma-2026-11-28":{"row":551,"role":"Y","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/","replace":null,"pos":4669,"posVersion":"v1","body":4669,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-soma-kosai-2026-11-28":{"row":552,"role":"Y","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/","replace":null,"pos":4670,"posVersion":"v1","body":4670,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-soma-nakamura-2026-11-28":{"row":553,"role":"excluded","href":null,"replace":null,"pos":4676,"posVersion":"v2","body":4676,"bodyVersion":"v2","credit":null},
 "sg2site-a-soma-kitame-2026-11-28":{"row":554,"role":"X","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/resource/04/040000103200.html","replace":null,"pos":4681,"posVersion":"v1","body":4681,"bodyVersion":"v1","credit":"poi"},
 "sg2site-a-soma-maruyama-2026-11-28":{"row":555,"role":"Y","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/","replace":null,"pos":4684,"posVersion":"v2","body":4684,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-soma-kaneyama-2026-11-28":{"row":556,"role":"Y","href":"https://geoshape.ex.nii.ac.jp/nrct-poi/","replace":null,"pos":4685,"posVersion":"v2","body":4685,"bodyVersion":"v2","credit":"poi"},
 "sg2site-a-soma-hozouji-2026-11-28":{"row":557,"role":"X","href":"https://cyberjapandata.gsi.go.jp/xyz/skhb05/10/913/396.geojson","replace":null,"pos":4691,"posVersion":"v2","body":4691,"bodyVersion":"v2","credit":null}
 });
const json=JSON.parse(gitFile('sengoku/v2/approved-c-20261210-usui-geo-95.json'));
const loadOld=path=>{const context={module:{exports:{}},URL};vm.runInNewContext(gitFile(path).toString('utf8'),context);return context.module.exports};
const old=loadOld('sengoku-pin-display.js'),reg=loadOld('sengoku-pin-approved-v2.js');
const View=require('../sengoku-pin-display.js'),Core=require('../sengoku-v2-core.js'),TextLinks=require('../sengoku-source-links.js');
const structured=new Set([
'sg2site-new9-aso-shrine-20261119','sg2site-new9-sagara-grave-20261119','sg2site-new9-oda-castle-20261119','sg2site-new9-ando-wakimoto-20261119','sg2site-new9-sweep-sagara-hitoyoshi-20261120','sg2site-new9-sweep-oda-tsuchiura-20261120','sg2site-new9-sweep-sogo-toramaru-20261120','sg2site-new9-sweep-matsu-todaiji-20261120','sg2site-new9-tozawa-kojoyama-20261119','sg2site-new9-sweep-aso-mifune-20261120','sg2site-new9-sweep-sagara-minamata-20261120','sg2site-new9-sweep-kikkawa-grave-20261120','sg2site-new9-sweep-ando-hiyama-20261120','sg2site-new9-sweep-ando-minato-20261120','sg2site-new9-sweep-aso-hama-20261120','sg2site-a-murakami-katsurao-20261114','sg2site-new9-sweep-sagara-furufumoto-20261120','sg2site-new9-sweep-yamana-fuse-20261120'
]);
const publicSites=json.sites.filter(x=>x.publicPin===true),hidden=json.sites.filter(x=>x.publicPin===false);
const clone=x=>JSON.parse(JSON.stringify(x));
// This expected contract uses only the fixed previously published approval/display
// records, not the candidate renderer or its allowlist. The one newly visible URL
// is separately fixed by ⑥4937v3, ③577 and ⑤2848. Other audit candidates remain held.
const residual37=Object.freeze({
 "sg2site-nobu-shitaragahara": {
  "row": 8,
  "mode": "label",
  "href": "https://www.city.shinshiro.lg.jp/kanko/meisyo/babousaku.html",
  "label": "史跡現況・公式案内（個別位置根拠ではありません）",
  "credit": false,
  "pos": 1554,
  "posVersion": "v2",
  "body": 4053,
  "bodyVersion": "v4"
 },
 "sg2site-hideyoshi-fushimi-kohata": {
  "row": 39,
  "mode": "label",
  "href": "https://www.city.kyoto.lg.jp/kensetu/page/0000257048.html",
  "label": "外堀公園の公式案内（個別位置根拠ではありません）",
  "credit": false,
  "pos": 1567,
  "posVersion": "v2",
  "body": 2856,
  "bodyVersion": "v3"
 },
 "sg2site-mogami-sagae": {
  "row": 250,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/06/060000133400.html",
  "label": null,
  "credit": false,
  "pos": 2003,
  "posVersion": "v2",
  "body": 2638,
  "bodyVersion": "v3"
 },
 "sg2site-nagamasa-norada": {
  "row": 270,
  "mode": "drop",
  "href": null,
  "label": null,
  "credit": false,
  "pos": 2012,
  "posVersion": "v2",
  "body": 3298,
  "bodyVersion": "v3"
 },
 "sg2site-a-joun-iwaya-20261111": {
  "row": 307,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000206300.html",
  "label": null,
  "credit": true,
  "pos": 2081,
  "posVersion": "v2",
  "body": 4146,
  "bodyVersion": "v3"
 },
 "sg2site-a-kazumasu-choshoji-20261111": {
  "row": 309,
  "mode": "drop",
  "href": "https://info.gbiz.go.jp/hojin/ichiran?hojinBango=8070005000007",
  "label": null,
  "credit": false,
  "pos": 2082,
  "posVersion": "v2",
  "body": 3329,
  "bodyVersion": "v3"
 },
 "sg2site-a-katsuyori-akechi-20261111": {
  "row": 310,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000310500.html",
  "label": null,
  "credit": true,
  "pos": 2084,
  "posVersion": "v2",
  "body": 4147,
  "bodyVersion": "v3"
 },
 "sg2site-a-katsuyori-shinpu-20261111": {
  "row": 311,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000156100.html",
  "label": null,
  "credit": true,
  "pos": 2085,
  "posVersion": "v2",
  "body": 4148,
  "bodyVersion": "v3"
 },
 "sg2site-a-katsuyori-keitokuin-20261111": {
  "row": 312,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000052800.html",
  "label": null,
  "credit": true,
  "pos": 2086,
  "posVersion": "v2",
  "body": 4149,
  "bodyVersion": "v4"
 },
 "sg2site-a-nobutora-daisenji-20261111": {
  "row": 315,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/19/190000083100.html",
  "label": null,
  "credit": true,
  "pos": 2087,
  "posVersion": "v2",
  "body": 3522,
  "bodyVersion": "v3"
 },
 "sg2site-a-nobutora-keisenin-20261111": {
  "row": 316,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/20/200000137600.html",
  "label": null,
  "credit": true,
  "pos": 2088,
  "posVersion": "v2",
  "body": 4152,
  "bodyVersion": "v3"
 },
 "sg2site-a-hanbei-bodaizan-20261111": {
  "row": 319,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000039200.html",
  "label": null,
  "credit": true,
  "pos": 2090,
  "posVersion": "v2",
  "body": 4154,
  "bodyVersion": "v3"
 },
 "sg2site-a-dosetsu-baigakuji-20261111": {
  "row": 325,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000130200.html",
  "label": null,
  "credit": true,
  "pos": 2093,
  "posVersion": "v2",
  "body": 4652,
  "bodyVersion": "v4"
 },
 "sg2site-a-muneshige-takatorii-20261111": {
  "row": 326,
  "mode": "drop",
  "href": null,
  "label": null,
  "credit": false,
  "pos": 2094,
  "posVersion": "v2",
  "body": 3338,
  "bodyVersion": "v3"
 },
 "sg2site-a-muneshige-otsu-20261111": {
  "row": 327,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/25/250000024900.html",
  "label": null,
  "credit": true,
  "pos": 2095,
  "posVersion": "v2",
  "body": 3339,
  "bodyVersion": "v3"
 },
 "sg2site-a-muneshige-hara-20261111": {
  "row": 329,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/43/430000112000.html",
  "label": null,
  "credit": true,
  "pos": 2096,
  "posVersion": "v2",
  "body": 3342,
  "bodyVersion": "v3"
 },
 "sg2site-a-muneshige-fukugonji-20261111": {
  "row": 330,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/410000353700.html",
  "label": null,
  "credit": true,
  "pos": 2097,
  "posVersion": "v2",
  "body": 3343,
  "bodyVersion": "v3"
 },
 "sg2site-shingen-komaba": {
  "row": 333,
  "mode": "label",
  "href": "https://www.vill.achi.lg.jp/soshiki/5/2009-11-post-94.html",
  "label": "伝承に関する自治体資料（個別位置根拠ではありません）",
  "credit": false,
  "pos": 2077,
  "posVersion": "v1",
  "body": 2077,
  "bodyVersion": "v1"
 },
 "sg2site-a5-kita-mise-yakata-20261121": {
  "row": 419,
  "mode": "drop",
  "href": "https://web-odai.info/look/look-4776.html",
  "label": null,
  "credit": false,
  "pos": 4477,
  "posVersion": "v2",
  "body": 4477,
  "bodyVersion": "v2"
 },
 "sg2site-a30-takanobu-seifukuji-1559-20261121": {
  "row": 434,
  "mode": "drop",
  "href": "https://www.city.kanzaki.saga.jp/",
  "label": null,
  "credit": false,
  "pos": 4480,
  "posVersion": "v2",
  "body": 4480,
  "bodyVersion": "v2"
 },
 "sg2site-a30-takanobu-suko-20261121": {
  "row": 435,
  "mode": "drop",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/42/420000181600.html",
  "label": null,
  "credit": true,
  "pos": 4481,
  "posVersion": "v2",
  "body": 4481,
  "bodyVersion": "v2"
 },
 "sg2site-a40-yoshimoto-ansho-20261121": {
  "row": 450,
  "mode": "drop",
  "href": "https://www.city.anjo.aichi.jp/shisei/shisetsu/shisetsu1021.html",
  "label": null,
  "credit": false,
  "pos": 3922,
  "posVersion": "v1",
  "body": 3922,
  "bodyVersion": "v1"
 },
 "sg2site-a46-yoshihisa-maizuru-20261121": {
  "row": 456,
  "mode": "drop",
  "href": "https://www.kagoshima-kankou.com/guide/10070",
  "label": null,
  "credit": false,
  "pos": 4493,
  "posVersion": "v2",
  "body": 4493,
  "bodyVersion": "v2"
 },
 "sg2site-a49-aso-iwao-castle-20261121": {
  "row": 479,
  "mode": "drop",
  "href": "https://www.town.kumamoto-yamato.lg.jp/",
  "label": null,
  "credit": false,
  "pos": 4485,
  "posVersion": "v2",
  "body": 4485,
  "bodyVersion": "v2"
 },
 "sg2site-a51-yamana-hitoi-toge-tomb-20261121": {
  "row": 485,
  "mode": "drop",
  "href": "https://www.town.mikata-kami.lg.jp/kanko-bunka-sports/rekishi-bunkazai/1/3/3797.html",
  "label": null,
  "credit": false,
  "pos": 4494,
  "posVersion": "v2",
  "body": 4494,
  "bodyVersion": "v2"
 },
 "sg2site-a38-kiyomasa-myogyoji-20261121": {
  "row": 487,
  "mode": "drop",
  "href": "https://www.myougyouji.jp/",
  "label": null,
  "credit": false,
  "pos": 4483,
  "posVersion": "v2",
  "body": 4483,
  "bodyVersion": "v2"
 },
 "sg2site-a44-miyoshi-shibojyo-birthtradition-20261121": {
  "row": 491,
  "mode": "drop",
  "href": "https://miyoshi-tourism.jp/",
  "label": null,
  "credit": false,
  "pos": 4484,
  "posVersion": "v2",
  "body": 4484,
  "bodyVersion": "v2"
 },
 "sg2site-a33-haruhisa-yamabuki-1556-20261121": {
  "row": 496,
  "mode": "drop",
  "href": "https://www.kankou-shimane.com/",
  "label": null,
  "credit": false,
  "pos": 4482,
  "posVersion": "v2",
  "body": 4482,
  "bodyVersion": "v2"
 },
 "sg2site-a50-sagara-yunomae-castle-20261121": {
  "row": 497,
  "mode": "drop",
  "href": "https://www.town.yunomae.lg.jp/",
  "label": null,
  "credit": false,
  "pos": 4486,
  "posVersion": "v2",
  "body": 4486,
  "bodyVersion": "v2"
 },
 "sg2site-a53-oda-kidayu-castle-20261121": {
  "row": 498,
  "mode": "drop",
  "href": "https://www.vr-ibaraki.jp/sightseeing-spots/ibaraki-tsuchiura-360vr-tour.html",
  "label": null,
  "credit": false,
  "pos": 4495,
  "posVersion": "v2",
  "body": 4495,
  "bodyVersion": "v2"
 },
 "sg2site-a55-tozawa-numadate-castle-20261121": {
  "row": 499,
  "mode": "drop",
  "href": "https://www.city.yokote.lg.jp/kanko/1004049/1004552.html",
  "label": null,
  "credit": false,
  "pos": 4488,
  "posVersion": "v2",
  "body": 4488,
  "bodyVersion": "v2"
 },
 "sg2site-a-kono-zennoji-20261126": {
  "row": 537,
  "mode": "credit",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000106500.html",
  "label": null,
  "credit": false,
  "pos": 4611,
  "posVersion": "v1",
  "body": 4611,
  "bodyVersion": "v1"
 },
 "sg2site-a-kono-iwagara-20261126": {
  "row": 538,
  "mode": "credit",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000111700.html",
  "label": null,
  "credit": false,
  "pos": 4612,
  "posVersion": "v1",
  "body": 4612,
  "bodyVersion": "v1"
 },
 "sg2site-a-kono-senyuji-20261126": {
  "row": 539,
  "mode": "credit",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000070100.html",
  "label": null,
  "credit": false,
  "pos": 4613,
  "posVersion": "v1",
  "body": 4613,
  "bodyVersion": "v1"
 },
 "sg2site-a-kono-iwashimizu-20261126": {
  "row": 540,
  "mode": "credit",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000048200.html",
  "label": null,
  "credit": false,
  "pos": 4614,
  "posVersion": "v1",
  "body": 4614,
  "bodyVersion": "v1"
 },
 "sg2site-a-arima-kora-20261127": {
  "row": 548,
  "mode": "credit",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/41/index.html",
  "label": null,
  "credit": false,
  "pos": 4642,
  "posVersion": "v3",
  "body": 4642,
  "bodyVersion": "v3"
 },
 "sg2site-a-soma-nakamura-2026-11-28": {
  "row": 553,
  "mode": "credit",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/",
  "label": null,
  "credit": false,
  "pos": 4676,
  "posVersion": "v2",
  "body": 4676,
  "bodyVersion": "v2"
 }
});
const receipt18=Object.freeze({
 "sg2site-a-yoshihiro-hachi-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/12/120000452200.html",
  "sourceRow": 2940,
  "sourceId": "sg2src-a-link-connection-576-20261211"
 },
 "sg2site-a-hirotsuna-utsunomiya-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/09/090000131400.html",
  "sourceRow": 2941,
  "sourceId": "sg2src-a-link-connection-579-20261211"
 },
 "sg2site-a-hirotsuna-tobiyama-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/09/090000154300.html",
  "sourceRow": 2942,
  "sourceId": "sg2src-a-link-connection-581-20261211"
 },
 "sg2site-a-anegakoji-sakurabora-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000336100.html",
  "sourceRow": 2943,
  "sourceId": "sg2src-a-link-connection-589-20261211"
 },
 "sg2site-a-anegakoji-tenjinyama-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000359700.html",
  "sourceRow": 2944,
  "sourceId": "sg2src-a-link-connection-590-20261211"
 },
 "sg2site-a-anegakoji-senkoji-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000354500.html",
  "sourceRow": 2945,
  "sourceId": "sg2src-a-link-connection-592-20261211"
 },
 "sg2site-a-anegakoji-kuzu-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000336400.html",
  "sourceRow": 2946,
  "sourceId": "sg2src-a-link-connection-593-20261211"
 },
 "sg2site-a-anegakoji-takahara-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000388400.html",
  "sourceRow": 2947,
  "sourceId": "sg2src-a-link-connection-596-20261211"
 },
 "sg2site-a-anegakoji-kojima-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000375800.html",
  "sourceRow": 2948,
  "sourceId": "sg2src-a-link-connection-598-20261211"
 },
 "sg2site-a-anegakoji-kotakari-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000378700.html",
  "sourceRow": 2949,
  "sourceId": "sg2src-a-link-connection-599-20261211"
 },
 "sg2site-a-anegakoji-hirose-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000371400.html",
  "sourceRow": 2950,
  "sourceId": "sg2src-a-link-connection-600-20261211"
 },
 "sg2site-a-hirotsuna-moka-20261125": {
  "role": "Y",
  "href": "https://www.city.moka.lg.jp/kakuka/shokokanko/oshirase/27596.html",
  "sourceRow": 2951,
  "sourceId": "sg2src-a-link-connection-580-20261211"
 },
 "sg2site-a-hirotsuna-takou-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/09/090000127000.html",
  "sourceRow": 2952,
  "sourceId": "sg2src-a-link-connection-583-20261211"
 },
 "sg2site-a-anegakoji-furukawa-20261125": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/21/210000377400.html",
  "sourceRow": 2953,
  "sourceId": "sg2src-a-link-connection-597-20261211"
 },
 "sg2site-a-kono-zennoji-20261126": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000106500.html",
  "sourceRow": 2954,
  "sourceId": "sg2src-a-link-connection-601-20261211"
 },
 "sg2site-a-kono-iwagara-20261126": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000111700.html",
  "sourceRow": 2955,
  "sourceId": "sg2src-a-link-connection-602-20261211"
 },
 "sg2site-a-kono-senyuji-20261126": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/39/390000070100.html",
  "sourceRow": 2956,
  "sourceId": "sg2src-a-link-connection-603-20261211"
 },
 "sg2site-a-kono-iwashimizu-20261126": {
  "role": "X",
  "href": "https://geoshape.ex.nii.ac.jp/nrct-poi/resource/26/260000048200.html",
  "sourceRow": 2957,
  "sourceId": "sg2src-a-link-connection-604-20261211"
 }
});
const licenseUrl="https://creativecommons.org/licenses/by/4.0/deed.ja";
const expected=publicSites.map(s=>{
 const r=structured.has(s.siteId)?reg[s.siteId]:s.pinReview;
 a.ok(r,s.siteId);
 if(structured.has(s.siteId)){a.equal(r.positionSourceSheetRow,s.pinReview.sourceSheetRow);a.equal(JSON.stringify(r.expectedPoint),JSON.stringify(s.point));}
 const before=[r.officialInfoUrl,...(r.attributions||[]).map(x=>x.url)].filter(Boolean);
 const fix=residual37[s.siteId],target=fix?(fix.href??s.pinReview.positionEvidenceUrl):null;
 const labels=(r.attributions||[]).filter(x=>!(fix?.mode==='drop'&&x.url===target)).map(x=>x.label);
 if(fix?.mode==='label')labels.push(fix.label);
 const spec=integratedRoles[s.siteId];a.ok(spec,s.siteId);
 const newHref=spec.href;
 const kinds=[...new Set([spec.credit,fix?.credit?'poi':null,(r.attributions||[]).some(a=>a.label.includes('CODH')&&a.label.includes('10.20676/00000456'))?'poi':null,(r.attributions||[]).some(a=>a.label.includes('CODH')&&a.label.includes('10.20676/00000448'))?'name':null].filter(Boolean))];
 const needsLicense=kinds.length>0;
 const hrefs=[...new Set(before.filter(u=>!(fix?.mode==='drop'&&u===target)).map(u=>spec.replace===u?newHref:u).concat(newHref?[newHref]:[]))];
 if(needsLicense&&!hrefs.some(u=>new RegExp("^https://creativecommons\\.org/licenses/by/4\\.0/(?:deed(?:\\.[a-zA-Z-]+)?|legalcode(?:\\.[a-zA-Z-]+)?)?$").test(u)))hrefs.push(licenseUrl);
 for(const k of kinds)labels.push('日本歴史地名大系',k==='poi'?'施設・地点項目データセット':'地名項目データセット','CODH','CC BY 4.0',k==='poi'?'10.20676/00000456':'10.20676/00000448');
 return {fix,target,needsLicense,id:s.siteId,structured:structured.has(s.siteId),before,hrefs,labels,position:s.pinReview.positionEvidenceUrl||null,newHref,spec,approvalRow:s.pinApproval.sheetRow,approvalVersion:s.pinApproval.version,color:r.accessStatus,notice:structured.has(s.siteId)?r.notice:s.pinReview.restriction,body:structured.has(s.siteId)?r.historyText:s.description};
});
class Node{
 constructor(tag,text=''){this.tag=tag;this.own=text;this.children=[];}
 set textContent(s){this.own=String(s);this.children=[];}
 get textContent(){return this.own+this.children.map(n=>n.textContent).join('');}
 append(...nodes){this.children.push(...nodes);}
 find(tag){return this.children.filter(n=>n.tag===tag).concat(...this.children.map(n=>n.find(tag)));}
}
const doc={createElement:t=>new Node(t),createTextNode:t=>new Node('#text',t)};
const links=n=>n.find('a').map(x=>x.href);
test('Fixed prior 554-pin href contract, exact new additions, duplicate rejection and hidden exclusion',()=>{
 a.equal(publicSites.length,554);a.equal(hidden.length,52);a.equal(structured.size,18);a.equal(Object.keys(reg).length,18);
 const counts={X:0,Y:0,hold:0,excluded:0,tano:0,duplicates:0,addedX:0,addedY:0,replaced:0,existingX:0,existingY:0,links:0,legacyLinks:0,credit:0};
 for(let i=0;i<publicSites.length;i++){
  const s=publicSites[i],e=expected[i],before=old.makePopup(s,Core,doc,reg),after=View.makePopup(s,Core,doc,reg);
  a.equal(!!old.approvedDisplay(s,reg),e.structured,s.siteId);
  a.deepEqual(links(before),e.before,s.siteId+' baseline');
  a.deepEqual(links(after),e.hrefs,s.siteId+' exact candidate');
  a.equal(new Set(links(after)).size,links(after).length);
  for(const label of e.labels)a.ok(after.textContent.includes(label),s.siteId+' credit label');
  a.ok(after.textContent.includes(e.body)&&(!e.notice||after.textContent.includes(e.notice)),s.siteId+' content');
  a.equal(View.statusFor(s,reg),old.statusFor(s,reg),s.siteId+' access');
  if(new Set(e.before).size!==e.before.length)counts.duplicates++;
  counts[e.spec.role]++;counts.links+=links(after).length;
  a.deepEqual([s.pinApproval.sheetRow,s.pinApproval.version,s.approval.sheetRow,s.approval.version],[e.spec.pos,e.spec.posVersion,e.spec.body,e.spec.bodyVersion],s.siteId);
  a.equal(View.positionEvidence(s),e.spec.role==='X'?e.newHref:null,s.siteId+' X gate');
  a.equal(View.generalEvidence(s),e.spec.role==='Y'?e.newHref:null,s.siteId+' Y gate');
  if(e.newHref){
   if(e.spec.replace){counts.replaced++;a.ok(!links(after).includes(e.spec.replace));}
   else if(e.before.includes(e.newHref))counts['existing'+e.spec.role]++;
   else counts['added'+e.spec.role]++;
   if(e.spec.credit){const name=e.spec.credit==='poi'?'施設・地点項目データセット':'地名項目データセット',doi=e.spec.credit==='poi'?'10.20676/00000456':'10.20676/00000448';
    a.ok(['日本歴史地名大系',name,'CODH','CC BY 4.0',doi].every(v=>after.textContent.includes(v)),s.siteId+' CODH credit');counts.credit++;}
  }else if(e.position&&e.hrefs.includes(e.position))counts.legacyLinks++;
  if(e.fix){if(e.fix.mode==='drop')a.ok(!links(after).includes(e.target),s.siteId+' forbidden old anchor');else a.equal(links(after).filter(u=>u===e.target).length,1,s.siteId+' retained one anchor');}
  if(e.needsLicense)a.equal(links(after).filter(u=>new RegExp("^https://creativecommons\\.org/licenses/by/4\\.0/(?:deed(?:\\.[a-zA-Z-]+)?|legalcode(?:\\.[a-zA-Z-]+)?)?$").test(u)).length,1,s.siteId+' license anchor');
 }
 a.deepEqual(counts,{X:487,Y:11,hold:19,excluded:36,tano:1,duplicates:86,addedX:294,addedY:5,replaced:1,existingX:192,existingY:6,links:1211,legacyLinks:5,credit:245});
 a.equal(Object.keys(residual37).length,37);a.equal(Object.keys(receipt18).length,18);
 a.equal(Object.values(residual37).filter(x=>x.mode==='drop').length,28);
 console.log('RESIDUAL37_AND_RECEIPT18_CONTRACT_PASS');
 a.ok(counts.duplicates>0);
 a.ok(hidden.every(s=>View.positionEvidence(s)===null&&View.generalEvidence(s)===null));
 a.equal(Object.keys(addedFive).length,5);
 for(const [id,e] of Object.entries(addedFive)){
  const s=publicSites.find(x=>x.siteId===id);a.ok(s);a.deepEqual([s.pinApproval.sheetRow,s.pinApproval.version,s.approval.sheetRow,s.approval.version,s.pinReview.accessStatus],[e.pos,'v2',e.body,'v3',e.color]);a.deepEqual(s.point,e.point);a.equal(s.pinReview.positionEvidenceUrl,e.raw||e.url);a.ok(s.sourceIds.includes(e.sourceId)&&s.pinReview.positionSourceIds.includes(e.sourceId)&&s.sourceUrls.includes(e.primary));a.equal(View.positionEvidence(s),e.url);
  const node=View.makePopup(s,Core,doc,reg);a.ok(['日本歴史地名大系','施設・地点項目データセット','CODH','CC BY 4.0','10.20676/00000456'].every(v=>node.textContent.includes(v)),id+' required CODH credit');
  a.equal(links(node).filter(x=>x===e.url).length,1);if(e.raw)a.ok(!links(node).includes(e.raw));
 }
 console.log('CONNECTED5_CONTRACT_PASS 5 exact canonical links; positions/body approvals/credit preserved');
 console.log('SOURCE_LINK_FIXED_CONTRACT_PASS',JSON.stringify({...counts,public:554,hidden:52,structured:18,legacy:536}));
});
test('Version-bound link and strict HTTPS reject injection, missing approval, unapproved and private positions',()=>{
 const s=publicSites.find(x=>x.siteId===usui);a.equal(View.positionEvidence(s),url);
 const badUrls=['javascript:alert(1)','data:text/html,hello','http://geoshape.ex.nii.ac.jp/','//geoshape.ex.nii.ac.jp/','https://user:password@geoshape.ex.nii.ac.jp/','https://@geoshape.ex.nii.ac.jp/','https:///geoshape.ex.nii.ac.jp/','https://%67eoshape.ex.nii.ac.jp/','https://127.0.0.1/','https://[::1]/','https://localhost/','https://host.internal/','https://host.local/','https://host.lan/','https://host.test/','https://geoshape.ex.nii.ac.jp:444/','https://geoshape.ex.nii.ac.jp/%0a','https://geoshape.ex.nii.ac.jp/ bad','https://geoshape.ex.nii.ac.jp\\evil'];
 for(const v of badUrls){a.equal(View.safeUrl(v),false,v);a.equal(TextLinks.validSourceUrl(v),false,v);}
 const rawNotes=json.sites.flatMap(x=>x.sourceUrls).filter(u=>/[。；、【】]/u.test(u));a.equal(rawNotes.length,3);for(const u of rawNotes)a.equal(TextLinks.validSourceUrl(u),false);console.log('OTHER_SOURCE_REJECTION_PASS',JSON.stringify({badUrls:badUrls.length,rawNotes:rawNotes.length}));
 a.equal(View.safeUrl(url),true);
 const changes=[x=>x.siteId='unknown',x=>x.publicPin=false,x=>x.rightsReviewed=false,x=>x.locationReviewed=false,x=>x.bStatus='保留',x=>x.pinApproval=null,x=>x.pinApproval.user='未承認',x=>x.pinApproval.quality='未確認',x=>x.pinApproval.rights='権利保留',x=>x.pinApproval.sourceMatch='不一致',x=>x.pinApproval.sheetRow++,x=>x.pinApproval.version='v4',x=>x.pinApproval.sha256='0'.repeat(64),x=>x.pinApproval.personId='other',x=>x.pinReview.sourceSheetRow++,x=>x.pinReview.decision='保留',x=>x.pinReview.positionEvidenceUrl='https://example.com/unapproved',x=>x.pinReview.positionSourceIds=[],x=>x.point[0]+=0.001,x=>x.sourceIds=[],x=>x.sourceUrls=[]];
 for(const mutate of changes){const x=clone(s);mutate(x);a.equal(View.positionEvidence(x),null);}
 // Same common implementation is used after both structured and legacy
 // renderers. A synthetic structured fixture is deliberately not published.
 const r={siteId:s.siteId,expectedPoint:s.point.slice(),positionSourceSheetRow:577,accessStatus:'yellow',historyText:s.description,notice:s.pinReview.restriction,checkedAt:s.pinReview.checkedAt,officialInfoUrl:url,attributions:[{label:'試験用の同一リンク',url}],approval:{sourceId:s.siteId,kind:'史跡',user:'公開OK',quality:'品質合格',bReview:'B合格',sourceMatch:'一致',rights:'地点確認済・権利OK',version:'v2',sheetRow:4937}};
 a.ok(View.approvedDisplay(s,{[usui]:r}));const n=View.makePopup(s,Core,doc,{[usui]:r});
 a.deepEqual(links(n),[url,licenseUrl]);a.ok(n.textContent.includes('個別位置根拠：')&&n.textContent.includes('試験用の同一リンク'));
 // A safe-looking unapproved URL is not inferred from the data.
 const unknown=clone(s);unknown.pinReview.positionEvidenceUrl='https://example.com/unapproved';unknown.sourceUrls.push(unknown.pinReview.positionEvidenceUrl);
 a.ok(!links(View.makePopup(unknown,Core,doc,reg)).includes(unknown.pinReview.positionEvidenceUrl));
 console.log('SOURCE_LINK_REJECTION_PASS',JSON.stringify({badUrls:badUrls.length,approvalMutations:changes.length,structuredFixture:true,unapprovedUrl:true}));
 const rejected=[x=>x.approval=null,x=>x.approval.sheetRow++,x=>x.approval.version='v4',x=>x.approval.sha256='0'.repeat(64),x=>x.approval.personId='other',x=>x.approval.user='未承認',x=>x.approval.quality='未確認',x=>x.approval.rights='権利保留',x=>x.approval.sourceMatch='不一致',x=>x.pinApproval.sheetRow++,x=>x.pinApproval.sha256='0'.repeat(64),x=>x.pinReview.accessStatus='red',x=>x.pinReview.sourceSheetRow++,x=>x.pinReview.positionEvidenceUrl+='?unapproved=1',x=>x.sourceUrls=[],x=>x.sourceIds=[],x=>x.pinReview.positionSourceIds=[],x=>x.publicPin=false,x=>x.point[0]+=0.0001];
 for(const [id,e] of Object.entries(addedFive)){
  const s=publicSites.find(x=>x.siteId===id);
  for(const mutate of rejected){const bad=clone(s);mutate(bad);a.equal(View.positionEvidence(bad),null,id);}
  if(e.raw){const bad=clone(s);bad.pinReview.positionEvidenceUrl=e.url;a.equal(View.positionEvidence(bad),null,'raw evidence mutation must fail even though canonical href is fixed');}
 }
 console.log('CONNECTED5_REJECTION_PASS '+(5*rejected.length+1)+' negative mutations');
 let denied=0;
 for(const s of publicSites.filter(s=>integratedRoles[s.siteId].href)){
  for(const mutate of [x=>{x.pinApproval.sha256='bad'},x=>{x.approval.sha256='bad'},x=>{x.pinApproval.version+='x'},x=>{x.approval.version+='x'},x=>{x.pinReview.positionEvidenceUrl+='?wrong'},x=>{x.pinReview.positionSourceIds=[]},x=>{x.sourceIds=[]},x=>{x.sourceUrls=[]},x=>{x.point[0]+=0.001},x=>{x.publicPin=false},x=>{x.pinReview.accessStatus='unexpected'},x=>{x.pinApproval.user='未承認'}]){
   const b=clone(s);mutate(b);a.equal(View.positionEvidence(b),null,s.siteId);a.equal(View.generalEvidence(b),null,s.siteId);denied++;
  }
 }
 a.equal(denied,5976);console.log('INTEGRATED_NEGATIVE_PASS',denied);
});
for(const [label,engine,opts] of [['PC',chromium,{viewport:{width:1332,height:717}}],['iPhone',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3}]])test('All 554 actual detail DOM hrefs '+label,{timeout:300000},async()=>{
 const browser=await engine.launch({headless:true}),ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const f of ['municipalities.topojson','prefectures.topojson'])await page.route('**/'+f,r=>r.fulfill({path:p.join(root,'.qa-assets',f),contentType:'application/json'}));
 await page.route('**/topojson-client@3/dist/topojson-client.min.js',r=>r.fulfill({path:p.join(root,'.qa-assets/topojson-client.min.js'),contentType:'application/javascript'}));
 for(const f of ['leaflet.js','leaflet.css'])await page.route('**/leaflet@1.9.4/dist/'+f,r=>r.fulfill({path:p.join(root,'node_modules/leaflet/dist',f),contentType:f.endsWith('.css')?'text/css':'application/javascript'}));
 await page.route('https://cyberjapandata.gsi.go.jp/**',r=>r.abort());await page.route('https://geoshape.ex.nii.ac.jp/**',r=>r.abort());
 await page.addInitScript(()=>{localStorage.setItem('walked_municipal_v2',JSON.stringify({'13209':{first:'2020-01-01',last:'2020-01-01',source:'QA-only'}}));localStorage.setItem('walked_home_base_v1',JSON.stringify('13209'));});
 try{
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(v=>sengokuV2Catalog?.version===v&&municipalRepData&&state.prefFeatures.length===47&&window.regionEncyclopedia?.previewArea('13209').status==='open',version,{timeout:60000});
  await page.locator('[data-collection-mode="sengoku"]').click();
  await page.waitForFunction(()=>sengokuPins.getLayers().length===554&&municipalRepUI.markers.length===46);
  const result=await page.evaluate(({expected,addedFive})=>{
   const before=JSON.stringify({...currentBackup(),createdAt:null}),failure=[],seen=new Set(),residualProof=[];let licenseCount=0,linksChecked=0,structured=0,legacy=0,xCount=0,yCount=0,holdCount=0,excludedCount=0,tanoCount=0,credits=0,legacyLinks=[];
   const check=(ok,message)=>{if(!ok)failure.push(message);};
   for(const e of expected){
    const s=sengokuV2Catalog.sites.get(e.id);if(!s){failure.push(e.id+' missing');continue;}
    seen.add(e.id);const opened=sitePinSheet.open(s),sheet=document.querySelector('#sengokuPinSheet'),anchors=[...sheet.querySelectorAll('a[href]')],hrefs=anchors.map(a=>a.getAttribute('href')),t=sheet.textContent;
    check(opened&&!sheet.hidden&&sitePinSheet.activeSiteId===e.id,e.id+' open');
    check(JSON.stringify(hrefs)===JSON.stringify(e.hrefs),e.id+' href set/order '+JSON.stringify({want:e.hrefs.length,got:hrefs.length}));
    check(new Set(hrefs).size===hrefs.length,e.id+' duplicate');
    check(s.pinApproval.sheetRow===e.approvalRow&&s.pinApproval.version===e.approvalVersion,e.id+' version');
    check(SengokuPinDisplay.statusFor(s,SengokuPinApprovedV2)===e.color,e.id+' color');
    check(t.includes(e.body)&&(!e.notice||t.includes(e.notice))&&e.labels.every(l=>t.includes(l)),e.id+' approved text/credit');
    check(!!SengokuPinDisplay.approvedDisplay(s,SengokuPinApprovedV2)===e.structured,e.id+' path');if(e.structured)structured++;else legacy++;
    for(const a of anchors){
     // Bring each real link into the scrollable sheet and check usable rendered
     // geometry + safe link attributes; never navigate to external source sites.
     a.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
     const r=a.getBoundingClientRect(),style=getComputedStyle(a),sc=sheet.querySelector('.sps-scroll').getBoundingClientRect();
     const intersection=Math.min(r.bottom,sc.bottom,innerHeight)-Math.max(r.top,sc.top,0);
     check(r.width>0&&r.height>0&&intersection>0&&style.display!=='none'&&style.visibility==='visible'&&style.pointerEvents!=='none'&&a.target==='_blank'&&a.rel.split(/\s+/).includes('noopener')&&a.rel.split(/\s+/).includes('noreferrer'),e.id+' inaccessible link');
     linksChecked++;
    }
    if(e.fix){if(e.fix.mode==='drop')check(!hrefs.includes(e.target),e.id+' forbidden legacy anchor');else{const matching=anchors.filter(a=>a.getAttribute('href')===e.target);check(matching.length===1,e.id+' preserved role anchor');if(e.fix.mode==='label')check(matching[0]?.textContent===e.fix.label,e.id+' explicit guide role');}}
    if(e.needsLicense){check(hrefs.filter(u=>new RegExp("^https://creativecommons\\.org/licenses/by/4\\.0/(?:deed(?:\\.[a-zA-Z-]+)?|legalcode(?:\\.[a-zA-Z-]+)?)?$").test(u)).length===1,e.id+' exact license link');licenseCount++;}
    if(e.fix)residualProof.push({row:e.fix.row,id:e.id,mode:e.fix.mode,targetAnchors:hrefs.filter(u=>u===e.target).length,label:anchors.find(a=>a.getAttribute('href')===e.target)?.textContent||null,licenseRequired:e.needsLicense,licensePresent:hrefs.some(u=>new RegExp("^https://creativecommons\\.org/licenses/by/4\\.0/(?:deed(?:\\.[a-zA-Z-]+)?|legalcode(?:\\.[a-zA-Z-]+)?)?$").test(u))});
    const spec=e.spec,px=sheet.querySelector('.sengoku-pin-position-evidence'),gy=sheet.querySelector('.sengoku-pin-general-evidence');
    check(s.approval.sheetRow===spec.body&&s.approval.version===spec.bodyVersion&&s.pinApproval.sheetRow===spec.pos&&s.pinApproval.version===spec.posVersion,e.id+' both version bindings');
    if(spec.role==='X'||spec.role==='Y'){
     const isX=spec.role==='X',el=isX?px:gy,other=isX?gy:px,exact=anchors.filter(a=>a.getAttribute('href')===spec.href);
     check(!!el&&!other&&exact.length===1&&el.textContent.includes(isX?'個別位置根拠：':'個別位置根拠ではありません'),e.id+' approved role/one exact href');
     const direct=el?.querySelector('a');
     check(direct?.getAttribute('href')===spec.href||(!direct&&exact[0]?.textContent.includes(isX?'個別位置根拠':'一般・広域・史実出典')&&el?.textContent.includes('同一URLは上記リンク')),e.id+' actionable role link');
     if(isX)xCount++;else yCount++;
     if(spec.replace)check(!hrefs.includes(spec.replace),e.id+' raw replacement forbidden');
     if(spec.credit){const name=spec.credit==='poi'?'施設・地点項目データセット':'地名項目データセット',doi=spec.credit==='poi'?'10.20676/00000456':'10.20676/00000448';check(['日本歴史地名大系',name,'CODH','CC BY 4.0',doi].every(v=>t.includes(v)),e.id+' dataset-specific credit');credits++;}
     if(addedFive[e.id]){const f=addedFive[e.id];check(s.pinApproval.sheetRow===f.pos&&s.pinApproval.version==='v2'&&s.approval.sheetRow===f.body&&s.approval.version==='v3'&&s.pinReview.accessStatus===f.color&&JSON.stringify(s.point)===JSON.stringify(f.point),e.id+' retained five');check(hrefs.includes(f.primary)&&(!f.raw||!hrefs.includes(f.raw)),e.id+' primary/raw URL');}
    }else{
     check(!px&&!gy,e.id+' no unauthorized role');
     if(spec.role==='hold')holdCount++;else if(spec.role==='excluded')excludedCount++;else{tanoCount++;check(t.includes('格子中心')&&s.pinReview.positionEvidenceUrl===null,e.id+' Tano exception');}
     if(e.position&&hrefs.includes(e.position)){const a=anchors.find(a=>a.getAttribute('href')===e.position);legacyLinks.push({id:e.id,row:spec.row,role:spec.role,label:a?.textContent||''});}
    }
    sitePinSheet.close();
   }
   const hidden=[...sengokuV2Catalog.sites.values()].filter(s=>!s.publicPin);
   check(hidden.length===52&&hidden.every(s=>SengokuPinDisplay.positionEvidence(s)===null&&SengokuPinDisplay.generalEvidence(s)===null),'nonpublic position exclusion');
   check(before===JSON.stringify({...currentBackup(),createdAt:null}),'storage changed');
   return {seen:seen.size,linksChecked,structured,legacy,xCount,yCount,holdCount,excludedCount,tanoCount,credits,licenseCount,residualProof,legacyLinks,hidden:hidden.length,failures:failure.slice(0,25),failureCount:failure.length};
  },{expected,addedFive});
  console.log('SOURCE_LINK_REAL_DOM_RESULT',JSON.stringify({label,...result}));
  a.equal(result.failureCount,0,JSON.stringify(result.failures));
  a.deepEqual([result.seen,result.linksChecked,result.structured,result.legacy,result.xCount,result.yCount,result.holdCount,result.excludedCount,result.tanoCount,result.credits,result.legacyLinks.length,result.hidden],[554,1211,18,536,487,11,19,36,1,245,5,52]);
  a.equal(result.licenseCount,294);a.equal(result.residualProof.length,37);a.equal(result.residualProof.filter(x=>x.mode==='drop'&&x.targetAnchors===0).length,28);
  console.log('RESIDUAL37_ROLE_PROOF',JSON.stringify({label,rows:result.residualProof}));
  console.log('CODH_LICENSE_EXACT_PASS',JSON.stringify({label,sites:result.licenseCount}));
  // All actual history cards, related sites and representative list/detail paths.
  const originalPoints=JSON.parse(gitFile('geo-municipal-review/municipal-display-points.json')).entries;
  const originalRep=JSON.parse(gitFile('data/municipal-representative-release.json')).entries;
  const codes=new Set(originalRep.flatMap(x=>x.codes)),offices=originalPoints.filter(x=>codes.has(x.code)).map(x=>({code:x.code,source:x.sourceURL,license:x.license.includes('CC BY 4.0')?licenseUrl:'https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html',credit:x.attribution}));
  const hiddenPositions=json.sites.filter(x=>!x.publicPin).flatMap(x=>x.sourceUrls.filter(u=>/^https:\/\/geoshape\.ex\.nii\.ac\.jp\/nrct-poi\/resource\/\d{2}\/\d+\.html$/.test(u)).map(u=>({id:x.siteId,people:x.personIds,url:u})));
  a.equal(hiddenPositions.length,5);
  const safe=u=>{if(!/^https:\/\/[a-z0-9][a-z0-9.-]*(?::443)?(?:[/?#]|$)/i.test(u)||/[。；、【】\s\\\u0000-\u001f\u007f]/u.test(u)||/%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(u))return false;try{const p=new URL(u);return p.protocol==='https:'&&!p.username&&!p.password&&!p.port&&/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(p.hostname)&&!/\.(?:local|localhost|internal|invalid|test|example|onion|home|lan)$/.test(p.hostname)}catch{return false}};
  const histories=json.histories.map(h=>({id:h.historyId,person:h.personId,urls:[...new Set(h.sourceUrls.filter(u=>safe(u)&&!hiddenPositions.some(x=>x.people.includes(h.personId)&&x.url===u)))]}));
  const siteSources=json.sites.map(s=>({id:s.siteId,urls:[...new Set(s.sourceUrls.filter(u=>safe(u)&&!hiddenPositions.some(x=>x.id===s.siteId&&x.url===u)))]}));
  const other=await page.evaluate(({histories,siteSources,offices})=>{
   const errors=[],ck=(v,m)=>{if(!v)errors.push(m)},before=JSON.stringify({...currentBackup(),createdAt:null}),storage=()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])),store=storage(),saved={...sengokuFound};
   const hrefs=el=>[...el.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'));
   const checkAnchors=(node,urls,id)=>{const anchors=[...node.querySelectorAll('a[href]')];ck(JSON.stringify(hrefs(node))===JSON.stringify(urls),id+' hrefs');ck(new Set(hrefs(node)).size===urls.length,id+' duplicates');ck(anchors.every(a=>a.target==='_blank'&&a.rel.includes('noopener')&&a.rel.includes('noreferrer')&&getComputedStyle(a).display!=='none'&&getComputedStyle(a).visibility!=='hidden'&&a.getBoundingClientRect().width>0&&a.getBoundingClientRect().height>0),id+' visible and safe');};
   let groups=0,memberships=0,groupLinks=0,historyCount=0,historyLinks=0,relatedCount=0,relatedLinks=0,lockedCount=0;
   for(const o of offices){const ok=municipalRepUI.openGroup(o.code),sheet=document.querySelector('#sengokuPinSheet'),g=municipalRepUI.groups.get(o.code);
    ck(ok&&g&&sheet.textContent.includes(o.credit)&&sheet.textContent.includes('概略的な代表点'),o.code+' group credit');if(!ok||!g)continue;
    checkAnchors(sheet,[o.source,o.license],o.code+' representative');groups++;groupLinks+=hrefs(sheet).length;
    for(const s of g.sites){const b=[...sheet.querySelectorAll('button[data-site-id]')].find(b=>b.dataset.siteId===s.id);ck(!!b,s.id+' representative detail button');if(!b)continue;b.click();ck(sitePinSheet.activeSiteId==='municipal:detail:'+o.code+':'+s.id&&sheet.textContent.includes(s.name),s.id+' detail opened');checkAnchors(sheet,[],s.id+' hidden site detail');memberships++;municipalRepUI.openGroup(o.code);}
    sitePinSheet.close();
   }
   // Only an in-memory QA fixture; no writes to the user's records.
   try{
    for(const h of histories)sengokuFound[h.id]={at:'2020-01-01T00:00:00.000Z',basis:sengokuV2Catalog.version};
    const byPerson=new Map();for(const h of histories){if(!byPerson.has(h.person))byPerson.set(h.person,[]);byPerson.get(h.person).push(h);}
    const bySite=new Map(siteSources.map(s=>[s.id,s.urls]));
    for(const [id,hs] of byPerson){const p=sengokuV2Catalog.people.get(id);ck(!!p,id+' person');if(!p)continue;showSengokuPerson({id,name:p.name});
     const detail=document.querySelector('#sengokuDetail'),historyRows=[...detail.querySelectorAll('[data-history-id]')],related=[...detail.querySelectorAll('.sengoku-related-site')];ck(historyRows.length===hs.length,id+' history count');
     for(const h of hs){const row=historyRows.find(r=>r.dataset.historyId===h.id);ck(!!row,h.id+' history DOM');if(!row)continue;checkAnchors(row,h.urls,h.id);ck(!h.urls.length||row.textContent.includes('史実・経歴出典（位置・見学案内ではありません）'),h.id+' history role');historyCount++;historyLinks+=hrefs(row).length;}
     ck(related.length===relatedSengokuSites(id).length,id+' related count');
     for(const row of related){const sid=row.dataset.siteId,urls=bySite.get(sid);ck(!!urls,sid+' fixed source');if(!urls)continue;checkAnchors(row,urls,sid+' related');ck(!urls.length||row.textContent.includes('史跡本文出典（個別位置根拠ではありません）'),sid+' related role');relatedCount++;relatedLinks+=hrefs(row).length;}
    }
    for(const k of Object.keys(sengokuFound))delete sengokuFound[k];Object.assign(sengokuFound,saved);
    const pair=[...byPerson.entries()].find(([,hs])=>hs.length>1&&hs.some(h=>h.urls.length));
    ck(!!pair,'locked fixture present');if(pair){const [id,hs]=pair,p=sengokuV2Catalog.people.get(id);for(const h of hs)delete sengokuFound[h.id];const earned=hs[0];sengokuFound[earned.id]={at:'2020-01-01T00:00:00.000Z',basis:sengokuV2Catalog.version};showSengokuPerson({id,name:p.name});for(const row of document.querySelectorAll('#sengokuDetail [data-history-id]')){if(row.dataset.historyId===earned.id){checkAnchors(row,earned.urls,earned.id+' earned fixture');continue;}ck(row.textContent.includes('未発見の足跡')&&hrefs(row).length===0,row.dataset.historyId+' locked sources');lockedCount++;}ck(lockedCount===hs.length-1&&lockedCount>0,'locked fixture count');}
   }finally{for(const k of Object.keys(sengokuFound))delete sengokuFound[k];Object.assign(sengokuFound,saved);selectedSengokuPersonId=null;document.querySelector('#sengokuDetail').replaceChildren();refreshSengokuPins();refreshSengokuAreaHighlights();renderSengoku();}
   ck(before===JSON.stringify({...currentBackup(),createdAt:null}),'backup changed');ck(store===storage(),'storage changed');
   return {groups,memberships,groupLinks,historyCount,historyLinks,relatedCount,relatedLinks,lockedCount,errorCount:errors.length,errors:errors.slice(0,25)};
  },{histories,siteSources,offices});
  console.log('SOURCE_OTHER_DOM_RESULT',JSON.stringify({label,...other}));a.equal(other.errorCount,0,JSON.stringify(other.errors));a.equal(other.groups,46);a.equal(other.memberships,52);a.equal(other.groupLinks,92);a.equal(other.historyCount,1699);a.equal(other.historyLinks,histories.reduce((n,x)=>n+x.urls.length,0));a.equal(other.relatedCount,103);a.ok(other.lockedCount>0);console.log('SOURCE_OTHER_DOM_PASS',JSON.stringify({label,...other}));
  // Old regional mode only: representative existing article rendering regression,
  // not a new article-by-article rights or approval audit.
  await page.locator('[data-collection-mode="regional"]').click();
  const regional=await page.evaluate(()=>{
   const before=JSON.stringify({...currentBackup(),createdAt:null}),v=regionEncyclopedia.previewArea('13209');
   if(v.status!=='open'||!v.items.length)return {ok:false,reason:'no visited article'};
   const item=v.items[0],opened=regionEncyclopedia.openItem('13209',item.id),d=document.querySelector('#regionalDialog');
   const links=[...d.querySelectorAll('a[href]')].map(a=>({href:a.getAttribute('href'),label:a.textContent,rel:a.rel,target:a.target}));
   const ok=opened&&d.open&&d.textContent.includes(item.name)&&d.textContent.includes('出典')&&links.length>0&&links.every(a=>a.href.startsWith('https://')&&a.label&&a.target==='_blank'&&a.rel.includes('noopener'));
   d.close();return {ok,links:links.length,storage:before===JSON.stringify({...currentBackup(),createdAt:null})};
  });
  a.ok(regional.ok&&regional.storage,JSON.stringify(regional));a.deepEqual(errors,[]);
  console.log('SOURCE_LINK_REAL_DOM_PASS',JSON.stringify({label,public:554,hidden:52,links:result.linksChecked,positionVisible:487,general:11,withheld:56,regionalRegression:regional}));
 }finally{await browser.close();}
});
