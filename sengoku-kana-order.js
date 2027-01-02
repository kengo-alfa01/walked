/* M4 private, B-confirmed kana, 101 people */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SengokuKanaOrder=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const entries=Object.freeze([
  {
    "id": "sg-6eaf66c3d7c8",
    "name": "織田信長",
    "kana": "おだのぶなが"
  },
  {
    "id": "sg-f47391608dbb",
    "name": "豊臣秀吉",
    "kana": "とよとみひでよし"
  },
  {
    "id": "sg-a7bb09927601",
    "name": "徳川家康",
    "kana": "とくがわいえやす"
  },
  {
    "id": "sg-4cb1a557e060",
    "name": "北条早雲",
    "kana": "ほうじょうそううん"
  },
  {
    "id": "sg-29c3bc68aa37",
    "name": "里見義堯",
    "kana": "さとみよしたか"
  },
  {
    "id": "sg-4c0c12460efa",
    "name": "武田信玄",
    "kana": "たけだしんげん"
  },
  {
    "id": "sg-dc8c550d8769",
    "name": "上杉謙信",
    "kana": "うえすぎけんしん"
  },
  {
    "id": "sg-31e0e85d7a10",
    "name": "伊達政宗",
    "kana": "だてまさむね"
  },
  {
    "id": "sg-98139e31efb2",
    "name": "毛利元就",
    "kana": "もうりもとなり"
  },
  {
    "id": "sg-master-0817",
    "name": "黒田官兵衛",
    "kana": "くろだかんべえ"
  },
  {
    "id": "sg-b9bb61125a1b",
    "name": "真田幸村",
    "kana": "さなだゆきむら"
  },
  {
    "id": "sg-22f595e1c616",
    "name": "北条氏康",
    "kana": "ほうじょううじやす"
  },
  {
    "id": "sg-added-maeda-toshiie",
    "name": "前田利家",
    "kana": "まえだとしいえ"
  },
  {
    "id": "sg-a94db8113d4e",
    "name": "明智光秀",
    "kana": "あけちみつひで"
  },
  {
    "id": "sg-master-0891",
    "name": "小早川隆景",
    "kana": "こばやかわたかかげ"
  },
  {
    "id": "sg-819c365a83e4",
    "name": "島津義弘",
    "kana": "しまづよしひろ"
  },
  {
    "id": "sg-281d92dc2e0f",
    "name": "長宗我部元親",
    "kana": "ちょうそかべもとちか"
  },
  {
    "id": "sg-1a91ae29cb5a",
    "name": "直江兼続",
    "kana": "なおえかねつぐ"
  },
  {
    "id": "sg-2d3f90c28c8f",
    "name": "柴田勝家",
    "kana": "しばたかついえ"
  },
  {
    "id": "sg-025ab3a6ee3f",
    "name": "北条氏政",
    "kana": "ほうじょううじまさ"
  },
  {
    "id": "sg-master-0052",
    "name": "浅井長政",
    "kana": "あざいながまさ"
  },
  {
    "id": "sg-master-0077",
    "name": "足利義昭",
    "kana": "あしかがよしあき"
  },
  {
    "id": "sg-master-0080",
    "name": "足利義輝",
    "kana": "あしかがよしてる"
  },
  {
    "id": "sg-49819a572b8c",
    "name": "吉川元春",
    "kana": "きっかわもとはる"
  },
  {
    "id": "sg-60127e5bb054",
    "name": "毛利隆元",
    "kana": "もうりたかもと"
  },
  {
    "id": "sg-master-2013",
    "name": "毛利輝元",
    "kana": "もうりてるもと"
  },
  {
    "id": "sg-e04b78ac874d",
    "name": "最上義光",
    "kana": "もがみよしあき"
  },
  {
    "id": "sg-f510c1a0d1ab",
    "name": "山県昌景",
    "kana": "やまがたまさかげ"
  },
  {
    "id": "sg-af4aa93fd365",
    "name": "本多忠勝",
    "kana": "ほんだただかつ"
  },
  {
    "id": "sg-416baa3d4e63",
    "name": "本多正信",
    "kana": "ほんだまさのぶ"
  },
  {
    "id": "sg-53d7309718ae",
    "name": "真田信之",
    "kana": "さなだのぶゆき"
  },
  {
    "id": "sg-61b29c703206",
    "name": "真田昌幸",
    "kana": "さなだまさゆき"
  },
  {
    "id": "sg-master-1045",
    "name": "島左近",
    "kana": "しまさこん"
  },
  {
    "id": "sg-41b3835895a3",
    "name": "島津家久",
    "kana": "しまづいえひさ"
  },
  {
    "id": "sg-31e7289f7720",
    "name": "千利休",
    "kana": "せんのりきゅう"
  },
  {
    "id": "sg-05d4ad2ca192",
    "name": "高橋紹運",
    "kana": "たかはしじょううん"
  },
  {
    "id": "sg-6b9e823e7bf5",
    "name": "滝川一益",
    "kana": "たきがわかずます"
  },
  {
    "id": "sg-e00b2631eded",
    "name": "武田勝頼",
    "kana": "たけだかつより"
  },
  {
    "id": "sg-c091a1f2c530",
    "name": "武田信繁",
    "kana": "たけだのぶしげ"
  },
  {
    "id": "sg-98514cee0056",
    "name": "武田信虎",
    "kana": "たけだのぶとら"
  },
  {
    "id": "sg-master-1251",
    "name": "竹中半兵衛",
    "kana": "たけなかはんべえ"
  },
  {
    "id": "sg-fa767bbaaf2c",
    "name": "立花道雪",
    "kana": "たちばなどうせつ"
  },
  {
    "id": "sg-master-1262",
    "name": "立花宗茂",
    "kana": "たちばなむねしげ"
  },
  {
    "id": "sg-c33de3cf7739",
    "name": "伊達成実",
    "kana": "だてしげざね"
  },
  {
    "id": "sg-0b974357bac7",
    "name": "加藤清正",
    "kana": "かとうきよまさ"
  },
  {
    "id": "sg-a8cfe1245acb",
    "name": "柿崎景家",
    "kana": "かきざきかげいえ"
  },
  {
    "id": "sg-added-kunohe-masazane-20261114",
    "name": "九戸政実",
    "kana": "くのへまさざね"
  },
  {
    "id": "sg-master-0970",
    "name": "佐竹義重",
    "kana": "さたけよししげ"
  },
  {
    "id": "sg-person-saito-dosan",
    "name": "斎藤道三",
    "kana": "さいとうどうさん"
  },
  {
    "id": "sg-24684888730a",
    "name": "三好長慶",
    "kana": "みよしながよし"
  },
  {
    "id": "sg-master-2001",
    "name": "村上義清",
    "kana": "むらかみよしきよ"
  },
  {
    "id": "sg-bdc70f64e638",
    "name": "大内義隆",
    "kana": "おおうちよしたか"
  },
  {
    "id": "sg-1cc5e9da1135",
    "name": "大友宗麟",
    "kana": "おおともそうりん"
  },
  {
    "id": "sg-master-1321",
    "name": "津軽為信",
    "kana": "つがるためのぶ"
  },
  {
    "id": "sg-fa0a6f0c8900",
    "name": "島津義久",
    "kana": "しまづよしひさ"
  },
  {
    "id": "sg-master-1337",
    "name": "筒井順慶",
    "kana": "つついじゅんけい"
  },
  {
    "id": "sg-e64d13aedffc",
    "name": "藤堂高虎",
    "kana": "とうどうたかとら"
  },
  {
    "id": "sg-master-1119",
    "name": "陶晴賢",
    "kana": "すえはるかた"
  },
  {
    "id": "sg-master-1516",
    "name": "鍋島直茂",
    "kana": "なべしまなおしげ"
  },
  {
    "id": "sg-added-nanbu-harumasa-20261114",
    "name": "南部晴政",
    "kana": "なんぶはるまさ"
  },
  {
    "id": "sg-901256a2d908",
    "name": "尼子晴久",
    "kana": "あまごはるひさ"
  },
  {
    "id": "sg-c594233cb2b7",
    "name": "北条氏綱",
    "kana": "ほうじょううじつな"
  },
  {
    "id": "sg-fc948f16832f",
    "name": "北条氏照",
    "kana": "ほうじょううじてる"
  },
  {
    "id": "sg-master-0734",
    "name": "北畠具教",
    "kana": "きたばたけとものり"
  },
  {
    "id": "sg-master-2169",
    "name": "龍造寺隆信",
    "kana": "りゅうぞうじたかのぶ"
  },
  {
    "id": "sg-added-aso-koremasa-20261119",
    "name": "阿蘇惟将",
    "kana": "あそこれまさ"
  },
  {
    "id": "sg-added-sagara-yoshihi-20261119",
    "name": "相良義陽",
    "kana": "さがらよしひ"
  },
  {
    "id": "sg-added-yamana-toyokuni-20261119",
    "name": "山名豊国",
    "kana": "やまなとよくに"
  },
  {
    "id": "sg-added-kikkawa-tsuneie-20261119",
    "name": "吉川経家",
    "kana": "きっかわつねいえ"
  },
  {
    "id": "sg-added-oda-ujiharu-20261119",
    "name": "小田氏治",
    "kana": "おだうじはる"
  },
  {
    "id": "sg-added-ando-chikasue-20261119",
    "name": "安東愛季",
    "kana": "あんどうちかすえ"
  },
  {
    "id": "sg-added-tozawa-moriyasu-20261119",
    "name": "戸沢盛安",
    "kana": "とざわもりやす"
  },
  {
    "id": "sg-added-sogo-masayasu-20261119",
    "name": "十河存保",
    "kana": "そごうまさやす"
  },
  {
    "id": "sg-40aa320a08e4",
    "name": "松永久秀",
    "kana": "まつながひさひで"
  },
  {
    "id": "sg-596de9e9d2c2",
    "name": "山中鹿之介",
    "kana": "やまなかしかのすけ"
  },
  {
    "id": "sg-79a4eefd8d40",
    "name": "尼子経久",
    "kana": "あまごつねひさ"
  },
  {
    "id": "sg-master-0344",
    "name": "宇喜多直家",
    "kana": "うきたなおいえ"
  },
  {
    "id": "sg-master-0345",
    "name": "宇喜多秀家",
    "kana": "うきたひでいえ"
  },
  {
    "id": "sg-master-0680",
    "name": "蒲生氏郷",
    "kana": "がもううじさと"
  },
  {
    "id": "sg-master-0301",
    "name": "今川義元",
    "kana": "いまがわよしもと"
  },
  {
    "id": "sg-master-1996",
    "name": "村上武吉",
    "kana": "むらかみたけよし"
  },
  {
    "id": "sg-37fdfb0d52c1",
    "name": "石田三成",
    "kana": "いしだみつなり"
  },
  {
    "id": "sg-master-0062",
    "name": "朝倉義景",
    "kana": "あさくらよしかげ"
  },
  {
    "id": "sg-added-new14-asakura-soteki-20261120",
    "name": "朝倉宗滴",
    "kana": "あさくらそうてき"
  },
  {
    "id": "sg-added-new14-katakura-kagetsuna-20261120",
    "name": "片倉小十郎",
    "kana": "かたくらこじゅうろう"
  },
  {
    "id": "sg-added-new14-ashina-moriuji-20261120",
    "name": "蘆名盛氏",
    "kana": "あしなもりうじ"
  },
  {
    "id": "sg-added-new14-nagano-narimasa-20261120",
    "name": "長野業正",
    "kana": "ながのなりまさ"
  },
  {
    "id": "sg-added-new14-sogo-kazumasa-20261120",
    "name": "十河一存",
    "kana": "そごうかずまさ"
  },
  {
    "id": "sg-17496a5d9dfa",
    "name": "里見義弘",
    "kana": "さとみよしひろ"
  },
  {
    "id": "sg-master-0365",
    "name": "宇都宮広綱",
    "kana": "うつのみやひろつな"
  },
  {
    "id": "sg-added-matsumae-yoshihiro-20261125",
    "name": "松前慶広",
    "kana": "まつまえよしひろ"
  },
  {
    "id": "sg-added-anegakoji-yoritsuna-20261125",
    "name": "姉小路頼綱",
    "kana": "あねがこうじよりつな"
  },
  {
    "id": "sg-added-kono-michinobu-20261126",
    "name": "河野通宣",
    "kana": "こうのみちのぶ"
  },
  {
    "id": "sg-added-arima-harunobu-20261127",
    "name": "有馬晴信",
    "kana": "ありまはるのぶ"
  },
  {
    "id": "sg-added-soma-moritane-20261128",
    "name": "相馬盛胤",
    "kana": "そうまもりたね"
  },
  {
    "id": "sg-added-ito-yoshisuke-20261129",
    "name": "伊東義祐",
    "kana": "いとうよしすけ"
  },
  {
    "id": "sg-master-1781",
    "name": "細川幽斎",
    "kana": "ほそかわゆうさい"
  },
  {
    "id": "sg-334f0ad961e2",
    "name": "上杉景勝",
    "kana": "うえすぎかげかつ"
  },
  {
    "id": "sg-0dde8259f8df",
    "name": "豊臣秀長",
    "kana": "とよとみひでなが"
  },
  {
    "id": "sg-6f62edf23a38",
    "name": "丹羽長秀",
    "kana": "にわながひで"
  },
  {
    "id": "sg-df4ede094a85",
    "name": "井伊直政",
    "kana": "いいなおまさ"
  }
].map(Object.freeze));
  const byId=new Map(entries.map(e=>[e.id,e]));
  const collator=new Intl.Collator('ja',{usage:'sort',sensitivity:'variant'});
  function reading(p){
    const e=byId.get(p.id);
    return e&&e.name===p.name?e.kana:null;
  }
  function compare(a,b){
    const x=reading(a),y=reading(b);
    if(x!==null&&y===null)return -1;
    if(x===null&&y!==null)return 1;
    if(x!==null&&y!==null){const c=collator.compare(x,y);if(c)return c;}
    return a.id<b.id?-1:a.id>b.id?1:0;
  }
  function sorted(people){return [...people].sort(compare);}
  return Object.freeze({entries,reading,compare,sorted});
});
