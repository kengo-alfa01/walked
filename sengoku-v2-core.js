/* Sengoku v2 staging: approval-gated municipality history cards; legacy storage stays intact. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SengokuV2=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const SCHEMA='walked.sengoku.v2.approved.v1';
  const SOURCE='1KirrKgmmK6j9boIzsOGlGqFAGVK7t8K5yoDvWsxfSsw';
  const PEOPLE=new Set(["sg-6eaf66c3d7c8","sg-f47391608dbb","sg-a7bb09927601","sg-4cb1a557e060","sg-29c3bc68aa37","sg-4c0c12460efa","sg-dc8c550d8769","sg-31e0e85d7a10","sg-98139e31efb2","sg-master-0817","sg-b9bb61125a1b","sg-22f595e1c616","sg-added-maeda-toshiie","sg-a94db8113d4e","sg-master-0891","sg-819c365a83e4","sg-281d92dc2e0f","sg-1a91ae29cb5a","sg-2d3f90c28c8f","sg-025ab3a6ee3f","sg-master-0052","sg-master-0077","sg-master-0080","sg-49819a572b8c","sg-60127e5bb054","sg-master-2013","sg-e04b78ac874d","sg-f510c1a0d1ab","sg-af4aa93fd365","sg-416baa3d4e63","sg-53d7309718ae","sg-61b29c703206","sg-master-1045","sg-41b3835895a3","sg-31e7289f7720","sg-05d4ad2ca192","sg-6b9e823e7bf5","sg-e00b2631eded","sg-c091a1f2c530","sg-98514cee0056","sg-master-1251","sg-fa767bbaaf2c","sg-master-1262"]);
  const C20261119_PEOPLE=new Set(["sg-c33de3cf7739","sg-master-1321","sg-master-1337","sg-e64d13aedffc","sg-master-1516","sg-c594233cb2b7","sg-master-2001","sg-master-2169","sg-person-saito-dosan","sg-master-1119","sg-901256a2d908","sg-bdc70f64e638","sg-1cc5e9da1135","sg-a8cfe1245acb","sg-0b974357bac7","sg-master-0734","sg-24684888730a","sg-fa0a6f0c8900","sg-fc948f16832f","sg-master-0970","sg-added-nanbu-harumasa-20261114","sg-added-kunohe-masazane-20261114"]);
  // Fixed 2026-11-20 release: nine existing canonical ① IDs, 25 B-linked histories and exactly 19 approved historical-information pins.
  const C20261120_9_PEOPLE=new Set(["sg-added-aso-koremasa-20261119","sg-added-sagara-yoshihi-20261119","sg-added-yamana-toyokuni-20261119","sg-added-kikkawa-tsuneie-20261119","sg-added-oda-ujiharu-20261119","sg-added-ando-chikasue-20261119","sg-added-tozawa-moriyasu-20261119","sg-added-sogo-masayasu-20261119","sg-40aa320a08e4"]);
  // C v6 readiness: the next 14 people are individually approved in ⑥4452–4465.
  // Explicit IDs only; adding these does NOT authorize a publication by itself.
  const C20261128_VERSION="v2-approved-c-20261128-cv3-94";
  const RECOVERY_VERSION="v2-approved-c-20261206-recovery-v2-94";
  const NORMAL_SOMA_VERSION="v2-approved-c-20261206-normal-soma-95";
  const RIGHTS_VERSION="v2-approved-c-20261207-rights-recovery-95";
  const RIGHTS_NONE=Object.freeze({"sg2site-ieyasu-kunozan":{"approval":{"sheetRow":4894,"version":"v3","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"72da127c805d80d6ded5e6aae6e791fdfb5a60a420643609ec5d53b23abce633","kind":"史跡","personId":"sg-a7bb09927601","sourceId":"sg2site-ieyasu-kunozan"},"code":"22102","personIds":["sg-a7bb09927601"],"sourceIds":["sg2src-ieyasu-kunozan-shrine-history","sg2src-ieyasu-kunozan-shrine-grave"],"sourceUrls":["https://www.toshogu.or.jp/about/history.php","https://www.toshogu.or.jp/worship/precincts.php"],"noneApproval":{"precision":"none","approvalRow":4894,"version":"v3","approvalESHA256":"746fcb96ef91a6ff6e4ca853d7b869e8560e0afe08bcf6578f3b1e52c5b704ef","approvalNSHA256":"2d3a8a9aa9942e4080edce99fe963e4501773169657fff21b26fadd0dcd8c7f7","reviewEvidenceSHA256":"c3fa37b97c96c13d61b753691cdd76e077728d0538c96b7e894f5e12d5812567"}},"sg2site-ieyasu-oyama-council-tradition":{"approval":{"sheetRow":4895,"version":"v3","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"5a0786d8629b6f911b6240585d07128acfc72a78528cbf5ee193d7b665caea6f","kind":"史跡","personId":"sg-a7bb09927601","sourceId":"sg2site-ieyasu-oyama-council-tradition"},"code":"09208","personIds":["sg-a7bb09927601"],"sourceIds":["sg2src-ieyasu-oyama-council-monument","sg2src-ieyasu-oyama-campaign-1600"],"sourceUrls":["https://www.city.oyama.tochigi.jp/kankou-bunka/rekishi_bunka/bunkazai/page000031.html","https://www.city.oyama.tochigi.jp/kankou-bunka/rekishi_bunka/bunkazai/page000011.html"],"noneApproval":{"precision":"none","approvalRow":4895,"version":"v3","approvalESHA256":"15659e10379a29e23bbcaf1384b4de32838d121e899c4cd82a8649841195c7bb","approvalNSHA256":"4c532b9f3da46c7a2cde39cdf2de7269845236ca2aea67f0ec8f162f463ba390","reviewEvidenceSHA256":"fb649005c3dda4f7ba1ef87d9fbc2f7fd213bb9e4f43dc75cb25623a1313390a"}},"sg2site-masamune-kurokawa":{"approval":{"sheetRow":4896,"version":"v5","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"64120346313521713a72574bbdaee5f3165b5d01417936195d45c37d5592b573","kind":"史跡","personId":"sg-31e0e85d7a10","sourceId":"sg2site-masamune-kurokawa"},"code":"07202","personIds":["sg-31e0e85d7a10","sg-master-0680","sg-added-new14-ashina-moriuji-20261120"],"sourceIds":["sg2src-masamune-aizu","sg2src-masamune-museum-chron"],"sourceUrls":["https://www.kw.city.aizuwakamatsu.fukushima.jp/docs/2012110600030/","https://www.city.sendai.jp/museum/shuzohin/shuzohin/shuzohin-21.html"],"noneApproval":{"precision":"none","approvalRow":4896,"version":"v5","approvalESHA256":"0499d55f589a19ce81cb93dcc3dec788fe18b939b202b97d26ff79078b178210","approvalNSHA256":"dd7ec2d5b109442461624c7128aca3c8b3e3aabdd45eaf3236625459acdb2de0","reviewEvidenceSHA256":"cb62bdd798129a9b0f01c0b75e509a5a52da85aa9a84c9981b100d3102dd749f"}},"sg2site-masamune-zuihoden":{"approval":{"sheetRow":4897,"version":"v3","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"af13bc85a3f911d2f5784edb0e942295039ccecb880144472b24f35a0ca793dd","kind":"史跡","personId":"sg-31e0e85d7a10","sourceId":"sg2site-masamune-zuihoden"},"code":"04101","personIds":["sg-31e0e85d7a10"],"sourceIds":["sg2src-masamune-zuihoden","sg2src-masamune-sendai-museum-death"],"sourceUrls":["https://www.zuihoden.com/document/qa/zuihoden/","https://www.city.sendai.jp/museum/shuzohin/shuzohin/shuzohin-20.html"],"noneApproval":{"precision":"none","approvalRow":4897,"version":"v3","approvalESHA256":"72cb098b6133276d4152c3adbce5a7ec44c23ecb148aebf862a7502912c40a23","approvalNSHA256":"2ea484ae4e3a8fb5272df7ff15a862391a0a6a5d958d886fbc6c00c7d18b6ab1","reviewEvidenceSHA256":"5129f2cbc64487073fbb0bf65cf5a281f26d5f9df48cc698cfeb1960ca742a22"}},"sg2site-motonari-tsutsumigaura":{"approval":{"sheetRow":4898,"version":"v5","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"ee4ed00d315eb3e772bcd130e092948535d01f06ba95a6170426af31132591cb","kind":"史跡","personId":"sg-98139e31efb2","sourceId":"sg2site-motonari-tsutsumigaura"},"code":"34213","personIds":["sg-98139e31efb2"],"sourceIds":["sg2src-motonari-miyajima-battle","sg2src-motonari-miyajima-history"],"sourceUrls":["https://www.miyajima.or.jp/history/gassen.html","https://www.miyajima.or.jp/history/miyajimahistory.html"],"noneApproval":{"precision":"none","approvalRow":4898,"version":"v5","approvalESHA256":"17c9de7a4e14d64cf46077fec94e6bc92aec319e79e0b4079fcd1fd861324c3e","approvalNSHA256":"ffcbeb3eb4882409a50c1f186662e45794f891eab965929f20c412b29c7ff8e8","reviewEvidenceSHA256":"d6e2b63171ed3325f858fd01f2f3439b11726364a6b2c73e0ce7dbaf32d01560"}},"sg2site-ujiyasu-toumyoji":{"approval":{"sheetRow":4899,"version":"v4","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"a3d7b80449c6ab8a53b79f62d901d9801a18885d4482b79b073b8ca21b2e0d48","kind":"史跡","personId":"sg-22f595e1c616","sourceId":"sg2site-ujiyasu-toumyoji"},"code":"11201","personIds":["sg-22f595e1c616"],"sourceIds":["sg2src-ujiyasu-kawagoe-toumyoji","sg2src-ujiyasu-kawagoe-night"],"sourceUrls":["https://www.city.kawagoe.saitama.jp/kurashi/bunka/1003787/1003798/1004071.html","https://www.city.kawagoe.saitama.jp/shisei/mayor/1018956.html"],"noneApproval":{"precision":"none","approvalRow":4899,"version":"v4","approvalESHA256":"95902e062a9caf2df16b8e74b769b5d43bfb071704dc6071b74bf506ee84e6ed","approvalNSHA256":"bfde64e8a09d00bd06a564ab26a26c60490b8fd262c12637d63a03e7c3405ac8","reviewEvidenceSHA256":"b4a8e3899134699a155980e85c9ea2ac80fab01522b8e7fbeb72ce05995a8316"}},"sg2site-yoshiaki-ichijoin":{"approval":{"sheetRow":4900,"version":"v3","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"3824b90a6fb8d8a2f925e259e03daa4094ab565f007b2de69abec5f108f763da","kind":"史跡","personId":"sg-master-0077","sourceId":"sg2site-yoshiaki-ichijoin"},"code":"29201","personIds":["sg-master-0077"],"sourceIds":["sg2src-yoshiaki-kotobank-life","sg2src-yoshiaki-nara-ichijoin-history"],"sourceUrls":["https://kotobank.jp/word/%E8%B6%B3%E5%88%A9%E7%BE%A9%E6%98%AD-14542","https://www.city.nara.lg.jp/site/bunkazai/221035.html"],"noneApproval":{"precision":"none","approvalRow":4900,"version":"v3","approvalESHA256":"096fdc3ae0efe22702225574ec1b6d8fc38ae24f33a949fc640d316d7ec1a765","approvalNSHA256":"738c900346c4bffe49a25cc36acf09b814b129eaf6a79752db988897ac89e79c","reviewEvidenceSHA256":"e9a20ff1517c7e525c44051920eaed459d2914403ca17e5b6ff64733aaaaf39a"}},"sg2site-rikyu-nanshuji":{"approval":{"sheetRow":4901,"version":"v4","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"91440e0fc2f9bfff1b42a1cfae461536be10f49ef119c4c03fe9927018994b5a","kind":"史跡","personId":"sg-31e7289f7720","sourceId":"sg2site-rikyu-nanshuji"},"code":"27141","personIds":["sg-31e7289f7720"],"sourceIds":["sg2src-rikyu-sakai-nanshuji-20261109","sg2src-rikyu-omotesenke-1571-1580-20261109","sg2src-a13-rikyu-jissoan-sakailibrary-20261121"],"sourceUrls":["https://www.city.sakai.lg.jp/kanko/sakai/alacarte/jinja.html","https://www.omotesenke.jp/chanoyu/nenpyo/r_nenpyo_4_1.html","https://www.lib-sakai.jp/kyoudo/sakai_taikan/sakaiTaikan_11.htm"],"noneApproval":{"precision":"none","approvalRow":4901,"version":"v4","approvalESHA256":"002d391a3c8c5fe7703b8b65f5dbb9e68863b5b773feece03ee33829ad2b14d3","approvalNSHA256":"eb69dab0fa98530bab05e7d5e28e82a8e53c9d312e74e89ac03b27838247e283","reviewEvidenceSHA256":"17d268d06e793779537ce4ecdc158b152f4d5edb6a94e43d574094c217da3c61"}},"sg2site-rikyu-jukoin":{"approval":{"sheetRow":4902,"version":"v4","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"b75ddf458d39d368496363fd0b16fa751206b1fba3600981c40c24094a7ad55d","kind":"史跡","personId":"sg-31e7289f7720","sourceId":"sg2site-rikyu-jukoin"},"code":"26101","personIds":["sg-31e7289f7720"],"sourceIds":["sg2src-rikyu-kyoto-jukoin-20261109","sg2src-rikyu-omotesenke-1581-1590-20261109","sg2src-rikyu-omotesenke-after-20261109"],"sourceUrls":["https://ja.kyoto.travel/tourism/single02.php?category_id=9&tourism_id=21","https://www.omotesenke.jp/chanoyu/nenpyo/r_nenpyo_5_2.html","https://www.omotesenke.jp/chanoyu/7_2_31b.html"],"noneApproval":{"precision":"none","approvalRow":4902,"version":"v4","approvalESHA256":"e4acbc921ea68a667275839f84a0f367c77e6435f86cc07320639857004ccc01","approvalNSHA256":"e73fc6f65e87e983d05e4a89df37287c15a099442897b846b1e1dff20c2bbcf7","reviewEvidenceSHA256":"62a1826007cbeebd8f8b414b17da0dc8cc0a019cbad71d3a9b0b5421a0c2e7d5"}},"sg2site-a-iehisa-okuchi-castle":{"approval":{"sheetRow":4903,"version":"v3","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"71c06b673bb4e1aee655a0605ceb85aea0843e7844438b9a93e3f9161128f0ff","kind":"史跡","personId":"sg-41b3835895a3","sourceId":"sg2site-a-iehisa-okuchi-castle"},"code":"46224","personIds":["sg-41b3835895a3","sg-added-sagara-yoshihi-20261119"],"sourceIds":["sg2src-a-iehisa-isa-okuchi-site-20261109","sg2src-a-iehisa-miyazaki-niina-2017-20261109"],"sourceUrls":["https://www.city.isa.kagoshima.jp/blog/info-prompt/info-niro500/71943/","https://www2.lib.pref.miyazaki.lg.jp/07_history/040/010/040/44_1.pdf"],"noneApproval":{"precision":"none","approvalRow":4903,"version":"v3","approvalESHA256":"b3256618ef8ecc4e776e3636f079ad216384903ef6ca25a3fd8064256bf2344d","approvalNSHA256":"256a1582daca3189dc6c74f27a61ff605082160e0d39e626adcc46ceadffb36b","reviewEvidenceSHA256":"fcc9fe094fdf53a93de4d5e0875cd4a4925178dcd9966a0fe315fdb1676b3d95"}},"sg2site-a-kazumasu-hinaga-koshoji-20261111":{"approval":{"sheetRow":4904,"version":"v4","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"bc92d27758517effd8cebcbb70ce6ce0e5a796e3b140f71fe5726b134d7d06ab","kind":"史跡","personId":"sg-6b9e823e7bf5","sourceId":"sg2site-a-kazumasu-hinaga-koshoji-20261111"},"code":"24202","personIds":["sg-6b9e823e7bf5"],"sourceIds":["sg2src-a-kazumasu-yokkaichi-20261111"],"sourceUrls":["https://www.city.yokkaichi.lg.jp/www/contents/1616648028915/index.html"],"noneApproval":{"precision":"none","approvalRow":4904,"version":"v4","approvalESHA256":"bea6f6b18e04a0a52a200cde14ec4dc64185ee99046b70cf1275becc4a93d7e5","approvalNSHA256":"2412cbce4bcbce6e3925692709f844637e0d9695b1b0f0b433a158dba7d5a82f","reviewEvidenceSHA256":"b1e01dc96ebe44d1722f4c5de2771bb281838faba1842b879236555dcc70a7fd"}}});
  const FINITE_PRIORITY_VERSION="v2-approved-c-20261209-shigisan-red-95";
  const USUI_REBASE_VERSION="v2-approved-c-20261210-usui-geo-95";
  const REV18_VERSION="v2-approved-c-20261212-source-rev18-95";
  const REV18_PIN_META=Object.freeze({"sg2site-iehisa-sadowara":[4972,300,131.425852,32.047864,"yellow","2026-12-11","v4"],"sg2site-a-joun-iwaya-20261111":[4973,321,130.520297,33.525867,"green","2026-12-11","v4"],"sg2site-a-katsuyori-akechi-20261111":[4974,330,137.394414,35.303722,"green","2026-12-11","v4"],"sg2site-a-katsuyori-shinpu-20261111":[4975,331,138.42524,35.735151,"green","2026-12-11","v4"],"sg2site-a-katsuyori-keitokuin-20261111":[4976,333,138.803513,35.64085,"green","2026-12-11","v5"],"sg2site-a-nobutora-daisenji-20261111":[4977,337,138.580048,35.675903,"green","2026-12-11","v4"],"sg2site-a-nobutora-keisenin-20261111":[4978,338,138.082214,35.830544,"green","2026-12-11","v4"],"sg2site-a-hanbei-bodaizan-20261111":[4979,341,136.483144,35.392805,"green","2026-12-11","v4"],"sg2site-a-dosetsu-tachibanajo-20261111":[4980,346,130.468084,33.679833,"green","2026-12-11","v4"],"sg2site-a-dosetsu-baigakuji-20261111":[4981,347,130.471558,33.686947,"green","2026-12-11","v5"],"sg2site-a-muneshige-otsu-20261111":[4982,350,135.864026,35.011417,"green","2026-12-11","v4"],"sg2site-a-muneshige-hara-20261111":[4983,354,130.254196,32.629223,"green","2026-12-11","v4"],"sg2site-a-muneshige-fukugonji-20261111":[4984,355,130.405594,33.158405,"green","2026-12-11","v4"],"sg2site-a-kazumasu-yadacastle-20261111":[4985,356,136.67572,35.061234,"green","2026-12-11","v4"],"sg2site-a28-murakami-shioda-20261121":[4986,495,138.19609,36.339715,"green","2026-12-11","v2"],"sg2site-a28-murakami-nechi-20261121":[4987,496,137.869634,36.959569,"yellow","2026-12-11","v2"],"sg2site-a30-takanobu-suko-20261121":[4988,499,130.10405,33.179999,"red","2026-12-11","v3"],"sg2site-a27-ujitsuna-taisekiji-1537-20261121":[4989,494,138.583466,35.281353,"red","2026-12-11","v2"]});
  const REV18_SITE_SHA=Object.freeze({"sg2site-iehisa-sadowara":"540777101740629c090b4e8421c5d20ad438fe19ce34051b75834779bd60c0a6","sg2site-a-joun-iwaya-20261111":"bc3c6627b68203418e6730d0278f4a432ddaf7e4e081250e0212b18f2b23f02f","sg2site-a-katsuyori-akechi-20261111":"d6435cda5969d76687057d23784f6fa8e25c768a3ae42537465d8ceebc9d28e1","sg2site-a-katsuyori-shinpu-20261111":"05763355186341182870ab9c935ac56b3823ddae4cbeb415f54e59358fee35ed","sg2site-a-katsuyori-keitokuin-20261111":"fdcd5fbf573d01ada17d663829f65518a21b6f2c73078842bb7498f8e793f0fc","sg2site-a-nobutora-daisenji-20261111":"28990495042120d7fbd2650220167f473ba6baafdd26a180e3521d81e9c8753a","sg2site-a-nobutora-keisenin-20261111":"37f0c865995846cddef19e519d9d053bc3b1d76812722167fc5c13689e1d416d","sg2site-a-hanbei-bodaizan-20261111":"ace6f6a87dbb018554ef3eb7ff168a473485955bdeb3942cbfb598d7910a9528","sg2site-a-dosetsu-tachibanajo-20261111":"e9c87599672d87217040808f797f741503344286a3f15d746b6fc4e7de53893d","sg2site-a-dosetsu-baigakuji-20261111":"063583e689da743b1cf64019a740a2ad0025df091ac2aa3dccbf024024570dad","sg2site-a-muneshige-otsu-20261111":"0fec08d7dbbc5dafa616f5ee5bbf0a0f30d7c3460209ea348d06651ced7e0f1b","sg2site-a-muneshige-hara-20261111":"d515213f2bae253c3831e6eddcd63ca801e4b1ab32a81194ef0b8401fb3b8c2d","sg2site-a-muneshige-fukugonji-20261111":"884016150a9833909a3058aec4287aa067491104c0c6843988fd7acba816727b","sg2site-a-kazumasu-yadacastle-20261111":"003034ddbbd7db9b05066002e9cf8a589f962f52f1c1639f9c069d8e681cc9df","sg2site-a28-murakami-shioda-20261121":"960f84435295367234e3c7676e81c239932169e6be8a1667f27df64024354df1","sg2site-a28-murakami-nechi-20261121":"2949f2684adbc861055806f076da4baaba9acb2d3a3a5f3731f1e193d4ded459","sg2site-a30-takanobu-suko-20261121":"fd99fdd891ddb353d516161ab0e6f6266405e7443b6565341912c1b6b435ee1d","sg2site-a27-ujitsuna-taisekiji-1537-20261121":"9c6593bf6d218797cae6f0d4d0b28d6978ecb8445df4b9ec2772b1901734798f"});
  const DEP5_REPAIR="v2-approved-c-20261212-source-rev18-okamoto-95",DEP5_CONTEXT="v2-approved-c-20261212-dep5-private-context-96",DEP5_ITO_PID="sg-added-ito-yoshisuke-20261129";
  const FINAL20_VERSION="v2-approved-c-20261212-rev18-okamoto-arima-95";
  const FINAL51_VERSION="v2-approved-c-20261212-source-ito51-96";
  const KONO_RELATED_VERSION="v2-approved-c-20261213-kono-related1-96";
  const NEXT="v2-approved-c-20261217-three-99",NEXT_PINS={"sg2site-a-yusai-yumi-20261129": [4733, 635, 135.146638, 35.564999, "yellow", "2026-11-29", "v1"], "sg2site-a-yusai-miya-20261129": [4734, 637, 135.198329, 35.536533, "yellow", "2026-11-29", "v1"], "sg2site-a-yusai-taisho-20261129": [4735, 640, 130.731163, 32.820679, "yellow", "2026-11-29", "v1"], "sg2site-a-yusai-tanabe-20261129": [4755, 638, 135.330669, 35.446272, "green", "2026-11-29", "v2"], "sg2site-a-yusai-tenju-20261129": [4756, 639, 135.79211, 35.010335, "yellow", "2026-11-29", "v2"], "sg2site-a-yusai-suizen-20261129": [4852, 641, 130.73563, 32.790748, "yellow", "2026-12-03", "v4"], "sg2site-a-kagekatsu-kaba-20261130": [4824, 653, 138.821865, 37.027496, "yellow", "2026-12-01", "v2"], "sg2site-a-kagekatsu-otate-20261130": [4825, 654, 138.2355, 37.16745, "green", "2026-12-01", "v2"], "sg2site-a-kagekatsu-same-20261130": [4826, 655, 138.228855, 37.051259, "red", "2026-12-01", "v2"], "sg2site-a-kagekatsu-shibata-20261130": [4827, 656, 139.326015, 37.954781, "red", "2026-12-01", "v2"], "sg2site-a-kagekatsu-tsuruko-20261130": [4828, 657, 138.264814, 38.019267, "red", "2026-12-01", "v2"], "sg2site-a-kagekatsu-kozashi-20261130": [4846, 659, 139.89581, 37.513648, "red", "2026-12-02", "v2"], "sg2site-a-kagekatsu-shigino-20261130": [4847, 660, 135.55, 34.691, "yellow", "2026-12-02", "v2"], "sg2site-a-kagekatsu-grave-20261130": [4848, 661, 140.091621, 37.914437, "yellow", "2026-12-02", "v2"], "sg2site-a-kagekatsu-houon-20261130": [4829, 662, 140.09198, 37.913605, "yellow", "2026-12-01", "v2"], "sg2site-a-kagekatsu-koya-20261130": [4849, 663, 135.598084, 34.216828, "red", "2026-12-02", "v2"], "sg2site-a-kagekatsu-matsuida-20261130": [4836, 664, 138.792721, 36.321213, "red", "2026-12-01", "v2"], "sg2site-a-hidenaga-takeda-20261206": [4867, 667, 134.829168, 35.300604, "red", "2026-12-06", "v1"], "sg2site-a-hidenaga-arikoyama-20261206": [4868, 668, 134.878115, 35.455515, "red", "2026-12-06", "v1"], "sg2site-a-hidenaga-ichinomiya-20261206": [4870, 670, 134.463233, 34.03405, "red", "2026-12-06", "v1"], "sg2site-a-hidenaga-shungaku-20261206": [4869, 672, 135.784149, 34.650768, "green", "2026-12-06", "v1"]};
  const isFinal51Version=v=>v===NEXT||v===FINAL51_VERSION||v===KONO_RELATED_VERSION;
  const isDep5Version=v=>v===DEP5_REPAIR||v===FINAL20_VERSION||isFinal51Version(v);
  const DEP5_NONE=Object.freeze({"approval":{"sheetRow":4994,"version":"v2","user":"公開OK","quality":"品質合格","rights":"自治体確認済・権利OK","handoff":"C候補（別途公開承認）","sourceMatch":"一致","sha256":"3c25862732025b8052215d4e5583a7048fc9a1fbb90a16d9800436a3fea57366","kind":"史跡","personId":"sg-17496a5d9dfa","sourceId":"sg2site-a-yoshihiro-okamoto-20261125"},"noneApproval":{"precision":"none","approvalRow":4994,"version":"v2","approvalESHA256":"254da0134adbd1428a7363fda1cf4e07c82752ea9b9b060bc3be215a09da1b0b","approvalNSHA256":"251323f87e02c014ca4b70a7de97abccb4f803617f47eec63c10379ceeb70436","reviewEvidenceSHA256":"04a7a90de2a95cd73403eb2e0c76679f6f111fb11e39a24664903540fe7e5dc2"},"sourceIds":["sg2src-a-yoshihiro-okamoto-20261125","sg2src-a-yoshihiro-local-20261125","sg2src-a-yoshihiro-bio-20261125"],"sourceUrls":["https://www.city.minamiboso.chiba.jp/0000012963.html","https://nippon.zaidan.info/seikabutsu/2005/00354/contents/0044.htm","https://www.city.tateyama.chiba.jp/satomi/kanzenban/kan_4shou/k4shou_3/k4shou_3min.html"],"personIds":["sg-17496a5d9dfa"],"code":"12234"});
  const DEP5_ITO_PIN_META=Object.freeze({"sg2site-a-ito-miya-20261129":[4704,631,131.410754,31.968532,"yellow","2026-11-29","v1"],"sg2site-a-ito-tono-20261129":[4705,630,131.374782,32.060642,"yellow","2026-11-29","v1"],"sg2site-a-ito-koba-20261129":[4706,632,130.984578,32.002623,"yellow","2026-11-29","v1"],"sg2site-a-ito-hoki-20261129":[4707,633,131.405648,32.142321,"yellow","2026-11-29","v1"],"sg2site-a-ito-jikou-20261129":[4708,634,135.47345,34.571903,"yellow","2026-11-29","v1"],"sg2site-a-ito-kinpaku-20261130":[4855,652,131.429236,32.049397,"yellow","2026-12-03","v2"]});
  const isRightsVersion=v=>v===RIGHTS_VERSION||v===FINITE_PRIORITY_VERSION||v===USUI_REBASE_VERSION||v===REV18_VERSION||isDep5Version(v);
  const isSomaVersion=v=>v===NORMAL_SOMA_VERSION||isRightsVersion(v);
  const SOMA_PID="sg-added-soma-moritane-20261128";
  const is94Version=v=>v===C20261128_VERSION||v===RECOVERY_VERSION||isSomaVersion(v);
  const C20261128_PEOPLE=new Set(["sg-added-kono-michinobu-20261126","sg-added-arima-harunobu-20261127"]);
  const C20261128_PIN_META=Object.freeze({"sg2site-a-kono-zennoji-20261126":[4611,601,132.793079,33.948894,"green","2026-11-26","v1"],"sg2site-a-kono-iwagara-20261126":[4612,602,132.883685,33.838182,"yellow","2026-11-26","v1"],"sg2site-a-kono-senyuji-20261126":[4613,603,132.977532,34.013435,"green","2026-11-26","v1"],"sg2site-a-kono-iwashimizu-20261126":[4614,604,135.699585,34.879768,"green","2026-11-26","v1"],"sg2site-a-kono-kannenji-20261126":[4615,606,133.035492,33.929977,"yellow","2026-11-26","v1"],"sg2site-a-kono-oyamazumi-20261126":[4616,607,133.00518,34.24812,"green","2026-11-26","v1"],"sg2site-a-arima-hinoe-20261127":[4627,608,130.25286,32.659933,"green","2026-11-27","v1"],"sg2site-a-arima-katsumoto-20261127":[4628,615,129.693611,33.845833,"green","2026-11-27","v1"],"sg2site-a-arima-urakami-20261127":[4633,613,129.8609,32.79293,"yellow","2026-11-27","v2"],"sg2site-a-arima-kuchino-20261127":[4640,610,130.1826393,32.6122961,"green","2026-11-27","v3"],"sg2site-a-arima-nagasaki-20261127":[4641,612,129.873662,32.744507,"yellow","2026-11-27","v3"],"sg2site-a-arima-kora-20261127":[4642,614,130.562833,33.304952,"yellow","2026-11-27","v3"]});
  const C20261126_4_PEOPLE=new Set(["sg-17496a5d9dfa","sg-master-0365","sg-added-matsumae-yoshihiro-20261125","sg-added-anegakoji-yoritsuna-20261125"]);
  const C20261126_STORY_PENDING=new Set(["sg-added-matsumae-yoshihiro-20261125","sg-added-anegakoji-yoritsuna-20261125"]);
  const C20261124_14_PEOPLE=new Set(["sg-596de9e9d2c2","sg-79a4eefd8d40","sg-master-0344","sg-master-0345","sg-master-0680","sg-master-0301","sg-master-1996","sg-37fdfb0d52c1","sg-master-0062","sg-added-new14-asakura-soteki-20261120","sg-added-new14-katakura-kagetsuna-20261120","sg-added-new14-ashina-moriuji-20261120","sg-added-new14-nagano-narimasa-20261120","sg-added-new14-sogo-kazumasa-20261120"]);
  const C20261124_V7_PHASE2_PIN_META=Object.freeze({"sg2site-new14-asakura-final-20261120":[4436,455,136.485372,35.980935,"yellow","2026-11-23","v1"],"sg2site-new14-gamou-matsusaka-20261120":[4437,456,136.52581,34.575932,"green","2026-11-23","v1"],"sg2site-new14-gamou-hino-20261120":[4438,457,136.265061,35.008697,"yellow","2026-11-23","v1"],"sg2site-new14-yamanaka-ai-20261120":[4439,458,133.597832,34.779782,"yellow","2026-11-23","v1"],"sg2site-new14-ukita-okayama-20261120":[4440,459,133.93605,34.664991,"green","2026-11-23","v1"],"sg2site-new14-murakami-noshima-20261120":[4441,460,133.080872,34.183058,"red","2026-11-23","v1"],"sg2site-new14-ishida-sawayama-20261120":[4442,461,136.269383,35.27964,"yellow","2026-11-23","v1"],"sg2site-new14-ishida-sekigahara-20261120":[4443,462,136.458746,35.371796,"yellow","2026-11-23","v1"],"sg2site-new14-ukita-sekigahara-20261120":[4444,463,136.454857,35.36281,"yellow","2026-11-23","v1"],"sg2site-new14-ashina-mukaihaguro-20261120":[4445,464,139.901746,37.442931,"yellow","2026-11-23","v1"],"sg2site-a29-yamanaka-wakasa-onigajo-20261121":[3979,497,134.39852,35.336976,"red","2026-11-22","v1"],"sg2site-a34-naoie-toishi-20261121":[3909,505,134.084617,34.646483,"yellow","2026-11-22","v1"],"sg2site-a35-hideie-hachijo-grave-20261121":[3964,512,139.789564,33.104892,"green","2026-11-22","v1"],"sg2site-a39-gamou-rinkaku-20261121":[3918,518,139.93093,37.486778,"yellow","2026-11-22","v1"],"sg2site-a39-gamou-kotokuji-20261121":[3956,519,139.92868,37.495937,"yellow","2026-11-22","v1"],"sg2site-a40-yoshimoto-zentokuji-20261121":[3919,520,138.696257,35.168798,"green","2026-11-22","v1"],"sg2site-a40-yoshimoto-hanakurajo-20261121":[3920,521,138.22255,34.91573,"red","2026-11-22","v1"],"sg2site-a40-yoshimoto-daishoji-20261121":[3957,524,137.384506,34.810654,"yellow","2026-11-22","v1"],"sg2site-a43-ishida-birthplace-monument-20261121":[3923,527,136.320936,35.38642,"green","2026-11-22","v1"],"sg2site-a43-ishida-kannonji-tradition-20261121":[3958,528,136.337833,35.389306,"yellow","2026-11-22","v1"],"sg2site-a43-ishida-sangenin-20261121":[3924,529,135.745862,35.043284,"red","2026-11-22","v1"],"sg2site-a43-ishida-oshi-20261121":[3925,530,139.454862,36.136906,"green","2026-11-22","v1"],"sg2site-a43-ishida-levee-20261121":[3926,531,139.47822,36.1285,"green","2026-11-22","v1"],"sg2site-a58-katakura-kessanji-1608-20261121":[3940,563,140.617058,37.995115,"green","2026-11-22","v1"],"sg2site-a58-katakura-mausoleum-1680-20261121":[3941,564,140.590758,38.001735,"red","2026-11-22","v1"],"sg2site-a59-ashina-hanamigamori-20261121":[3942,566,139.944047,37.485178,"yellow","2026-11-22","v1"],"sg2site-a59-ashina-soeiji-20261121":[3978,567,139.94458,37.488342,"yellow","2026-11-22","v1"],"sg2site-a60-nagano-chojunji-20261121":[3996,568,138.941406,36.398724,"yellow","2026-11-22","v1"],"sg2site-a60-nagano-haruna-shrine-20261121":[3962,569,138.844771,36.451153,"green","2026-11-22","v1"],"sg2site-a61-sogo-kishiwada-1558-20261121":[3982,571,135.370786,34.45876,"green","2026-11-22","v1"],"sg2site-a61-sogo-kanshinji-1560-20261121":[3944,572,135.60112,34.436787,"yellow","2026-11-22","v1"],"sg2site-a61-sogo-rikyu-hachimangu-1549-20261121":[3945,573,135.679581,34.891644,"green","2026-11-22","v1"],"sg2site-a-hachijo-hideie-residence-20261123":[4446,575,139.7894375,33.1044375,"red","2026-11-23","v1"],"sg2site-a34-naoie-otogo-20261121":[4469,506,134.039537,34.630544,"yellow","2026-11-24","v2"],"sg2site-a34-naoie-shinjoyama-20261121":[4470,507,134.054156,34.694435,"yellow","2026-11-24","v2"],"sg2site-a34-naoie-kameyama-bizen-20261121":[4471,508,134.036354,34.706659,"red","2026-11-24","v2"],"sg2site-a34-naoie-meizenji-20261121":[4472,509,133.960286,34.66463,"red","2026-11-24","v2"],"sg2site-a34-naoie-kanagawa-20261121":[4473,510,133.93125,34.802645,"red","2026-11-24","v2"],"sg2site-a34-naoie-tenjinyama-bizen-20261121":[4474,511,134.126431,34.849084,"red","2026-11-24","v2"],"sg2site-a39-gamou-matsugashima-20261121":[4475,517,136.532654,34.605448,"yellow","2026-11-24","v2"],"sg2site-a40-yoshimoto-azukizaka-20261121":[4467,522,137.1804375,34.9303125,"green","2026-11-24","v2"],"sg2site-a40-yoshimoto-ansho-20261121":[3922,523,137.09833,34.945309,"green","2026-11-24","v1"],"sg2site-a42-murakami-genshoji-grave-20261121":[4468,526,132.3983125,33.9240625,"yellow","2026-11-24","v2"],"sg2site-a60-nagano-chonenji-graves-20261121":[4476,570,138.8908125,36.3850625,"yellow","2026-11-24","v2"]});
  const C20261124_V7_PHASE1_PIN_META=Object.freeze({"sg2site-a-yoshihiro-hachi-20261125":[4512,576,139.866653,35.005272,"green","2026-11-25","v1"],"sg2site-a-yoshihiro-usui-20261125":[4513,577,140.178667,35.738782,"yellow","2026-11-25","v1"],"sg2site-a-hirotsuna-utsunomiya-20261125":[4524,579,139.885762,36.554456,"green","2026-11-25","v1"],"sg2site-a-hirotsuna-tobiyama-20261125":[4526,581,139.96541,36.554253,"green","2026-11-25","v1"],"sg2site-a-hirotsuna-grave-20261125":[4530,585,140.136387,36.452011,"yellow","2026-11-25","v1"],"sg2site-a-matsumae-odate-20261125":[4545,586,140.109329,41.434993,"red","2026-11-25","v1"],"sg2site-a-matsumae-fukuyama-20261125":[4546,587,140.107683,41.430099,"green","2026-11-25","v1"],"sg2site-a-anegakoji-sakurabora-20261125":[4563,589,137.211639,35.880453,"red","2026-11-25","v1"],"sg2site-a-anegakoji-tenjinyama-20261125":[4564,590,137.263232,36.138093,"green","2026-11-25","v1"],"sg2site-a-anegakoji-matsukura-20261125":[4565,591,137.234774,36.12533,"yellow","2026-11-25","v1"],"sg2site-a-anegakoji-senkoji-20261125":[4566,592,137.287567,36.189518,"green","2026-11-25","v1"],"sg2site-a-anegakoji-kuzu-20261125":[4567,593,137.210581,35.875361,"green","2026-11-25","v1"],"sg2site-a-anegakoji-takahara-20261125":[4570,596,137.314644,36.323186,"yellow","2026-11-25","v1"],"sg2site-a-anegakoji-kojima-20261125":[4572,598,137.174317,36.251702,"yellow","2026-11-25","v1"],"sg2site-a-anegakoji-kotakari-20261125":[4573,599,137.106663,36.24975,"yellow","2026-11-25","v1"],"sg2site-a-anegakoji-hirose-20261125":[4574,600,137.219965,36.200248,"yellow","2026-11-25","v1"],"sg2site-a-hirotsuna-moka-20261125":[4575,580,140.0079375,36.4450625,"red","2026-11-26","v2"],"sg2site-a-hirotsuna-sotome-20261125":[4576,582,140.0080625,36.7024375,"yellow","2026-11-26","v2"],"sg2site-a-hirotsuna-takou-20261125":[4577,583,139.874314,36.430618,"red","2026-11-26","v2"],"sg2site-a-anegakoji-furukawa-20261125":[4578,597,137.172774,36.223218,"yellow","2026-11-26","v2"],"sg2site-a-matsumae-graves-20261125":[4581,588,140.106644,41.431992,"yellow","2026-11-26","v2"],"sg2site-a-katsuyori-tano-20261111":[4496,332,138.8025625,35.6409375,"yellow","2026-11-25","v3"],"sg2site-a-miy-koshimizu-20261114":[3681,424,135.336812,34.745646,"red","2026-11-20","v2"],"sg2site-a28-murakami-shioda-20261121":[3904,495,138.19609,36.339715,"green","2026-11-22","v1"],"sg2site-a28-murakami-nechi-20261121":[3905,496,137.869634,36.959569,"yellow","2026-11-22","v1"],"sg2site-a27-ujitsuna-taisekiji-1537-20261121":[3986,494,138.583466,35.281353,"red","2026-11-22","v1"],"sg2site-a-nanbu-kenyoshi-20261114":[4174,402,141.340677,40.445786,"red","2026-11-20","v2"],"sg2site-a-masakage-asuke-castle-20261115":[3682,428,137.324904,35.135323,"yellow","2026-11-20","v1"],"sg2site-a2-nobuyuki-hosenji-komatsu-20261116":[3683,430,138.238419,36.407047,"yellow","2026-11-20","v1"],"sg2site-a1-kiyomasa-hondo-castle-20261116":[3684,431,130.184219,32.460117,"red","2026-11-20","v1"],"sg2site-a2post-toyama-castle-20261118":[3685,432,137.210902,36.693304,"green","2026-11-20","v1"],"sg2site-dosan-ogawa-20261121":[3889,465,136.768752,35.563094,"red","2026-11-22","v1"],"sg2site-dosan-sagiyama-20261121":[3890,466,136.750838,35.450037,"yellow","2026-11-22","v1"],"sg2site-a4-kaki-murakami-20261121":[3983,467,139.485544,38.220293,"yellow","2026-11-22","v1"],"sg2site-a5-kita-kiriyama-castle-20261121":[3947,470,136.28926,34.523241,"yellow","2026-11-22","v1"],"sg2site-a7-kunohe-chokoji-20261121":[3950,474,141.417984,40.226349,"yellow","2026-11-22","v1"],"sg2site-a7-kunohe-shrine1538-20261121":[3951,475,141.40564,40.222469,"green","2026-11-22","v1"],"sg2site-a8-honda-sekigahara-jin-20261121":[3893,476,136.472962,35.360164,"yellow","2026-11-22","v1"],"sg2site-a10-nobuyuki-sanadabori-20261121":[3894,479,139.730774,35.682724,"red","2026-11-22","v1"],"sg2site-a12-iehisa-ise-naiku-1575-20261121":[3895,480,136.725889,34.455111,"red","2026-11-22","v1"],"sg2site-a16-katsuyori-ono-shrine-20261121":[3896,481,137.969474,36.055022,"green","2026-11-22","v1"],"sg2site-a16-katsuyori-suwahara-20261121":[3897,482,138.119899,34.81833,"yellow","2026-11-22","v1"],"sg2site-a16-katsuyori-maeyamaji-20261121":[3898,483,138.197628,36.341158,"green","2026-11-22","v1"],"sg2site-a25-takatora-zeze-20261121":[3899,488,135.894959,34.995331,"green","2026-11-22","v1"],"sg2site-a25-takatora-sasayama-20261121":[3900,489,135.217491,35.073417,"green","2026-11-22","v1"],"sg2site-a25-takatora-nanzenji-sanmon-20261121":[3901,490,135.792144,35.011372,"yellow","2026-11-22","v1"],"sg2site-a25-takatora-yao-jokoji-20261121":[3902,491,135.5981,34.6303,"yellow","2026-11-22","v1"],"sg2site-a26-nabe-saga-castle-20261121":[3903,492,130.302581,33.245342,"green","2026-11-22","v1"],"sg2site-a31-sue-daiganji-maritime-20261121":[3954,501,132.318167,34.2955,"yellow","2026-11-22","v1"],"sg2site-a31-sue-dounji-grave-20261121":[3963,502,132.335737,34.360604,"yellow","2026-11-22","v1"],"sg2site-a33-haruhisa-nakayama-shrine-1559-20261121":[3908,503,133.99456,35.10023,"red","2026-11-22","v1"],"sg2site-a36-yoshitaka-hakozaki-honden-haiden-20261121":[4447,513,130.423469,33.614575,"red","2026-11-22","v2"],"sg2site-a37-sorin-tsukumi-grave-20261121":[3965,514,131.859981,33.061892,"green","2026-11-22","v1"],"sg2site-a38-kiyomasa-nagoya-tenshudai-20261121":[3916,515,136.899688,35.18475,"red","2026-11-22","v1"],"sg2site-a41-matsunaga-darumaji-grave-20261121":[3966,525,135.706848,34.589749,"yellow","2026-11-22","v1"],"sg2site-a44-miyoshi-kenponji-motonaga-20261121":[3959,535,135.473679,34.573662,"yellow","2026-11-22","v1"],"sg2site-a46-yoshihisa-tomikuma-20261121":[3929,538,130.735888,31.727592,"yellow","2026-11-22","v1"],"sg2site-a47-ujiteru-oyama-gion-20261121":[3932,541,139.80068,36.31723,"green","2026-11-22","v1"],"sg2site-a48-satake-mito-castle-20261121":[3933,543,140.480278,36.376389,"red","2026-11-22","v1"],"sg2site-a48-satake-suwagu-20261121":[3934,544,140.543028,39.423694,"yellow","2026-11-22","v1"],"sg2site-a51-yamana-myoshinji-torinin-20261121":[3935,548,135.722361,35.022944,"red","2026-11-22","v1"],"sg2site-a5-kita-mise-yakata-20261121":[4477,468,136.4188125,34.4061875,"yellow","2026-11-24","v2"],"sg2site-a5-kita-douzuka-20261121":[4489,469,136.4194375,34.4055625,"yellow","2026-11-24","v2"],"sg2site-a6-nanbu-shizukuishi-20261121":[4478,471,140.982197,39.688889,"yellow","2026-11-24","v2"],"sg2site-a6-nanbu-nagau-20261121":[4490,472,140.7678125,40.1156875,"red","2026-11-24","v2"],"sg2site-a6-nanbu-asamizu-20261121":[4479,473,141.29977,40.47621,"yellow","2026-11-24","v2"],"sg2site-a9-masanobu-ueno-castle-20261121":[4491,477,137.1373125,35.0110625,"yellow","2026-11-24","v2"],"sg2site-a30-takanobu-seifukuji-1559-20261121":[4480,498,130.3529375,33.3448125,"yellow","2026-11-24","v2"],"sg2site-a30-takanobu-suko-20261121":[4481,499,130.10405,33.179999,"red","2026-11-24","v2"],"sg2site-a30-takanobu-kamachi-108-memorial-20261121":[4492,500,130.4229375,33.1401875,"yellow","2026-11-24","v2"],"sg2site-a33-haruhisa-yamabuki-1556-20261121":[4482,504,132.430863,35.104145,"yellow","2026-11-24","v2"],"sg2site-a38-kiyomasa-myogyoji-20261121":[4483,516,136.855932,35.173609,"green","2026-11-24","v2"],"sg2site-a44-miyoshi-shibojyo-birthtradition-20261121":[4484,533,133.9673125,34.0479375,"green","2026-11-24","v2"],"sg2site-a46-yoshihisa-maizuru-20261121":[4493,539,130.7734375,31.7405625,"red","2026-11-24","v2"],"sg2site-a49-aso-iwao-castle-20261121":[4485,545,130.993292,32.683913,"yellow","2026-11-24","v2"],"sg2site-a50-sagara-yunomae-castle-20261121":[4486,546,130.987869,32.287441,"yellow","2026-11-24","v2"],"sg2site-a51-yamana-hitoi-toge-tomb-20261121":[4494,549,134.5658125,35.4625625,"yellow","2026-11-24","v2"],"sg2site-a52-kikkawa-fukumitsu-castle-20261121":[4487,550,132.3466875,35.0683125,"yellow","2026-11-24","v2"],"sg2site-a53-oda-kidayu-castle-20261121":[4495,552,140.2140625,36.0920625,"red","2026-11-24","v2"],"sg2site-a55-tozawa-numadate-castle-20261121":[4488,557,140.4276875,39.2970625,"yellow","2026-11-24","v2"]});
  // V6: the following 19 ⑥-approved prose records have municipality-reviewed
  // rights but NO ④ B-qualified acquisition relation. Keep them nonplace,
  // so they CANNOT grant a municipality visit card. This is NOT a GPS approval.
  const C20261124_NO_AWARD_HISTORY_IDS=new Set(["sg2hist-kanbei-fushimi1604","sg2hist-motochika-1599-death","sg2hist-iehisa-1587-death","sg2hist-nobutora-death","sg2hist-muneshige-death","sg2hist-shigezane-1646-death","sg2hist-a-kiyomasa-1611-death-20261115","sg2hist-a-dosan-1556-nagaragawa-20261114","sg2hist-a-sorin-1587-death-20261114","sg2hist-a-tamenobu-death-20261112","sg2hist-a-satake-1584-numajiri-20261114","sg2hist-a-satake-015-20261113","sg2hist-audit-tamenobu-1585-inakadate-20261113","sg2hist-new14-ukita-hideie-1655-1-20261120","sg2hist-new14-murakami-takeyoshi-1604-1-20261120","sg2hist-new14-ishida-mitsunari-1600-3-20261120","sg2hist-a-masazane-1536-birth-20261114","sg2hist-a22-shigezane-yusanji-foundation-1604-20261121","sg2hist-a48-satake-rokugo-uprising-1603-20261121"]);
  const C20261120_9_LINKED_HISTORIES=new Set(["sg2hist-new9-aso-1559-1-20261119","sg2hist-new9-sagara-1581-2-20261119","sg2hist-new9-yamana-1573-1-20261119","sg2hist-new9-yamana-1580-1-20261119","sg2hist-new9-kikkawa-1581-1-20261119","sg2hist-new9-kikkawa-1581-2-20261119","sg2hist-new9-kikkawa-1581-3-20261119","sg2hist-new9-kikkawa-1581-4-20261119","sg2hist-new9-oda-1556-1-20261119","sg2hist-new9-oda-1569-1-20261119","sg2hist-new9-ando-1577-1-20261119","sg2hist-new9-tozawa-1578-1-20261119","sg2hist-new9-sogo-1582-2-20261119","sg2hist-new9-matsu-1559-1-20261119","sg2hist-new9-matsu-1560-1-20261119","sg2hist-new9-matsu-1571-1-20261119","sg2hist-new9-matsu-1577-1-20261119","sg2hist-new9-deep-yamana-1580-expulsion-20261120","sg2hist-new9-deep-oda-1564-usugi-loss-20261120","sg2hist-new9-deep-oda-1565-recapture-20261120","sg2hist-new9-deep-ando-1580-wakimoto-transfer-20261120","sg2hist-new9-deep-sogo-1584-sogo-castle-loss-20261120","sg2hist-new9-deep-sagara-1579-five-castles-20261120","sg2hist-new9-matsu-1567-1-20261119","sg2hist-new9-sogo-1586-1-20261119"]);
  const C20261120_9_PIN_META=Object.freeze({"sg2site-new9-aso-shrine-20261119":[3600,435,131.11618,32.947777,"green","2026-11-20","v1"],"sg2site-new9-sagara-grave-20261119":[3601,436,130.632917,32.488222,"yellow","2026-11-20","v1"],"sg2site-new9-sagara-hibikinohara-20261119":[3602,437,130.755744,32.64169,"red","2026-11-20","v1"],"sg2site-new9-oda-castle-20261119":[3603,438,140.11082,36.151053,"green","2026-11-20","v1"],"sg2site-new9-ando-wakimoto-20261119":[3604,439,139.888732,39.901836,"red","2026-11-20","v1"],"sg2site-new9-sogo-castle-20261119":[3605,441,134.105549,34.260771,"red","2026-11-20","v1"],"sg2site-new9-sweep-sagara-hitoyoshi-20261120":[3606,445,130.766571,32.211167,"red","2026-11-20","v1"],"sg2site-new9-sweep-sagara-furufumoto-20261120":[3607,446,130.634169,32.487006,"red","2026-11-20","v1"],"sg2site-new9-sweep-yamana-fuse-20261120":[3608,448,134.176461,35.509373,"red","2026-11-20","v1"],"sg2site-new9-sweep-oda-tsuchiura-20261120":[3609,450,140.198293,36.084682,"green","2026-11-20","v1"],"sg2site-new9-sweep-sogo-toramaru-20261120":[3610,453,134.314168,34.216351,"red","2026-11-20","v1"],"sg2site-new9-sweep-matsu-todaiji-20261120":[3611,454,135.8398,34.68882,"yellow","2026-11-20","v1"],"sg2site-new9-tozawa-kojoyama-20261119":[3673,440,140.56368,39.607026,"red","2026-11-20","v1"],"sg2site-new9-sweep-aso-hama-20261120":[3674,443,130.994291,32.687151,"red","2026-11-20","v1"],"sg2site-new9-sweep-aso-mifune-20261120":[3675,444,130.79999,32.713452,"green","2026-11-20","v1"],"sg2site-new9-sweep-sagara-minamata-20261120":[3676,447,130.414703,32.208688,"yellow","2026-11-20","v1"],"sg2site-new9-sweep-kikkawa-grave-20261120":[3677,449,134.245828,35.515115,"yellow","2026-11-20","v1"],"sg2site-new9-sweep-ando-hiyama-20261120":[3678,451,140.1225,40.1625,"yellow","2026-11-20","v1"],"sg2site-new9-sweep-ando-minato-20261120":[3679,452,140.071111,39.757222,"red","2026-11-20","v1"]});
  const INTRO_PENDING=new Set(["sg-281d92dc2e0f","sg-1a91ae29cb5a","sg-2d3f90c28c8f","sg-025ab3a6ee3f"]);
  // Frozen latest ⑥ / B-reviewed ③ coordinates, approved titles and access for fixed C57.
  const C20261119_57_PIN_META=Object.freeze({"sg2site-yoshiteru-nakao":[3565,250,135.8033125,35.0285625,"red","2026-11-19","v5"],"sg2site-a-kazumasu-kanie-20261111":[3566,325,136.7902698,35.1365901,"green","2026-11-19","v5"],"sg2site-a-hanbei-omido-birth-20261111":[3567,340,136.6032806,35.4522232,"green","2026-11-19","v5"],"sg2site-a-hanbei-hirai-camp-20261111":[3568,342,135.0161875,34.8118125,"yellow","2026-11-19","v5"],"sg2site-a-hanbei-hirai-grave-20261111":[3569,343,135.0111111,34.8092222,"yellow","2026-11-19","v5"],"sg2site-a-hanbei-gomyo-inari-20261111":[3570,345,136.50810956954,35.381055214799,"green","2026-11-19","v5"],"sg2site-a-muneshige-terayama-20261111":[3571,352,140.3985625,37.0066875,"yellow","2026-11-19","v5"],"sg2site-a-shigezane-shiroishi-20261112":[3572,361,140.6171,38.002576,"yellow","2026-11-19","v4"],"sg2site-a-tamenobu-oura-20261112":[2934,364,140.415837,40.617204,"red","2026-11-19","v2"],"sg2site-a-tamenobu-ishikawa-20261112":[2935,365,140.5438877,40.5478584,"yellow","2026-11-19","v2"],"sg2site-a-tamenobu-kunohe-20261112":[3573,369,141.3034,40.267583,"yellow","2026-11-19","v4"],"sg2site-a-junkei-tsutsui-castle-20261112":[3594,375,135.784347,34.62206,"green","2026-11-19","v2"],"sg2site-a-junkei-tatsuichi-20261112":[3574,376,135.810802,34.657454,"red","2026-11-19","v2"],"sg2site-a-junkei-tamon-20261112":[2188,377,135.831428,34.694368,"red","2026-11-19","v1"],"sg2site-a-junkei-shigisan-20261112":[3575,378,135.67871,34.616335,"red","2026-11-19","v3"],"sg2site-a-junkei-koriyama-20261112":[2190,379,135.780383,34.650976,"green","2026-11-19","v1"],"sg2site-a-junkei-grave-20261112":[3576,380,135.78343837210537,34.608717912842906,"yellow","2026-11-19","v3"],"sg2site-a-junkei-denkoji-20261112":[2192,381,135.825592,34.680546,"yellow","2026-11-19","v1"],"sg2site-a-joun-1583-konomi-20261113":[3577,382,130.539768,33.77615,"yellow","2026-11-19","v4"],"sg2site-a-joun-1583-komenoyama-20261113":[3397,383,130.611737,33.544726,"red","2026-11-19","v1"],"sg2site-a-satake-ota-20261113":[2193,385,140.521388,36.546388,"red","2026-11-19","v1"],"sg2site-a-ujiteru-hachioji-20261113":[3595,387,139.256515,35.652617,"yellow","2026-11-19","v2"],"sg2site-a-takanobu-mizugae-20261113":[3578,388,130.30507,33.24284,"green","2026-11-19","v3"],"sg2site-a-takanobu-muranaka-20261113":[2195,389,130.302581,33.245342,"green","2026-11-19","v1"],"sg2site-a-takanobu-imayama-20261113":[3596,390,130.2388295,33.312198,"yellow","2026-11-19","v2"],"sg2site-a-yoshitaka-ouchi-20261113":[3579,391,131.479762,34.184542,"green","2026-11-19","v3"],"sg2site-a-yoshitaka-tsukiyama-20261113":[2196,392,131.478149,34.1854,"yellow","2026-11-19","v1"],"sg2site-a-yoshitaka-taineiji-20261113":[3580,393,131.158539,34.331688,"yellow","2026-11-19","v3"],"sg2site-a-haruhisa-shingu-20261113":[3581,394,133.1937636,35.36783926,"yellow","2026-11-19","v3"],"sg2site-a-nanbu-seijuji-20261114":[3598,396,141.26735342341,40.413998158427,"yellow","2026-11-19","v3"],"sg2site-a-nanbu-sannohe-20261114":[2198,397,141.2653136,40.3819126,"green","2026-11-19","v1"],"sg2site-a-kunohe-sanohazama-20261114":[3527,400,140.9859375,38.8145625,"yellow","2026-11-19","v2"],"sg2site-a-kunohe-kubizuka-20261114":[3583,401,141.409806,40.220417,"yellow","2026-11-19","v2"],"sg2site-a-takatora-wakayama-20261114":[2909,403,135.172261,34.228281,"green","2026-11-19","v2"],"sg2site-a-takatora-uwajima-20261114":[2910,404,132.565054,33.219327,"yellow","2026-11-19","v2"],"sg2site-a-takatora-imabari-20261114":[2911,405,133.006735,34.063448,"green","2026-11-19","v2"],"sg2site-a-takatora-tsu-20261114":[2912,406,136.50749,34.71778,"green","2026-11-19","v2"],"sg2site-a-takatora-iga-ueno-20261114":[2913,407,136.127174173,34.770200161,"green","2026-11-19","v2"],"sg2site-a-kunohe-kumanodate-20261114":[3584,409,141.4178125,40.2138125,"yellow","2026-11-19","v2"],"sg2site-a-miy-akutagawa-20261114":[3585,410,135.5883,34.881,"red","2026-11-19","v3"],"sg2site-a-miy-iimori-20261114":[3586,411,135.653641,34.726531,"yellow","2026-11-19","v3"],"sg2site-a-kaki-ryogonji-20261114":[3587,413,138.451269,37.244601,"yellow","2026-11-19","v3"],"sg2site-a-kita-taki-residence-20261114":[3588,414,136.299166,34.518333,"yellow","2026-11-19","v3"],"sg2site-a-sue-wakayama-20261114":[3589,415,131.7278,34.084329,"yellow","2026-11-19","v3"],"sg2site-a-dosan-mound-20261114":[3590,416,136.7635,35.445083,"yellow","2026-11-19","v3"],"sg2site-a-sorin-funai-residence-20261114":[3599,419,131.6178125,33.2303125,"red","2026-11-19","v2"],"sg2site-a-sorin-usuki-castle-20261114":[3591,420,131.803124,33.121615,"green","2026-11-19","v3"],"sg2site-a-audit-sorin-moji-castle-20261114":[3592,421,130.968758,33.958334,"yellow","2026-11-19","v3"],"sg2site-a-audit-nabe-ise-shrine-20261114":[3593,422,130.290131,33.25238,"green","2026-11-19","v3"],"sg2site-a-kiyomasa-kumamoto-castle-20261115":[3597,425,130.702314,32.80582,"yellow","2026-11-19","v2"]});
  // Immutable release manifest: ⑥ row, ③ row, [longitude,latitude], status, and reviewed date.
  // C 2026-11-19: independent approved positioning, tied to ⑥ E/F/J/P and ③ WGS84/B record.
  const C20261119_PIN_META=Object.freeze({
  "sg2site-a-naoe-uroko-yashiki": [
    2656,
    310,
    139.7513876,
    35.675644,
    "red",
    "2026-11-14",
    "v4"
  ],
  "sg2site-a-nobutora-iidagawara-20261111": [
    2232,
    335,
    138.5489375,
    35.6710625,
    "yellow",
    "2026-11-14",
    "v3"
  ],
  "sg2site-a-nobutora-kamijogawara-20261111": [
    2233,
    336,
    138.5329375,
    35.6851875,
    "yellow",
    "2026-11-14",
    "v3"
  ],
  "sg2site-a-muneshige-akadate-20261111": [
    2238,
    353,
    140.3766875,
    37.0410625,
    "red",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-muneshige-old-kotokuji-20261111": [
    2239,
    357,
    139.7806875,
    35.7125625,
    "yellow",
    "2026-11-14",
    "v3"
  ],
  "sg2site-a-shigezane-omori-20261112": [
    2240,
    359,
    140.433404,
    37.725872,
    "green",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-shigezane-kakuda-20261112": [
    2241,
    360,
    140.777834,
    37.969328,
    "red",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-shigezane-watari-20261112": [
    2243,
    362,
    140.851309,
    38.033491,
    "green",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-tamenobu-namioka-20261112": [
    2244,
    367,
    140.604406,
    40.718131,
    "green",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-tamenobu-horikoshi-20261112": [
    2246,
    370,
    140.522096,
    40.572671,
    "yellow",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-tamenobu-kakushu-20261112": [
    2247,
    372,
    140.450363,
    40.612537,
    "yellow",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-tamenobu-hirosaki-20261112": [
    2248,
    373,
    140.465065,
    40.605953,
    "yellow",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-tamenobu-iwakisan-20261112": [
    2249,
    374,
    140.340621,
    40.621863,
    "yellow",
    "2026-11-14",
    "v2"
  ],
  "sg2site-a-haruhisa-grave-20261113": [
    2299,
    395,
    133.1862903,
    35.3600956,
    "yellow",
    "2026-11-14",
    "v1"
  ],
  "sg2site-a-kaki-castle-20261114": [
    2254,
    412,
    138.387355,
    37.271775,
    "red",
    "2026-11-14",
    "v1"
  ],
  "sg2site-a-murakami-katsurao-20261114": [
    2259,
    417,
    138.173121,
    36.473901,
    "yellow",
    "2026-11-14",
    "v1"
  ]
});
  const PIN_APPROVED_META=Object.freeze({
  "sg2site-hideyoshi-fushimi-kohata": [1567, 37, 135.780854, 34.941691, "yellow", "2026-11-08"],
  "sg2site-hideyoshi-fushimi-shigetsu": [1566, 36, 135.77034, 34.929703, "yellow", "2026-11-09"],
  "sg2site-hideyoshi-juraku": [1565, 31, 135.7460625, 35.0249375, "green", "2026-11-08"],
  "sg2site-hideyoshi-gakuden": [1564, 30, 136.950542, 35.32825, "yellow", "2026-11-08"],
  "sg2site-hideyoshi-shizugatake": [1563, 28, 136.19306, 35.50611, "yellow", "2026-11-08"],
  "sg2site-hideyoshi-bitchu-takamatsu": [1562, 27, 133.822263, 34.692673, "green", "2026-11-08"],
  "sg2site-nobu-ishiyama-honganji": [1561, 19, 135.5244375, 34.6845625, "green", "2026-11-08"],
  "sg2site-nobu-azuchi-town": [1560, 17, 136.1352344, 35.15029465, "green", "2026-11-08"],
  "sg2site-nobu-nagashima-castle": [1559, 16, 136.698899, 35.092373, "yellow", "2026-11-08"],
  "sg2site-nobu-enryakuji": [1558, 13, 135.84096, 35.070503, "yellow", "2026-11-08"],
  "sg2site-nobu-anegawa": [1557, 12, 136.3222, 35.415961, "yellow", "2026-11-08"],
  "sg2site-nobu-shotokuji-disputed": [1556, 9, 136.7350625, 35.2991875, "green", "2026-11-08"],
  "sg2site-nobu-honnoji-old": [1555, 8, 135.7536875, 35.0059375, "green", "2026-11-08"],
  "sg2site-nobu-shitaragahara": [1554, 6, 137.52502778, 34.92175, "green", "2026-11-08"],
  "sg2site-hideyoshi-taiheiji": [1553, 216, 130.305374, 31.824417, "green", "2026-11-08"],
  "sg2site-ieyasu-edo": [1546, 54, 139.7559375, 35.6861875, "yellow", "2026-11-10"],
  "sg2site-nobu-okehazama-tradition": [
    465,
    2,
    136.9807,
    35.05998,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-komakiyama": [
    466,
    3,
    136.9133984,
    35.2924575,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-gifu": [
    467,
    4,
    136.782034,
    35.433927,
    "yellow",
    "2026-11-07"
  ],
  "sg2site-nobu-toji": [
    468,
    5,
    135.747703,
    34.980317,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-azuchi": [
    469,
    7,
    136.139542,
    35.155818,
    "yellow",
    "2026-11-07"
  ],
  "sg2site-nobu-kiyosu-old": [
    470,
    10,
    136.8420625,
    35.2171875,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-kanegasaki": [
    471,
    11,
    136.074112,
    35.666393,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-ichijodani": [
    472,
    14,
    136.295692,
    35.999445,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-odani": [
    473,
    15,
    136.272303,
    35.449437,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-arioka": [
    474,
    18,
    135.420992,
    34.781112,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-ohkawachi": [
    475,
    20,
    136.472926,
    34.527127,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-inou-battle-commemorative": [
    476,
    21,
    136.8905,
    35.206083,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-fujisan-hongu-sengen": [
    477,
    22,
    138.610535,
    35.225037,
    "green",
    "2026-11-07"
  ],
  "sg2site-nobu-inuyama": [
    478,
    23,
    136.939177,
    35.38836,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-birth-memorial": [
    479,
    24,
    136.85409,
    35.17472,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-nagahama": [
    480,
    25,
    136.261784,
    35.377409,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-himeji": [
    481,
    26,
    134.6939,
    34.83935,
    "yellow",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-osaka-castle": [
    482,
    29,
    135.526,
    34.68734,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-kitano": [
    483,
    32,
    135.735123,
    35.031174,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-ishigakiyama": [
    484,
    33,
    139.1278124,
    35.23538433,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-odawara": [
    485,
    34,
    139.1573811,
    35.24966708,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-hizen-nagoya": [
    486,
    35,
    129.868966,
    33.530396,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-daigoji": [
    487,
    38,
    135.822634,
    34.950962,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-miki": [
    488,
    39,
    134.987864,
    34.799872,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-hiraiyama": [
    489,
    40,
    135.0160625,
    34.8081875,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-tottori": [
    490,
    41,
    134.23872,
    35.50416,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-negoroji": [
    491,
    42,
    135.321625,
    34.294727,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-kurokawa": [
    492,
    43,
    139.932324,
    37.487317,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-odoi-hirano": [
    493,
    44,
    135.7349167,
    35.03330556,
    "green",
    "2026-11-07"
  ],
  "sg2site-hideyoshi-yamazaki-castle": [
    494,
    45,
    135.676282,
    34.901786,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-okazaki": [
    495,
    46,
    137.1596639,
    34.956153,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-odaka": [
    496,
    47,
    136.936302,
    35.064525,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-honshoji": [
    497,
    48,
    137.085083,
    34.900173,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-kakegawa": [
    498,
    49,
    138.015145,
    34.776906,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-hamamatsu": [
    499,
    50,
    137.723698,
    34.712366,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-saigagake": [
    500,
    51,
    137.7183622,
    34.7196531,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-takatenjin": [
    501,
    52,
    138.035571,
    34.698262,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-sunpu": [
    502,
    53,
    138.383163,
    34.979285,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-momokubari": [
    503,
    55,
    136.488411,
    35.365395,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-jinbano": [
    504,
    56,
    136.465098,
    35.365809,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-nijo": [
    505,
    57,
    135.7503,
    35.01263,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-chausu": [
    506,
    58,
    135.5114375,
    34.6518125,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-nagakute": [
    508,
    60,
    137.049856,
    35.171566,
    "green",
    "2026-11-07"
  ],
  "sg2site-ieyasu-nikko-toshogu": [
    510,
    62,
    139.597214,
    36.759941,
    "green",
    "2026-11-07"
  ],
  "sg2site-soun-bitchu-takakoshi": [1517,63,133.5078,34.608583,"green","2026-11-09","v2"],
  "sg2site-soun-koukokuji": [1568,64,138.807131,35.141468,"green","2026-11-08","v2"],
  "sg2site-soun-horigoe": [1569,65,138.9393028,35.04807222,"yellow","2026-11-08","v2"],
  "sg2site-soun-nirayama": [1570,66,138.955578,35.053648,"yellow","2026-11-08","v2"],
  "sg2site-soun-okazaki": [1571,67,139.312391,35.378569,"green","2026-11-08","v3"],
  "sg2site-soun-tamanawa": [1572,68,139.514551,35.352222,"yellow","2026-11-08","v3"],
  "sg2site-soun-sumiyoshi": [1573,69,139.552242,35.299601,"yellow","2026-11-08","v3"],
  "sg2site-soun-arai": [1574,70,139.6143125,35.1605625,"red","2026-11-08","v3"],
  "sg2site-soun-sounji": [1575,71,139.103561,35.230217,"green","2026-11-08","v2"],
  "sg2site-soun-hosenji-documents": [1576,72,133.4980625,34.6116875,"yellow","2026-11-08","v3"],
  "sg2site-soun-oba": [1577,73,139.451582,35.361743,"green","2026-11-07","v2"],
  "sg2site-satomi-hyakushu": [1578,74,139.840532,35.202674,"yellow","2026-11-09","v3"],
  "sg2site-satomi-inamura": [1579,75,139.903391,34.997582,"yellow","2026-11-07","v2"],
  "sg2site-satomi-inukake": [1580,76,139.9033125,35.0788125,"yellow","2026-11-09","v2"],
  "sg2site-satomi-takita": [1581,77,139.8933125,35.0626875,"yellow","2026-11-08","v2"],
  "sg2site-satomi-minagami": [1582,78,139.9304343,35.2131556,"yellow","2026-11-09","v2"],
  "sg2site-satomi-sanuki": [1583,79,139.897263,35.265362,"green","2026-11-08","v2"],
  "sg2site-satomi-kururi": [1584,80,140.089913,35.287636,"yellow","2026-11-07","v2"],
  "sg2site-satomi-konodai": [1585,81,139.8987782,35.7472002,"green","2026-11-07","v2"],
  "sg2site-satomi-mifune-hojo": [1586,82,139.894332,35.30034,"green","2026-11-08","v2"],
  "sg2site-masamune-yonezawa": [1611,113,140.105056,37.909274,"yellow","2026-11-07","v2"],
  "sg2site-masamune-hitotoribashi": [1612,114,140.388462,37.49829,"green","2026-11-09","v2"],
  "sg2site-masamune-nihonmatsu": [1613,115,140.42824,37.59989,"green","2026-11-07","v2"],
  "sg2site-masamune-tateyama": [518,116,140.062511,37.912059,"green","2026-11-08","v2"],
  "sg2site-masamune-suriagehara": [1614,117,140.062231,37.56031,"green","2026-11-08","v2"],
  "sg2site-masamune-sukagawa": [1228,119,140.37443,37.28955,"green","2026-11-08","v2"],
  "sg2site-masamune-iwadeyama": [1616,120,140.862615,38.655615,"green","2026-11-07","v2"],
  "sg2site-masamune-sendai": [1617,121,140.856128,38.253414,"green","2026-11-07","v2"],
  "sg2site-masamune-godaido": [519,122,141.064207,38.369718,"green","2026-11-07","v2"],
  "sg2site-masamune-osaki-hachimangu": [520,123,140.8449,38.27252,"green","2026-11-07","v2"],
  "sg2site-masamune-kokubunji": [521,124,140.901428,38.250732,"green","2026-11-07","v2"],
  "sg2site-masamune-zuiganji": [522,125,141.060089,38.372021,"green","2026-11-07","v2"],
  "sg2site-masamune-tsukinoura": [1618,126,141.4299055,38.3816572,"green","2026-11-08","v3"],
  "sg2site-masamune-wakabayashi": [1619,127,140.902586,38.238366,"red","2026-11-09","v3"],
  "sg2site-motonari-sarukake": [1620,129,132.664167,34.679929,"green","2026-11-07","v3"],
  "sg2site-motonari-koriyama": [1621,130,132.710575,34.670078,"green","2026-11-07","v3"],
  "sg2site-motonari-arita": [1622,131,132.530306,34.670739,"green","2026-11-08","v3"],
  "sg2site-motonari-arita-field": [1623,132,132.5320472,34.6682718,"green","2026-11-08","v3"],
  "sg2site-motonari-kagamiyama": [1518,133,132.726991,34.403688,"yellow","2026-11-08","v3"],
  "sg2site-motonari-ginzan": [1624,134,132.448479,34.455998,"green","2026-11-08","v3"],
  "sg2site-motonari-sakurao": [1625,135,132.34226,34.357514,"green","2026-11-07","v3"],
  "sg2site-motonari-miyanoo": [1626,136,132.322299,34.300531,"green","2026-11-08","v3"],
  "sg2site-motonari-tounooka": [1628,138,132.320279,34.297321,"yellow","2026-11-09","v3"],
  "sg2site-motonari-niitakayama": [1629,139,132.976328,34.419327,"green","2026-11-07","v3"],
  "sg2site-motonari-toda": [1630,140,133.185265,35.360805,"green","2026-11-07","v3"],
  "sg2site-motonari-iwami": [1519,141,132.443739,35.11313,"green","2026-11-08","v3"],
  "sg2site-motonari-grave": [1520,142,132.70400763,34.67451155,"green","2026-11-08","v3"],
  "sg2site-masamune-edo-sakurada": [1690,205,139.7585625,35.6753125,"green","2026-11-07","v2"],
  "sg2site-motochika-hakuchi": [1695,210,133.781016,34.015657,"yellow","2026-11-08","v2"],
  "sg2site-shingen-residence": [1588,85,138.57728,35.686685,"green","2026-11-07","v2"],
  "sg2site-shingen-uehara": [1589,86,138.149006,36.008835,"green","2026-11-07","v2"],
  "sg2site-shingen-kuwabara": [1590,87,138.139674,36.025793,"green","2026-11-07","v2"],
  "sg2site-shingen-takato": [1591,88,138.062363,35.83316,"green","2026-11-07","v2"],
  "sg2site-shingen-uedahara": [658,89,138.2126875,36.3950625,"green","2026-11-08","v2"],
  "sg2site-shingen-toishi": [1592,90,138.291749,36.424196,"green","2026-11-08","v2"],
  "sg2site-shingen-ryuo-kawayo": [1593,91,138.5019977,35.6674453,"green","2026-11-08","v2"],
  "sg2site-shingen-kaizu": [1594,92,138.19617,36.566361,"green","2026-11-07","v2"],
  "sg2site-shingen-kawanakajima": [1595,93,138.185797,36.591284,"green","2026-11-08","v2"],
  "sg2site-shingen-erinji": [1596,94,138.713669,35.730755,"green","2026-11-07","v2"],
  "sg2site-shingen-minowa": [1597,95,138.951932,36.404195,"green","2026-11-07","v2"],
  "sg2site-shingen-takiyama": [1598,96,139.328166,35.701799,"green","2026-11-07","v2"],
  "sg2site-shingen-mimase": [659,97,139.2944375,35.5350625,"green","2026-11-08","v2"],
  "sg2site-shingen-futamata": [1599,98,137.808973,34.862034,"green","2026-11-07","v2"],
  "sg2site-shingen-mikatagahara": [663,99,137.70422,34.79678,"green","2026-11-09","v2"],
  "sg2site-shingen-nodajo": [1600,100,137.468389,34.882196,"green","2026-11-08","v2"],
  "sg2site-kenshin-umayabashi": [1606,107,139.0615625,36.3921875,"yellow","2026-11-08","v2"],
  "sg2site-kanbei-gochaku": [1631,143,134.74088,34.818759,"green","2026-11-07","v2"],
  "sg2site-kanbei-umagatake": [1632,146,130.946061,33.679026,"green","2026-11-07","v2"],
  "sg2site-kanbei-nakatsu": [1633,147,131.186293,33.606664,"green","2026-11-08","v2"],
  "sg2site-kenshin-kasugayama": [1601,102,138.205549,37.146655,"yellow","2026-11-07","v2"],
  "sg2site-kenshin-rinsenji": [1602,103,138.212906,37.149742,"green","2026-11-07","v2"],
  "sg2site-kenshin-tochio": [1603,104,138.987799,37.472351,"green","2026-11-07","v2"],
  "sg2site-kenshin-joanji": [1604,105,138.995026,37.473999,"green","2026-11-08","v2"],
  "sg2site-kenshin-sakado": [1605,106,138.898428,37.059197,"green","2026-11-07","v2"],
  "sg2site-kenshin-tsurugaoka": [1607,108,139.554749,35.324554,"green","2026-11-07","v2"],
  "sg2site-kenshin-iiyama": [1608,110,138.365847,36.856271,"green","2026-11-08","v2"],
  "sg2site-kenshin-masuyama": [1609,111,137.040835,36.651316,"green","2026-11-08","v2"],
  "sg2site-kenshin-nanao": [1610,112,136.985209,37.009038,"yellow","2026-11-07","v2"],
  "sg2site-kanbei-ishigakibaru": [1634,148,131.4753976,33.29111932,"green","2026-11-08","v2"],
  "sg2site-kanbei-jissoji": [1635,149,131.487009,33.299075,"green","2026-11-08","v2"],
  "sg2site-kanbei-yanagawa": [1636,150,130.4011837,33.1607721,"yellow","2026-11-09","v2"],
  "sg2site-kanbei-fukuoka": [1638,152,130.383216,33.585245,"green","2026-11-07","v2"],
  "sg2site-sanada-ueda": [1639,154,138.24493,36.404504,"yellow","2026-11-07","v2"],
  "sg2site-sanada-rengejoin": [1640,155,135.58429,34.217842,"yellow","2026-11-08","v2"],
  "sg2site-sanada-kudoyama": [1641,156,135.560211,34.290245,"green","2026-11-08","v2"],
  "sg2site-sanada-sanadamaru": [1642,157,135.5269375,34.6729375,"green","2026-11-08","v2"],
  "sg2site-ujiyasu-ozawa": [1645,160,139.521689,35.631602,"green","2026-11-08","v2"],
  "sg2site-ujiyasu-kawagoe": [1646,161,139.491683,35.924396,"green","2026-11-08","v2"],
  "sg2site-ujiyasu-matsuyama": [1650,165,139.421053,36.036729,"green","2026-11-08","v2"],
  "sg2site-maeda-arako": [1652,167,136.856367,35.135202,"green","2026-11-08","v2"],
  "sg2site-maeda-fuchu": [1653,168,136.169444,35.903502,"green","2026-11-08","v2"],
  "sg2site-maeda-komaru": [1654,169,136.960124,37.045654,"yellow","2026-11-07","v2"],
  "sg2site-maeda-kanazawa": [1655,170,136.658151,36.564893,"yellow","2026-11-07","v2"],
  "sg2site-maeda-suemori": [1656,171,136.778412,36.833927,"green","2026-11-08","v2"],
  "sg2site-mitsuhide-usayama": [1658,173,135.846446,35.034052,"green","2026-11-08","v2"],
  "sg2site-mitsuhide-sakamoto": [1659,174,135.878762,35.05838,"yellow","2026-11-08","v2"],
  "sg2site-mitsuhide-kameyama": [1660,175,135.581467,35.013284,"yellow","2026-11-08","v2"],
  "sg2site-mitsuhide-yakami": [1661,176,135.25575,35.061725,"yellow","2026-11-08","v2"],
  "sg2site-mitsuhide-kuroi": [1662,177,135.104057,35.179276,"green","2026-11-08","v2"],
  "sg2site-mitsuhide-fukuchiyama": [1663,178,135.129709,35.29687,"green","2026-11-08","v2"],
  "sg2site-mitsuhide-atago": [1664,179,135.633436,35.060345,"green","2026-11-09","v2"],
  "sg2site-mitsuhide-shoryuji": [1665,180,135.700654,34.918135,"green","2026-11-08","v2"],
  "sg2site-mitsuhide-yamazaki": [1666,181,135.692,34.906,"green","2026-11-08","v2"],
  "sg2site-mitsuhide-bush": [1667,182,135.802194,34.947167,"yellow","2026-11-08","v2"],
  "sg2site-takakage-kimura": [1668,183,132.892827,34.381671,"green","2026-11-08","v2"],
  "sg2site-takakage-takayama": [1669,184,132.984298,34.418355,"green","2026-11-08","v2"],
  "sg2site-takakage-mihara": [1670,185,133.0826068,34.40124433,"green","2026-11-08","v2"],
  "sg2site-takakage-yuzuki": [1671,186,132.78662,33.84872,"green","2026-11-08","v2"],
  "sg2site-takakage-najima": [1672,187,130.423218,33.6459,"green","2026-11-09","v2"],
  "sg2site-takakage-hakozaki": [1673,188,130.424286,33.613758,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-izaku": [1675,190,130.363493,31.513941,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-iwatsurugi": [1676,191,130.598548,31.705866,"yellow","2026-11-08","v2"],
  "sg2site-yoshihiro-gamou": [1677,192,130.572146,31.756259,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-obi": [1678,193,131.350481,31.628622,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-iino": [1679,194,130.867591,32.054126,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-kizakibaru": [1680,195,130.83012519,32.04105136,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-nejiro": [1682,197,131.456417,32.146,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-chosa": [1683,198,130.627924,31.745439,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-sekigahara": [1684,199,136.45921,35.367126,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-hiramatsu": [1686,201,130.604473,31.706312,"yellow","2026-11-08","v2"],
  "sg2site-yoshihiro-kajiki": [1687,202,130.66541,31.741033,"yellow","2026-11-08","v2"],
  "sg2site-kanbei-agaura1576": [1689,204,134.645178,34.801103,"green","2026-11-08","v2"],
  "sg2site-ujiyasu-sunakubo": [1648,163,139.48571693,35.88478109,"green","2026-11-08","v2"],
  "sg2site-ujiyasu-hirai": [1649,164,139.029865,36.219229,"green","2026-11-08","v2"],
  "sg2site-ujiyasu-yamanaka": [1651,166,138.994284,35.156622,"yellow","2026-11-08","v2"],
  "sg2site-sanada-yasuijinja": [1643,158,135.510757,34.653793,"green","2026-11-08","v2"],
  "sg2site-sanada-shinganji": [1644,159,135.52707,34.67282,"green","2026-11-08","v2"],
  "sg2site-satomi-enmeiji": [1587,83,139.9001778,35.01754167,"green","2026-11-08","v2"],
  "sg2site-kanbei-dazaifu": [1637,151,130.535431,33.521496,"green","2026-11-08","v2"],
  "sg2site-maeda-grave": [1657,172,136.666944,36.528611,"yellow","2026-11-08","v2"],
  "sg2site-takakage-yoneyama": [1674,189,132.999699,34.391125,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-takajo": [1681,196,131.474761,32.16771,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-utouzaka": [1685,200,136.4812177,35.3511726,"green","2026-11-08","v2"],
  "sg2site-yoshihiro-fukushoji": [1688,203,130.561649,31.611057,"green","2026-11-08","v2"],
  "sg2site-motochika-okou": [1691,206,133.622552,33.594974,"green","2026-11-08","v2"],
  "sg2site-motochika-tonomoto": [1692,207,133.537423,33.498083,"green","2026-11-08","v2"],
  "sg2site-motochika-asakura": [1693,208,133.479865,33.549592,"green","2026-11-08","v2"],
  "sg2site-motochika-aki": [1694,209,133.91259,33.519865,"green","2026-11-08","v2"],
  "sg2site-motochika-shouzui": [1696,211,134.522999,34.132026,"yellow","2026-11-08","v2"],
  "sg2site-motochika-otakasaka": [1697,212,133.530047,33.560759,"green","2026-11-08","v2"],
  "sg2site-motochika-urado": [1698,213,133.572018,33.497165,"green","2026-11-08","v2"],
  "sg2site-motochika-hetugi": [1699,214,131.6583311,33.1389025,"green","2026-11-08","v2"],
  "sg2site-motochika-grave": [1700,215,133.553047,33.497387,"green","2026-11-08","v2"],
  "sg2site-kanetsugu-untouan": [1701,217,138.89035,37.030965,"green","2026-11-08","v2"],
  "sg2site-kanetsugu-yoita": [1702,218,138.800963,37.534025,"green","2026-11-08","v2"],
  "sg2site-kanetsugu-aizu-residence": [1703,219,139.926564,37.490577,"green","2026-11-08","v2"],
  "sg2site-kanetsugu-hasedo": [1704,220,140.272397,38.212599,"green","2026-11-08","v2"],
  "sg2site-kanetsugu-dike": [1705,221,140.120788,37.865003,"yellow","2026-11-08","v2"],
  "sg2site-kanetsugu-guns": [1706,222,140.1191902,37.7803192,"yellow","2026-11-08","v2"],
  "sg2site-kanetsugu-grave": [1707,223,140.10126,37.90097,"yellow","2026-11-08","v2"],
  "sg2site-katsuie-kamewari": [1708,224,136.132027,35.105579,"green","2026-11-08","v2"],
  "sg2site-katsuie-kitanosho": [1709,225,136.219666,36.059982,"green","2026-11-08","v2"],
  "sg2site-katsuie-tsukumo": [1710,226,136.2113555,36.0630818,"green","2026-11-08","v2"],
  "sg2site-katsuie-uozu": [1711,227,137.397553,36.813238,"yellow","2026-11-09","v2"],
  "sg2site-katsuie-genba": [1712,228,136.173449,35.598548,"yellow","2026-11-08","v2"],
  "sg2site-katsuie-saikoji": [1713,229,136.213473,36.059211,"yellow","2026-11-08","v2"],
  "sg2site-ujimasa-sekiyado": [1714,230,139.780067,36.096661,"green","2026-11-08","v2"],
  "sg2site-ujimasa-nagurumi": [1715,231,138.990658,36.668823,"green","2026-11-08","v2"],
  "sg2site-ujimasa-hachigata": [1716,232,139.193361,36.107315,"green","2026-11-08","v2"],
  "sg2site-ujimasa-tamura": [1717,233,139.155663,35.244923,"yellow","2026-11-09","v2"],
  "sg2site-ujimasa-grave": [1718,234,139.1576733,35.25598004,"green","2026-11-08","v2"],
  "sg2site-a-shiojiri-nagaisaka": [1719,294,137.9893104,36.0979656,"green","2026-11-08","v2"],
  "sg2site-a-shinano-zenkoji": [1720,295,138.187714,36.661549,"green","2026-11-08","v2"],
  "sg2site-a-kai-zenkoji": [1721,296,138.592606,35.666664,"green","2026-11-08","v2"],
  "sg2site-a-kenshin-kyoto-gosho": [1722,298,135.762144,35.024098,"yellow","2026-11-08","v2"],
  "sg2site-a-maeda-moribe": [1723,299,136.6773479,35.3299437,"green","2026-11-08","v2"],
  "sg2site-a-watarigawa-monument": [1724,309,132.9240625,32.9885625,"green","2026-11-09","v2"],
  "sg2site-a-tedorigawa-monument": [1725,311,136.4794425,36.47851679,"green","2026-11-09","v2"],
  "sg2site-mogami-yamagata-castle": [2000,263,140.32777,38.255527,"yellow","2026-11-12","v2"],
  "sg2site-mogami-sakenobe": [2001,264,140.247951,38.844308,"green","2026-11-12","v2"],
  "sg2site-mogami-yachi": [2002,265,140.3165,38.426889,"green","2026-11-12","v2"],
  "sg2site-mogami-sagae": [2003,266,140.278937,38.376454,"yellow","2026-11-12","v2"],
  "sg2site-mogami-tendo": [2004,267,140.378373,38.350902,"green","2026-11-12","v2"],
  "sg2site-mogami-jugorigahara": [2005,268,139.78765,38.747534,"yellow","2026-11-12","v2"],
  "sg2site-mogami-senshoji": [2006,269,140.346268,38.251232,"green","2026-11-12","v2"],
  "sg2site-mogami-kouzenji": [2007,270,140.335449,38.23967,"green","2026-11-12","v2"],
  "sg2site-mogami-kitadate": [2008,271,140.023455,38.78763,"yellow","2026-11-12","v2"],
  "sg2site-a-mogami-risshakuji": [2009,297,140.435318,38.314117,"green","2026-11-12","v2"],
  "sg2site-shingen-yogaizan": [2010,84,138.598345,35.703075,"green","2026-11-09","v2"],
  "sg2site-kanbei-aga": [2011,145,134.6469375,34.8026875,"green","2026-11-08","v2"],
  "sg2site-nagamasa-norada": [2012,235,136.197362,35.196247,"green","2026-11-09","v2"],
  "sg2site-nagamasa-yokoyama": [2013,236,136.327691,35.386445,"green","2026-11-08","v2"],
  "sg2site-nagamasa-yamamotoyama": [2014,237,136.206693,35.4501,"green","2026-11-08","v2"],
  "sg2site-nagamasa-toragozen": [2015,238,136.263011,35.444945,"green","2026-11-08","v2"],
  "sg2site-nagamasa-tokushoji": [2016,239,136.272202,35.373634,"green","2026-11-08","v2"],
  "sg2site-yoshiaki-honkokuji": [2018,241,135.7503867,34.9950566,"green","2026-11-09","v2"],
  "sg2site-yoshiaki-old-nijo": [2019,242,135.75786111,35.01997222,"green","2026-11-08","v2"],
  "sg2site-yoshiaki-makishima": [2020,243,135.797342,34.897606,"green","2026-11-09","v2"],
  "sg2site-yoshiaki-wakae": [2021,244,135.603836,34.654471,"green","2026-11-08","v2"],
  "sg2site-yoshiaki-yura-koukokuji": [2022,245,135.127304,33.978207,"green","2026-11-08","v2"],
  "sg2site-yoshiaki-komatsu": [2023,246,133.3787571,34.3860323,"green","2026-11-08","v2"],
  "sg2site-yoshiaki-tomo-castle": [2024,247,133.381769,34.384205,"green","2026-11-08","v2"],
  "sg2site-yoshiaki-jokokuji": [2025,248,133.352521,34.419386,"green","2026-11-08","v2"],
  "sg2site-yoshiteru-bueijin": [2026,249,135.75797222,35.01919444,"green","2026-11-08","v2"],
  "sg2site-yoshiteru-kutsuki-garden": [2027,251,135.90906,35.346246,"green","2026-11-08","v2"],
  "sg2site-yoshiteru-kogenin": [2028,252,135.7626,35.0313,"yellow","2026-11-08","v2"],
  "sg2site-motoharu-hino": [2029,253,132.486978,34.735273,"green","2026-11-08","v2"],
  "sg2site-motoharu-residence": [2030,254,132.465997,34.716597,"green","2026-11-08","v2"],
  "sg2site-motoharu-grave": [2031,255,132.465095,34.7175395,"green","2026-11-08","v2"],
  "sg2site-motoharu-kozuki": [2032,256,134.324477,34.975678,"green","2026-11-08","v2"],
  "sg2site-motoharu-kokura-old": [2033,257,130.874254,33.884436,"green","2026-11-08","v2"],
  "sg2site-takamoto-itsukushima-tenjin": [2034,258,132.3197472,34.29550138,"yellow","2026-11-08","v2"],
  "sg2site-takamoto-sasabe-death": [2035,259,132.7048125,34.7996875,"yellow","2026-11-09","v2"],
  "sg2site-terumoto-hiroshima-castle": [2036,260,132.45903,34.40275,"yellow","2026-11-09","v2"],
  "sg2site-terumoto-hagi-castle": [2037,261,131.383363,34.418685,"green","2026-11-09","v2"],
  "sg2site-terumoto-tenjuin-grave": [2038,262,131.385238,34.414881,"green","2026-11-09","v3"],
  "sg2site-masakage-kanbara-castle": [2039,272,138.600744,35.122827,"green","2026-11-09","v2"],
  "sg2site-masakage-nagashino-castle": [2040,273,137.559791,34.922635,"green","2026-11-09","v2"],
  "sg2site-masakage-memorial-shitaragahara": [2041,274,137.5264,34.916852,"green","2026-11-08","v2"],
  "sg2site-tadakatsu-birth-okazaki": [2042,275,137.168957,34.996092,"green","2026-11-08","v2"],
  "sg2site-tadakatsu-hitokotozaka": [2043,276,137.838539,34.725724,"green","2026-11-08","v2"],
  "sg2site-tadakatsu-otaki-castle": [2044,277,140.239408,35.285885,"yellow","2026-11-09","v2"],
  "sg2site-tadakatsu-ryougenji": [2045,278,140.245422,35.285187,"green","2026-11-09","v2"],
  "sg2site-tadakatsu-kuwana-castle": [2046,279,136.700721,35.066003,"green","2026-11-09","v2"],
  "sg2site-tadakatsu-jodoji": [2047,280,136.693176,35.067902,"green","2026-11-09","v2"],
  "sg2site-nobuyuki-numata-castle": [2048,281,139.040046,36.648477,"green","2026-11-09","v2"],
  "sg2site-nobuyuki-inubushi-yakushido": [2049,282,139.605094,36.325794,"green","2026-11-08","v2"],
  "sg2site-nobuyuki-shogakuji-komatsu": [2050,283,139.0396354,36.64077638,"green","2026-11-08","v2"],
  "sg2site-nobuyuki-chokokuji-reido": [2051,284,138.205551,36.564674,"yellow","2026-11-09","v2"],
  "sg2site-nobuyuki-daihoji-tomb": [2052,285,138.196014,36.589802,"yellow","2026-11-08","v2"],
  "sg2site-masayuki-yakata": [2053,286,138.317503,36.431643,"green","2026-11-09","v2"],
  "sg2site-masayuki-honjo": [2054,287,138.3216146,36.44060993,"green","2026-11-08","v2"],
  "sg2site-masayuki-unnozuka": [2055,288,139.0605744,36.67256478,"green","2026-11-08","v2"],
  "sg2site-masayuki-hasedera-tomb": [2056,289,138.3360261,36.44590167,"green","2026-11-08","v2"],
  "sg2site-sakon-tsubai": [2057,290,135.714679,34.621325,"yellow","2026-11-08","v2"],
  "sg2site-sakon-seiryoji": [2058,291,136.267487,35.280018,"green","2026-11-08","v2"],
  "sg2site-sakon-kuisegawa": [2059,292,136.598304,35.371406,"green","2026-11-08","v2"],
  "sg2site-sakon-sekigahara": [2060,293,136.45969,35.371153,"green","2026-11-08","v2"],
  "sg2site-iehisa-sadowara": [2061,300,131.425852,32.047864,"yellow","2026-11-09","v2"],
  "sg2site-iehisa-okitanawate": [2062,301,130.36618,32.80131,"green","2026-11-09","v2"],
  "sg2site-rikyu-sakai-residence": [2063,303,135.47069,34.57584,"green","2026-11-09","v2"],
  "sg2site-rikyu-taian": [2065,305,135.680362,34.892241,"yellow","2026-11-09","v2"],
  "sg2site-rikyu-juraku-residence": [2066,306,135.7512778,35.0276667,"green","2026-11-09","v2"],
  "sg2site-rikyu-daitokuji-sanmon": [2067,307,135.7461,35.0426,"yellow","2026-11-09","v2"],
  "sg2site-a-muromachi-stones": [2069,312,135.7576389,35.02863889,"yellow","2026-11-12","v2"],
  "sg2site-a-iehisa-kushikino-castle": [2071,314,130.295221,31.720944,"green","2026-11-09","v2"],
  "sg2site-a-iehisa-takaharu-castle": [2072,315,131.0125625,31.9355625,"yellow","2026-11-09","v2"],
  "sg2site-a-iehisa-mie-matsuo-castle": [2073,316,131.6140625,32.9719375,"yellow","2026-11-09","v2"],
  "sg2site-a-terumoto-shirakami-shrine-20261109": [2074,317,132.456314,34.390125,"green","2026-11-09","v2"],
  "sg2site-a-iehisa-hioki-baitenji-20261109": [2075,318,130.3525625,31.5546875,"green","2026-11-09","v2"],
  "sg2site-a-rikyu-shokokuji-20261109": [2076,320,135.760574,35.033409,"yellow","2026-11-12","v2"],
  "sg2site-shingen-komaba": [2077,101,137.74741,35.442385,"green","2026-11-08","v1"],
  "sg2site-kenshin-tsumeyama": [2078,109,138.171492,36.562145,"green","2026-11-08","v1"],
  "sg2site-kanbei-aoyama": [2079,144,134.623949,34.842361,"yellow","2026-11-08","v1"],
  "sg2site-kanbei-soufuku": [2080,153,130.413028,33.605625,"yellow","2026-11-08","v1"],
  "sg2site-a-joun-iwaya-20261111": [2081,321,130.520297,33.525867,"green","2026-11-12","v2"],
  "sg2site-a-kazumasu-choshoji-20261111": [2082,327,139.061264,36.385208,"yellow","2026-11-12","v2"],
  "sg2site-a-katsuyori-akechi-20261111": [2084,330,137.394414,35.303722,"green","2026-11-12","v2"],
  "sg2site-a-katsuyori-shinpu-20261111": [2085,331,138.42524,35.735151,"green","2026-11-12","v2"],
  "sg2site-a-katsuyori-keitokuin-20261111": [2086,333,138.803513,35.64085,"green","2026-11-12","v2"],
  "sg2site-a-nobutora-daisenji-20261111": [2087,337,138.580048,35.675903,"green","2026-11-12","v2"],
  "sg2site-a-nobutora-keisenin-20261111": [2088,338,138.082214,35.830544,"green","2026-11-12","v2"],
  "sg2site-a-takeda-nobushige-tenkyuji-20261111": [2089,339,138.188917,36.580833,"green","2026-11-12","v2"],
  "sg2site-a-hanbei-bodaizan-20261111": [2090,341,136.483144,35.392805,"green","2026-11-12","v2"],
  "sg2site-a-hanbei-zendoji-20261111": [2091,344,136.49806,35.38928,"green","2026-11-12","v2"],
  "sg2site-a-dosetsu-tachibanajo-20261111": [2092,346,130.468084,33.679833,"green","2026-11-12","v2"],
  "sg2site-a-dosetsu-baigakuji-20261111": [2093,347,130.471558,33.686947,"green","2026-11-12","v2"],
  "sg2site-a-muneshige-takatorii-20261111": [2094,349,130.525002,33.610757,"green","2026-11-12","v2"],
  "sg2site-a-muneshige-otsu-20261111": [2095,350,135.864026,35.011417,"green","2026-11-12","v2"],
  "sg2site-a-muneshige-hara-20261111": [2096,354,130.254196,32.629223,"green","2026-11-12","v2"],
  "sg2site-a-muneshige-fukugonji-20261111": [2097,355,130.405594,33.158405,"green","2026-11-12","v2"],
  "sg2site-a-kazumasu-yadacastle-20261111": [2098,356,136.67572,35.061234,"green","2026-11-12","v2"],
  "sg2site-a-muneshige-nerima-current-kotokuji-20261111": [2099,358,139.656194,35.7476167,"yellow","2026-11-12","v1"]
});
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function check(ok,message){if(!ok)throw Error('戦国v2: '+message);}
  function plain(x){return !!x&&typeof x==='object'&&!Array.isArray(x);}
  function id(x){return typeof x==='string'&&(/^[\-a-z0-9:]+$/.test(x)||x==='sg2site-a-anegakoji-ema_grave-20261125')&&x.length<120;}
  function codeSet(codes){return codes instanceof Set?codes:new Set(codes||[]);}
  function normalizeCodes(value,known){
    const raw=Array.isArray(value)?value:typeof value==='string'?value.split(','):[];
    check(raw.length>0,'獲得自治体コードがありません');
    const out=[];
    for(const c of raw){
      const v=String(c).trim();
      check(/^\d{5}$/.test(v),'不正な自治体コード '+v);
      check(!known||known.has(v),'未収録の自治体コード '+v);
      if(!out.includes(v))out.push(v);
    }
    return out;
  }
  const C20261126_INHERITED=Object.freeze({"4518":{"kind":"経歴","personId":"sg-master-0365","sourceId":"sg2hist-a-hirotsuna-father1549-20261125","sourceVersion":"v1","sourceGateRow":86,"gateRow":292,"decision":"継承合格"},"4519":{"kind":"経歴","personId":"sg-master-0365","sourceId":"sg2hist-a-hirotsuna-flight1549-20261125","sourceVersion":"v1","sourceGateRow":87,"gateRow":293,"decision":"継承合格"},"4532":{"kind":"完成版ストーリー","personId":"sg-added-matsumae-yoshihiro-20261125","sourceId":null,"sourceVersion":"v1","sourceGateRow":140,"gateRow":297,"decision":"継承合格"},"4549":{"kind":"完成版ストーリー","personId":"sg-added-anegakoji-yoritsuna-20261125","sourceId":null,"sourceVersion":"v1","sourceGateRow":205,"gateRow":298,"decision":"継承合格"}});
  function approval(a,body,hash,context){
    check(plain(a)&&Number.isInteger(a.sheetRow)&&a.sheetRow>=2,'⑥承認行がありません');
    check(/^v[1-9]\d*$/.test(a.version||''),'版番号が不正です');
    check(a.kind===context.kind&&a.personId===context.personId&&a.sourceId===context.sourceId,'承認行の人物・文章種別・元IDが一致しません');
    check(a.user==='公開OK'&&a.quality==='品質合格'&&a.sourceMatch==='一致','ユーザー承認・品質・原文照合が未完了です');
    const inherited=C20261126_INHERITED[a.sheetRow];
    if(inherited){const q=a.inheritance;check(a.version==='v2'&&a.handoff==='E2E相互照合/提出内容未一致（C禁止）'&&plain(q)&&a.kind===inherited.kind&&a.personId===inherited.personId&&a.sourceId===inherited.sourceId&&q.sourceVersion===inherited.sourceVersion&&q.sourceGateRow===inherited.sourceGateRow&&q.gateRow===inherited.gateRow&&q.decision===inherited.decision,'承認継承の版・旧⑥・新版ゲートが不一致');}
    else check(!a.inheritance&&a.handoff==='C候補（別途公開承認）','C受渡し判定が未完了です');
    check(typeof body==='string'&&body.length>0,'承認本文が空です');
    check(typeof a.sha256==='string'&&/^[0-9a-f]{64}$/.test(a.sha256)&&hash(body)===a.sha256,'承認済み文章のハッシュが一致しません');
  }
  
 const release101='v2-approved-c-20261230-101';
 function attach(base,x){
 const m={...base,version:x.version}
 for(const k of ['people','histories','sites','linkSites','codes','municipalityAwards'])m[k]=new Map(base[k])
 function put(map,key,val){if(map.has(key))throw Error(key);map.set(key,val)}
 for(const p of x.people)put(m.people,p.personId,p)
 for(const s of x.sites)put(m.sites,s.siteId,{...s,codes:s.municipalityCodes})
 for(const h of x.histories){
  const hid=h.historyId
  put(m.histories,hid,h)
  if(h.kind!=='place')continue
  const links=x.relations.filter(r=>r.historyId===hid).map(r=>r.siteId)
  const codes=new Set(links.flatMap(k=>m.sites.get(k).codes))
  if(links.length)put(m.linkSites,hid,new Set(links))
  for(const a of x.municipalityAwards.filter(a=>a.historyId===hid)){
   put(m.municipalityAwards,hid,a);codes.add(a.municipalityCode)
  }
  if(!codes.size)throw Error(hid)
  m.codes.set(hid,codes)
 }
 m.forPerson=pid=>[...m.sites.values()].filter(s=>s.personIds.includes(pid)||x.relations.some(r=>r.personId===pid&&r.siteId===s.siteId))
 m.localSite=h=>x.scoped.find(s=>s.personIds.includes(h.personId)&&s.siteId===m.municipalityAwards.get(h.historyId)?.relatedSiteId)
 return m
}

 function validate(doc,knownCodes,sha256){
  if(doc.version!==release101)return validatePrior(doc,knownCodes,sha256);
  check(sha256(JSON.stringify(doc))==='49ecb88c9ee09870447a16b0f1c8d0f85ea2d0b98b151a819fad68f82494d3bb','101名版の固定値不一致');
  const {scoped,...prev}=doc,delta={scoped,version:release101};
  prev.version='v2-approved-c-20261217-three-99';
  for(const [k,n] of Object.entries({"people":99,"histories":1822,"sites":639,"relations":1007,"municipalityAwards":9})){prev[k]=doc[k].slice(0,n);delta[k]=doc[k].slice(n)}
  check(sha256(JSON.stringify(prev))==='f9f2dc6da7e9baef5fe3a07d41747b8338b1a5015d0944f3afdcc73e7387685e','既存版不一致');
  for(const s of delta.sites)check(s.municipalityCodes.every(c=>knownCodes.has(c)),'取得自治体不一致');
  const result=attach(validatePrior(prev,knownCodes,sha256),delta);
  check(result.people.size===101&&result.histories.size===1889&&result.sites.size===655,'101名版の件数不一致');
  return result;
 }
 function validatePrior(doc,knownCodes,sha256){
    check(plain(doc)&&doc.schemaVersion===SCHEMA&&doc.sourceSpreadsheetId===SOURCE,'正本・スキーマが違います');
    check(Array.isArray(doc.people)&&Array.isArray(doc.histories)&&Array.isArray(doc.sites)&&Array.isArray(doc.relations),'台帳の構造が不正です');
    check(typeof sha256==='function','本文照合関数がありません');
    if(isDep5Version(doc.version))check(sha256(JSON.stringify(doc))===({[NEXT]:"f9f2dc6da7e9baef5fe3a07d41747b8338b1a5015d0944f3afdcc73e7387685e","v2-approved-c-20261212-source-rev18-okamoto-95":"9ddb8464f459286f1ddac3b49193b3b9c48d19e78abcfeb6fe1c965a6af67bc1","v2-approved-c-20261212-rev18-okamoto-arima-95":"af589117bf8d8e33b82decbe699a9c4d3c7e96386b9871514c1ff78614541435","v2-approved-c-20261212-source-ito51-96":"d295031d2bda033700ad3a8464d26ba6264c9c74ea3f396705ad8bcea4026b14","v2-approved-c-20261213-kono-related1-96":"c01d573783f8c40d4c42426a40db3e2502d0c5b86bd6cfd90793a894dd34fbcf"})[doc.version],'限定5非公開QA固定内容不一致');
    const known=codeSet(knownCodes), personMap=new Map(),siteMap=new Map(),historyMap=new Map(),linkKeys=new Set(),regionMap=new Map(),linkSites=new Map(),approvalRows=new Set(),municipalityAwards=new Map();
    function uniqueApproval(a){check(!approvalRows.has(a.sheetRow),'⑥の同じ承認行を重複流用できません');approvalRows.add(a.sheetRow);}
    for(const p of doc.people){
      check(((doc.version===NEXT&&["sg-0dde8259f8df", "sg-334f0ad961e2", "sg-master-1781"].includes(p.personId))||PEOPLE.has(p.personId)||C20261119_PEOPLE.has(p.personId)||C20261120_9_PEOPLE.has(p.personId)||C20261124_14_PEOPLE.has(p.personId)||((doc.version==='v2-approved-c-20261126-new4-v12'||is94Version(doc.version))&&C20261126_4_PEOPLE.has(p.personId))||(is94Version(doc.version)&&C20261128_PEOPLE.has(p.personId))||(isSomaVersion(doc.version)&&p.personId===SOMA_PID)||(isFinal51Version(doc.version)&&p.personId===DEP5_ITO_PID))&&!personMap.has(p.personId)&&typeof p.name==='string','対象外・重複人物');
      for(const type of ['introduction','story']){
        const t=p[type];if(type==='story'&&t===null&&(doc.version==='v2-approved-c-20261126-new4-v12'||is94Version(doc.version))&&C20261126_STORY_PENDING.has(p.personId))continue;if(type==='introduction'&&!t&&doc.people.length===20&&INTRO_PENDING.has(p.personId))continue;
        check(plain(t),'人物紹介・通史の欠落 '+p.personId);
        approval(t.approval,t.text,sha256,{kind:type==='introduction'?'人物紹介':'完成版ストーリー',personId:p.personId,sourceId:null});
        uniqueApproval(t.approval);
        check(t.approval.rights==='位置不要・権利OK'||t.approval.rights==='自治体確認済・権利OK','権利が未確認');
      }
      if(p.story===null){check((doc.version==='v2-approved-c-20261126-new4-v12'||is94Version(doc.version))&&C20261126_STORY_PENDING.has(p.personId),'未承認長編の例外対象外');personMap.set(p.personId,p);continue;}
      const unlock=p.story.unlock;
      check(plain(unlock)&&Number.isInteger(unlock.requiredHistoryCount)&&unlock.requiredHistoryCount>0&&Number.isInteger(unlock.requiredPlaceHistoryCount)&&unlock.requiredPlaceHistoryCount>=0&&unlock.requiredPlaceHistoryCount<=unlock.requiredHistoryCount&&/^[a-f0-9]{64}$/.test(unlock.historyIdsSHA256||''),'完成版ストーリーの全経歴解放条件が不正です');
      personMap.set(p.personId,p);
    }
    check(([3,20,43,65,74,88].includes(personMap.size)||((doc.version==='v2-approved-c-20261126-new4-v12'||is94Version(doc.version))&&personMap.size===92)||(is94Version(doc.version)&&personMap.size===(doc.version===NEXT?99:isFinal51Version(doc.version)?96:isSomaVersion(doc.version)?95:94))),'承認済み3・20・43・65・74・88人物以外を混入させないでください');
    if(personMap.size===65)check([...C20261119_PEOPLE].every(id=>personMap.has(id)),'C20261119の承認済み新人物が欠けています');
    if(personMap.size===74)check([...C20261119_PEOPLE,...C20261120_9_PEOPLE].every(id=>personMap.has(id)),'C20261120の承認済み9人物が欠けています');
    if(is94Version(doc.version))check(personMap.size===(doc.version===NEXT?99:isFinal51Version(doc.version)?96:isSomaVersion(doc.version)?95:94)&&(!isSomaVersion(doc.version)||personMap.has(SOMA_PID))&&(!isFinal51Version(doc.version)||personMap.has(DEP5_ITO_PID))&&[...PEOPLE,...C20261119_PEOPLE,...C20261120_9_PEOPLE,...C20261124_14_PEOPLE,...C20261126_4_PEOPLE,...C20261128_PEOPLE].every(id=>personMap.has(id)),'承認済み94人物が欠けています');
    if(personMap.size===92)check([...PEOPLE,...C20261119_PEOPLE,...C20261120_9_PEOPLE,...C20261124_14_PEOPLE,...C20261126_4_PEOPLE].every(id=>personMap.has(id)),'承認済み92人物が欠けています');
    if(personMap.size===88)check([...PEOPLE,...C20261119_PEOPLE,...C20261120_9_PEOPLE,...C20261124_14_PEOPLE].every(id=>personMap.has(id)),'C v6の既存74人物と承認済み新14人物がそろっていません');
    const updatedPins={"sg2site-kanetsugu-untouan":[4933,217,138.89035,37.030965,"red","2026-12-07","v4"],"sg2site-kenshin-kasugayama":[4934,102,138.205549,37.146655,"red","2026-12-07","v4"],"sg2site-kenshin-sakado":[4935,106,138.898428,37.059197,"red","2026-12-07","v4"],"sg2site-masamune-yonezawa":[4936,113,140.105056,37.909274,"red","2026-12-07","v4"]};
    const recoveryPinMeta=(doc.version===RECOVERY_VERSION||isSomaVersion(doc.version))?Object.freeze({...((doc.version===FINITE_PRIORITY_VERSION||(doc.version===USUI_REBASE_VERSION||(doc.version===REV18_VERSION||isDep5Version(doc.version))))?{"sg2site-a-junkei-shigisan-20261112":[4925,378,135.67871,34.616335,"red","2026-12-08","v5"]}:{}),...((doc.version===USUI_REBASE_VERSION||(doc.version===REV18_VERSION||isDep5Version(doc.version)))?{"sg2site-a-yoshihiro-usui-20261125":[4937,577,140.178667,35.738782,"yellow","2026-12-07","v3"]}:{}),"sg2site-a-ujiteru-hachioji-20261113":[4860,387,139.256515,35.652617,"red","2026-12-05","v4"],...(isSomaVersion(doc.version)?{"sg2site-a-soma-odaka-2026-11-28":[4667,618,140.990557,37.568151,"green","2026-11-28","v1"],"sg2site-a-soma-shinchi-2026-11-28":[4668,620,140.922909,37.880348,"yellow","2026-11-28","v1"],"sg2site-a-soma-koma-2026-11-28":[4669,621,140.916483,37.851835,"yellow","2026-11-28","v1"],"sg2site-a-soma-kosai-2026-11-28":[4670,625,140.827905,37.92077,"yellow","2026-11-28","v1"],"sg2site-a-soma-nakamura-2026-11-28":[4676,619,140.914716,37.798046,"green","2026-11-28","v2"],"sg2site-a-soma-kitame-2026-11-28":[4681,629,140.89724,38.22331,"yellow","2026-11-28","v1"],"sg2site-a-soma-maruyama-2026-11-28":[4684,623,140.774372,37.91057,"yellow","2026-11-28","v2"],"sg2site-a-soma-kaneyama-2026-11-28":[4685,624,140.800358,37.89655,"red","2026-11-28","v2"],"sg2site-a-soma-hozouji-2026-11-28":[4691,628,140.995441,37.708721,"yellow","2026-12-06","v2"]}:{})}):{};
    for(const s of doc.sites){
      check(id(s.siteId)&&!siteMap.has(s.siteId),'史跡IDの重複・欠落');
      if((doc.version===REV18_VERSION||isDep5Version(doc.version))&&Object.hasOwn(REV18_SITE_SHA,s.siteId))check(sha256(JSON.stringify(s))===REV18_SITE_SHA[s.siteId],'限定18の版別固定データ不一致');
      check(Array.isArray(s.personIds)&&s.personIds.length>0&&s.personIds.every(x=>personMap.has(x)),'史跡承認に対象外人物を含む');
      check(s.locationReviewed===true&&s.rightsReviewed===true&&s.bStatus==='合格','史跡B審査・権利が未完了');
      // A site can be shared by independently B-approved histories. ⑥M still approves
      // the historical site TEXT's original attribution; additional users are from ④.
      const textPersonIds=s.approvedPersonIds||s.personIds;
      check(Array.isArray(textPersonIds)&&(textPersonIds.length>0||s.approval.personId==='')&&textPersonIds.every(id=>s.personIds.includes(id)),'史跡の⑥承認済み人物が失われました: '+s.siteId+' / '+JSON.stringify(textPersonIds)+' -> '+JSON.stringify(s.personIds));
      approval(s.approval,s.description,sha256,{kind:'史跡',personId:textPersonIds.join('\n'),sourceId:s.siteId});
      if((doc.version===RECOVERY_VERSION||isSomaVersion(doc.version))&&s.siteId==="sg2site-a-ujiteru-hachioji-20261113")check(s.approval.sheetRow===4860&&s.approval.version==='v4'&&s.approval.sha256==="4872b502353c595312673231383f79a8ee7a0891b95cc57be5faa107b4f1f059"&&s.personIds.length===1&&s.personIds[0]==="sg-fc948f16832f"&&s.pinReview?.approvedE&&sha256(s.pinReview.approvedE)==="4f0eca1cdc037ede3ceef3a383afd3f8a012714ef226223ec496d3096ffe744b",'限定是正の承認・帰属・E不一致');
      if((doc.version===FINITE_PRIORITY_VERSION||(doc.version===USUI_REBASE_VERSION||(doc.version===REV18_VERSION||isDep5Version(doc.version))))&&s.siteId==="sg2site-a-junkei-shigisan-20261112")check(sha256(JSON.stringify(s))==="be82af7c51f72543460d19482cade0e02eb01915176ff12366e5d5113de8737d",'優先ロット固定史跡・承認不一致');
      if((doc.version===USUI_REBASE_VERSION||(doc.version===REV18_VERSION||isDep5Version(doc.version)))&&s.siteId==="sg2site-a-yoshihiro-usui-20261125")check(sha256(JSON.stringify(s))==="47d4e3bc8f447de34bbb47d8f4a5f4649a586b9fcd4c635e06e4cc1b9dc25b88",'優先ロット固定史跡・承認不一致');
      uniqueApproval(s.approval);
      check(['自治体確認済・権利OK','地点確認済・権利OK'].includes(s.approval.rights),'史跡の権利・所在地確認が未承認');
      check(typeof s.name==='string'&&s.name&&typeof s.description==='string'&&s.description,'史跡の表示名・本文がありません');
      check(Array.isArray(s.sourceUrls)&&s.sourceUrls.every(x=>typeof x==='string'&&/^https:\/\//.test(x)),'史跡出典URL不正');
      const codes=normalizeCodes(s.municipalityCodes?.length?s.municipalityCodes:s.municipalityCode,known);
      check(!s.point||(s.publicPin===true&&Array.isArray(s.point)&&s.point.length===2&&s.point.every(Number.isFinite)&&s.point[0]>=122&&s.point[0]<=154&&s.point[1]>=20&&s.point[1]<=47),'未承認または範囲外のピン');
      if(s.publicPin===true){
        check(Array.isArray(s.point),'公開ピンの位置がありません');
        check(plain(s.pinApproval),'位置更新版の⑥公開承認がありません');
        const approvedPinPersonIds=s.pinPersonIds||String(s.pinApproval.personId||'').split('\n').filter(Boolean);
        check(Array.isArray(approvedPinPersonIds)&&approvedPinPersonIds.length>0&&approvedPinPersonIds.every(x=>personMap.has(x))&&new Set(approvedPinPersonIds).size===approvedPinPersonIds.length,'位置版⑥人物IDが未承認です: '+s.siteId+' pin='+JSON.stringify(approvedPinPersonIds)+' site='+JSON.stringify(s.personIds)+' approval='+String(s.pinApproval.personId||''));
        // In the fixed 57 set, a blank ⑥M stays blank: separately prove pin owners
        // with existing published attribution or B-approved ④, without new awards.
        const isNewC57Pin=!!C20261119_57_PIN_META[s.siteId]&&
          s.pinApproval.sheetRow===C20261119_57_PIN_META[s.siteId][0];
        if(isNewC57Pin){
          check(approvedPinPersonIds.every(x=>s.personIds.includes(x)),'今回の公開ピンに未承認の人物が混入: '+s.siteId);
          const declared=String(s.pinApproval.personId||'').split('\n').filter(Boolean);
          check(declared.every(x=>approvedPinPersonIds.includes(x)),'⑥Mの人物がピンに欠けています: '+s.siteId);
          if(!declared.length)
            check(s.pinOwnerEvidence?.approvalRow===s.pinApproval.sheetRow&&
              Array.isArray(s.pinOwnerEvidence.priorSitePersonIds)&&
              approvedPinPersonIds.every(x=>s.pinOwnerEvidence.priorSitePersonIds.includes(x)),
              '⑥M空欄のピンに先行承認の根拠がありません: '+s.siteId);
        }
        // Old pin approval is checked against its own archived body, not a
        // later site description.
        approval(s.pinApproval,s.pinApprovalText||s.description,sha256,{kind:'史跡',personId:isNewC57Pin?s.pinApproval.personId:approvedPinPersonIds.join('\n'),sourceId:s.siteId});
        if(s.pinApproval.sheetRow!==s.approval.sheetRow)uniqueApproval(s.pinApproval);
        else check(s.pinApproval.version===s.approval.version&&s.pinApproval.sha256===s.approval.sha256&&
          s.pinApproval.personId===s.approval.personId&&s.pinApproval.sourceId===s.approval.sourceId,
          '史跡本文と位置版が同一⑥承認行の場合の根拠が一致しません');
        check(['v1','v2','v3','v4','v5'].includes(s.pinApproval.version)&&s.pinApproval.sheetRow===((doc.version===NEXT&&updatedPins[s.siteId])||((doc.version===REV18_VERSION||isDep5Version(doc.version))&&REV18_PIN_META[s.siteId])||(isFinal51Version(doc.version)&&DEP5_ITO_PIN_META[s.siteId])||(doc.version===NEXT&&NEXT_PINS[s.siteId])||recoveryPinMeta[s.siteId]||C20261128_PIN_META[s.siteId]||C20261124_V7_PHASE2_PIN_META[s.siteId]||C20261124_V7_PHASE1_PIN_META[s.siteId]||C20261120_9_PIN_META[s.siteId]||C20261119_57_PIN_META[s.siteId]||PIN_APPROVED_META[s.siteId]||C20261119_PIN_META[s.siteId])?.[0],'位置版v2と史跡IDの⑥承認行が一致しません');
        check(['自治体確認済・権利OK','地点確認済・権利OK'].includes(s.pinApproval.rights),'位置版の権利・所在地確認が未承認');
        const p=s.pinReview;
        check(plain(p)&&p.decision==='可'&&['green','yellow','red'].includes(p.accessStatus),'Bの最新公開ピン・見学区分が未確認');
        const expected=((doc.version===NEXT&&updatedPins[s.siteId])||((doc.version===REV18_VERSION||isDep5Version(doc.version))&&REV18_PIN_META[s.siteId])||(isFinal51Version(doc.version)&&DEP5_ITO_PIN_META[s.siteId])||(doc.version===NEXT&&NEXT_PINS[s.siteId])||recoveryPinMeta[s.siteId]||C20261128_PIN_META[s.siteId]||C20261124_V7_PHASE2_PIN_META[s.siteId]||C20261124_V7_PHASE1_PIN_META[s.siteId]||C20261120_9_PIN_META[s.siteId]||C20261119_57_PIN_META[s.siteId]||PIN_APPROVED_META[s.siteId]||C20261119_PIN_META[s.siteId]);
        check(!!expected&&p.sourceSheetRow===expected[1]&&s.point[0]===expected[2]&&s.point[1]===expected[3]&&p.accessStatus===expected[4]&&p.checkedAt===expected[5]&&s.pinApproval.version===(expected[6]||'v2'),'⑥位置版と③最新B記録の座標・見学区分が一致しません');
        check(typeof p.locationKind==='string'&&p.locationKind.length>0&&p.locationKind!=='未設定','表示位置の種別が未確認');
        check(typeof p.municipality==='string'&&p.municipality.length>0&&Number.isInteger(p.sourceSheetRow)&&p.sourceSheetRow>=2,'③史跡の参照行・市区町村がありません');
        check(/^\d{4}-\d{2}-\d{2}$/.test(p.checkedAt||''),'見学情報の確認日がありません');
        check(typeof p.restriction==='string'&&(p.accessStatus==='green'||p.restriction.trim()),'立入制限の内容がありません');
        check([p.officialInfoUrl,p.positionEvidenceUrl].every(u=>u===null||typeof u==='string'&&/^https:\/\//.test(u)),'史跡案内・根拠URL不正');
        check(Array.isArray(p.positionSourceIds)&&p.positionSourceIds.every(x=>typeof x==='string'),'位置情報の出典IDが不正です');
      }else{
        check(s.publicPin===false&&s.point===null&&!s.pinApproval&&!s.pinReview,'未承認史跡に位置情報が混入しています');
      }
      if(isRightsVersion(doc.version)){
        const e=isDep5Version(doc.version)&&s.siteId==="sg2site-a-yoshihiro-okamoto-20261125"?DEP5_NONE:RIGHTS_NONE[s.siteId];
        if(e){
          check(s.publicPin===false&&s.point===null&&["pinApproval","pinReview","pinApprovalText","pinPersonIds","pinOwnerEvidence","pinPrecision","locationAccuracy"].every(k=>!(k in s))&&JSON.stringify(s.approval)===JSON.stringify(e.approval)&&JSON.stringify(s.noneApproval)===JSON.stringify(e.noneApproval)&&JSON.stringify(s.sourceIds)===JSON.stringify(e.sourceIds)&&JSON.stringify(s.sourceUrls)===JSON.stringify(e.sourceUrls)&&JSON.stringify(s.personIds)===JSON.stringify(e.personIds)&&codes.length===1&&codes[0]===e.code,"限定是正11件の版・位置非表示・帰属・出典不一致");
        }else check(!s.noneApproval,"対象外の限定位置改訂を混入");
      }
      siteMap.set(s.siteId,{...s,codes});
    }
    if(isRightsVersion(doc.version))check(Object.keys(RIGHTS_NONE).every(id=>siteMap.has(id))&&siteMap.size===(doc.version===NEXT?639:isFinal51Version(doc.version)?612:606)&&(!isDep5Version(doc.version)||siteMap.has("sg2site-a-yoshihiro-okamoto-20261125"))&&doc.sites.filter(s=>s.publicPin).length===(doc.version===NEXT?580:isFinal51Version(doc.version)?559:isDep5Version(doc.version)?553:554),'限定是正対象集合不一致');
    for(const h of doc.histories){
      check(id(h.historyId)&&h.historyId.startsWith('sg2hist-')&&!historyMap.has(h.historyId),'経歴IDの重複・形式不正');
      check(personMap.has(h.personId)&&['place','nonplace'].includes(h.kind),'対象外人物・経歴種別');
      check(typeof h.title==='string'&&h.title&&typeof h.yearText==='string','経歴の年次・タイトルがありません');
      approval(h.approval,h.text,sha256,{kind:'経歴',personId:h.personId,sourceId:h.historyId});
      uniqueApproval(h.approval);
      // This release has ⑥-approved location-free prose, independently linked to B-qualified ④ sites.
      // The original ⑥ I is preserved: municipality acquisition is from ④, not a new text-location approval.
      const new9MunicipalHistory=(doc.version==='v2-approved-c-20261120-new9-80'||doc.version.startsWith('v2-approved-c-20261124-')||personMap.size===88||personMap.size===92||personMap.size===94||(isSomaVersion(doc.version)&&personMap.size===(doc.version===NEXT?99:isFinal51Version(doc.version)?96:95)))&&C20261120_9_LINKED_HISTORIES.has(h.historyId);
      // An approved 88-person package may use a municipality acquisition for a
      // location-free ⑥ prose record only when it has a separately B-approved ④ link.
      const cV6QualifiedPlace=((personMap.size===88||personMap.size===92||personMap.size===94||(isSomaVersion(doc.version)&&personMap.size===(doc.version===NEXT?99:isFinal51Version(doc.version)?96:95)))||doc.version.startsWith('v2-approved-c-20261124-p1-'))&&doc.relations.some(r=>r.historyId===h.historyId&&r.personId===h.personId&&r.bStatus==='合格'&&r.linkDecision==='関係上対象'&&['本人直接','出来事直接（史料）','出来事直接（公的伝承）'].includes(r.classification));
      check((h.kind==='place'&&(['自治体確認済・権利OK','地点確認済・権利OK'].includes(h.approval.rights)||((new9MunicipalHistory||cV6QualifiedPlace)&&h.approval.rights==='位置不要・権利OK')))||(h.kind==='nonplace'&&(h.approval.rights==='位置不要・権利OK'||((doc.version.startsWith('v2-approved-c-20261124-')||(doc.version==='v2-approved-c-20261126-new4-v12'||is94Version(doc.version)))&&h.approval.rights==='自治体確認済・権利OK'&&(['sg2hist-tadakatsu-1610-death','sg2hist-masanobu-1563-ikko'].includes(h.historyId)||C20261124_NO_AWARD_HISTORY_IDS.has(h.historyId))&&!doc.relations.some(r=>r.historyId===h.historyId)))),'経歴の場所区分と権利承認が一致しません: '+h.historyId+' kind='+h.kind+' rights='+h.approval.rights);
      check(Array.isArray(h.sourceUrls)&&h.sourceUrls.every(x=>typeof x==='string'&&/^https:\/\//.test(x)),'経歴出典URL不正');
      // Version-bound approved display only; never enter acquisition relations or municipality awards.
      if(h.relatedDisplay!==undefined){
        check((doc.version===KONO_RELATED_VERSION||doc.version===NEXT)&&h.historyId==="sg2hist-a-kono-succession-20261126"&&h.personId==="sg-added-kono-michinobu-20261126"&&h.kind==="nonplace"&&h.approval.sheetRow===4939&&h.approval.version==="v4"&&JSON.stringify(h.relatedDisplay)==="{\"schema\":\"RELATED-v1\",\"personId\":\"sg-added-kono-michinobu-20261126\",\"historyId\":\"sg2hist-a-kono-succession-20261126\",\"siteId\":\"sg2site-takakage-yuzuki\",\"municipalityCode\":\"38201\",\"ordinaryAcquisition\":false,\"displayText\":\"湯築城は河野氏の本拠だった。通宣の家督継承の場所や本人の具体的な所在は確認されていない。\",\"approvalRow\":4939,\"approvalVersion\":\"v4\",\"relationSheetRow\":1203,\"blockSHA256\":\"e4d689cc1dcc7118c20b3e148924ffc68c34e9948dd958c046c4f0a27a681e90\"}", "人物別関連史跡の固定承認内容不一致");
      }
      historyMap.set(h.historyId,h);
    }
    for(const r of doc.relations){
      check(id(r.siteId)&&historyMap.has(r.historyId)&&siteMap.has(r.siteId),'未承認の経歴・史跡参照');
      const h=historyMap.get(r.historyId);
      check(h.kind==='place'&&h.personId===r.personId,'人物と経歴の関連が不一致');
      const key=r.historyId+'|'+r.siteId;
      check(!linkKeys.has(key),'経歴×史跡の重複');linkKeys.add(key);
      check(r.bStatus==='合格'&&r.linkDecision==='関係上対象'&&['本人直接','出来事直接（史料）','出来事直接（公的伝承）'].includes(r.classification),'④B関連審査または獲得対象が不適格');
      if(!regionMap.has(r.historyId))regionMap.set(r.historyId,new Set());
      if(!linkSites.has(r.historyId))linkSites.set(r.historyId,new Set());
      linkSites.get(r.historyId).add(r.siteId);
      for(const code of siteMap.get(r.siteId).codes)regionMap.get(r.historyId).add(code);
    }
    // Municipality eligibility from ⑥E + independently B-approved ④;
    // a held/unpublished GPS site is not required and must not be created.
    const awards=doc.municipalityAwards||[];
    check(Array.isArray(awards),'自治体獲得参照が配列ではありません');
    if(doc.version==='v2-approved-c-20261119-57')check(awards.length===6,'今回6件の自治体獲得参照が不足');
    for(const a of awards){
      // The independently approved grave exception is not an ordinary ④ historical link.
      if(a?.classification==='墓所特例'){
        const h=historyMap.get(a.historyId),s=siteMap.get(a.relatedSiteId);
        if(a.historyId==='sg2hist-a-soma-death-2026-11-28'){
          check(isSomaVersion(doc.version)&&a.personId===SOMA_PID&&a.relatedSiteId==='sg2site-a-soma-ennouji-2026-11-28'&&a.municipalityCode==='07209'&&a.graveReviewSheetRow===106&&a.exceptionId==='TOMB-SOMA-MORITANE-A-20261128'&&a.bStatus==='墓所として合格'&&a.linkDecision==='墓所OR承認済'&&a.approvalRow===4688&&a.approvalVersion==='v3'&&a.graveSiteApprovalRow===4678&&a.graveSiteApprovalVersion==='v2'&&h?.personId===SOMA_PID&&h.kind==='place'&&h.approval.sheetRow===4688&&h.approval.version==='v3'&&s?.approval.sheetRow===4678&&s.approval.version==='v2'&&s.personIds.includes(SOMA_PID)&&s.codes.includes('07209')&&!municipalityAwards.has(a.historyId)&&linkSites.get(a.historyId)?.has('sg2site-a-soma-nakamura-2026-11-28')&&regionMap.get(a.historyId)?.size===1&&regionMap.get(a.historyId).has('07209'),'相馬盛胤墓所特例の承認・同一自治体不一致');
          municipalityAwards.set(a.historyId,a);continue;
        }
        if(a.historyId==='sg2hist-a-yoshihiro-death1578-20261125'){
          check(is94Version(doc.version)&&a.personId==='sg-17496a5d9dfa'&&a.relatedSiteId==='sg2site-satomi-enmeiji'&&a.municipalityCode==='12234'&&a.graveReviewSheetRow===103&&a.exceptionId==='TOMB-YOSHIHIRO-B-20261125'&&a.bStatus==='墓所として合格'&&a.linkDecision==='墓所OR承認済'&&a.approvalRow===4662&&a.approvalVersion==='v2'&&a.graveSiteApprovalRow===1587&&a.graveSiteApprovalVersion==='v2'&&h?.personId===a.personId&&h.kind==='place'&&h.approval.sheetRow===4662&&h.approval.version==='v2'&&s?.approval.sheetRow===1587&&s.approval.version==='v2'&&s.personIds.includes(a.personId)&&s.codes.includes('12234')&&!municipalityAwards.has(a.historyId)&&!linkSites.has(a.historyId),'義弘墓所特例未承認');
          if(!regionMap.has(a.historyId))regionMap.set(a.historyId,new Set());
          regionMap.get(a.historyId).add(normalizeCodes([a.municipalityCode],known)[0]);
          municipalityAwards.set(a.historyId,a);continue;
        }
        check(a.historyId==='sg2hist-katsuyori-1582-death'&&a.personId==='sg-e00b2631eded'&&a.relatedSiteId==='sg2site-a-katsuyori-keitokuin-20261111'&&a.municipalityCode==='19213'&&a.graveReviewSheetRow===38&&a.bStatus==='墓所として合格'&&a.linkDecision==='墓所OR承認済'&&a.approvalRow===4020&&a.approvalVersion==='v2'&&a.graveSiteApprovalRow===4149&&a.graveSiteApprovalVersion==='v4'&&h?.personId===a.personId&&h.kind==='place'&&h.approval.sheetRow===4020&&h.approval.version==='v2'&&((s?.approval.sheetRow===4149&&s.approval.version==='v4')||((doc.version===REV18_VERSION||isDep5Version(doc.version))&&s?.approval.sheetRow===4976&&s.approval.version==='v5'&&s.approval.sha256==="45d427179454523ac6c9e2660365a6c3a1331dafb45bc4be69f3c0e595fe84a7"))&&s.personIds.includes(a.personId)&&s.codes.includes('19213')&&!municipalityAwards.has(a.historyId)&&linkSites.get(a.historyId)?.has('sg2site-a-katsuyori-tano-20261111'),'未承認の墓所特例');
        const [code]=normalizeCodes([a.municipalityCode],known);
        regionMap.get(a.historyId).add(code);
        municipalityAwards.set(a.historyId,a);
        continue;
      }
      check(plain(a)&&Number.isInteger(a.relationSheetRow)&&a.relationSheetRow>=2&&
        Number.isInteger(a.approvalRow)&&a.approvalRow>=2&&id(a.relatedSiteId)&&
        historyMap.has(a.historyId)&&!municipalityAwards.has(a.historyId),'自治体獲得参照の重複・欠落');
      const h=historyMap.get(a.historyId);
      check(h.kind==='place'&&h.personId===a.personId&&h.approval.sheetRow===a.approvalRow&&
        h.approval.version===a.approvalVersion&&h.approval.sourceId===a.historyId&&
        a.bStatus==='合格'&&a.linkDecision==='関係上対象'&&
        ['本人直接','出来事直接（史料）','出来事直接（公的伝承）'].includes(a.classification),'自治体獲得参照の承認版・④Bが不正 '+a.historyId+' kind='+h.kind+' approval='+h.approval.sheetRow+'/'+h.approval.version+' award='+a.approvalRow+'/'+a.approvalVersion);
      const [code]=normalizeCodes([a.municipalityCode],known);
      if(!regionMap.has(a.historyId))regionMap.set(a.historyId,new Set());
      regionMap.get(a.historyId).add(code);
      municipalityAwards.set(a.historyId,a);
    }
    for(const h of historyMap.values()){
      if(h.kind==='place')check(regionMap.has(h.historyId)&&regionMap.get(h.historyId).size>0,'経歴に承認済みの獲得リンクがありません: '+h.historyId);
      else check(!regionMap.has(h.historyId),'場所不要経歴には史跡獲得リンクを設定できません');
    }
    for(const p of personMap.values()){
      const histories=[...historyMap.values()].filter(h=>h.personId===p.personId);
      if(p.story===null)continue;
      const unlock=p.story.unlock;
      if(histories.length){
        check(histories.length===unlock.requiredHistoryCount&&histories.filter(h=>h.kind==='place').length===unlock.requiredPlaceHistoryCount,'通史の対象経歴件数が一致しません');
        check(sha256(histories.map(h=>h.historyId).sort().join('\n'))===unlock.historyIdsSHA256,'通史の対象経歴ID集合が承認版と一致しません');
      }
    }
    const retiredHistories=new Map();
    for(const entry of doc.retiredHistories||[]){
      check(plain(entry)&&plain(entry.history)&&['統合','除外'].includes(entry.type)&&Array.isArray(entry.successors),'旧公開版の保全形式が不正です');
      const h=entry.history;
      check(id(h.historyId)&&!historyMap.has(h.historyId)&&!retiredHistories.has(h.historyId)&&personMap.has(h.personId),'旧公開カードIDが有効版と衝突');
      check(plain(h.approval)&&typeof h.text==='string'&&sha256(h.text)===h.approval.sha256,'旧カードの公開版本文ハッシュが一致しません');
      retiredHistories.set(h.historyId,entry);
    }
    if(personMap.size===65)check(retiredHistories.size===31,'今回の旧公開31件の保全が欠落');
    return {people:personMap,histories:historyMap,sites:siteMap,codes:regionMap,linkSites,municipalityAwards,retiredHistories,version:doc.version||'v2-stage'};
  }
  function municipalityFromKey(key){
    const raw=String(key||'');
    if(/^\d{5}$/.test(raw))return raw;
    if(/^[ms]:\d{5}/.test(raw)||/^n:\d{5}:/.test(raw))return raw.slice(2,7);
    return '';
  }
  function visitedCodes(visited){
    const set=new Set();
    for(const k of Object.keys(visited||{}))if(visited[k]){const code=municipalityFromKey(k);if(code)set.add(code);}
    return set;
  }
  // Return ONLY visited municipalities that genuinely qualified an approved,
  // acquired location history. Never reveal unvisited eligible locations or
  // attach a made-up place to a non-location history.
  function earnedMunicipalities(index,historyId,visited,found){
    if(!index||!index.histories.has(historyId)||!found||
       !own(found,historyId)||index.histories.get(historyId).kind!=='place')return [];
    const eligible=index.codes.get(historyId);
    if(!eligible)return [];
    const visitedSet=visitedCodes(visited);
    return [...eligible].filter(code=>visitedSet.has(code)).sort();
  }
  // Site ownership is derived from the validated ③/⑥ catalogue and visits.
  // It is independent of ④ card links, public GPS, and relatedOnly.
  // No synthetic visit, acquisition date, card, or storage key is created.
  function acquiredSiteIds(index,visited,found){
    const result=new Set();
    if(!index?.sites)return result;
    const seen=visitedCodes(visited);
    for(const site of index.sites.values()){
      if(site.codes.some(code=>seen.has(code)))result.add(site.siteId);
    }
    // Legacy evidence: a saved card explicitly identifies its approved
    // acquisition site. An alternate municipality-only award must not
    // turn a different site black, and a stale/unrelated ID is not evidence.
    for(const [historyId,record] of Object.entries(found||{})){
      if(index.histories?.get(historyId)?.kind!=='place')continue;
      const links=index.linkSites?.get(historyId);
      const saved=record?.siteId,grave=index.municipalityAwards?.get(historyId);
      if(saved&&grave?.classification==='墓所特例'&&grave.relatedSiteId===saved&&index.sites.has(saved)){result.add(saved);continue;}
      if(!links?.size)continue;
      if(saved&&links.has(saved)&&index.sites.has(saved)){
        result.add(saved);continue;
      }
      // A same-release, single-link legacy record without a site ID can
      // identify the site only if there is no alternative award route.
      // Do not infer a historical acquisition from today's unique link
      // when the saved release is unknown or different.
      if(!saved&&(record?.basis===index.version||(index.version===release101&&record?.basis===NEXT&&index.histories.get(historyId)?.personId!=='sg-6f62edf23a38'&&index.histories.get(historyId)?.personId!=='sg-df4ede094a85'))&&links.size===1&&
         !index.municipalityAwards?.has(historyId)){
        const siteId=[...links][0],site=index.sites.get(siteId);
        const eligible=index.codes?.get(historyId);
        if(site&&eligible&&eligible.size===site.codes.length&&
           site.codes.every(code=>eligible.has(code)))result.add(siteId);
      }
    }
    return result;
  }
  // A separate, release-bound projection of approved ledger classifications.
  // This can change only the related-site presentation, not the source
  // catalogue, card links, place codes, approval payloads or access status.
  function withRelatedSitePresentation(index,manifest){
    check(index?.sites&&manifest?.schema==='walked.sengoku.v2.related-presentation.v2'&&
      manifest.sourceSpreadsheetId===SOURCE&&manifest.catalogVersion===index.version&&Array.isArray(manifest.entries),'関連史跡表示の承認版が一致しません');
    const sites=new Map(index.sites),seen=new Set();
    if((index.version===NEXT||index.version===release101))for(const [id,[row,version,people,hash]] of Object.entries({"sg2site-a-yusai-taisho-20261129":[4735,"v1",["sg-master-1781"],"e5645193a5b795f142372543ad88cf15726de2ecc201038b18ca560b69239059"],"sg2site-a-yusai-suizen-20261129":[4852,"v4",["sg-master-1781"],"554755bee318260cf05106f03495d36b539489384a70b528256a5ff0aafd2f88"],"sg2site-a-yusai-hachi-20261129":[4969,"v2",["sg-master-1781"],"c5fbb6cd4cbf3388f239b2ca9d72c9620cce7279eb7965d5a6c059fc1bcf45e3"],"sg2site-a-kagekatsu-grave-20261130":[4848,"v2",["sg-334f0ad961e2"],"08833246575fba18c85b9dd0ae350526cbf33a5e93ee7777ab485954d2707f40"],"sg2site-a-kagekatsu-houon-20261130":[4829,"v2",["sg-334f0ad961e2"],"f5fbd14b89b4e289d0b00ee2ceb3323057df6efdbf0ac952d2839f692644b691"],"sg2site-a-kagekatsu-koya-20261130":[4849,"v2",["sg-334f0ad961e2"],"b3d61bc0b7c75a22964f10983e5c8a0c84e5e9e743570f5d24633100ae74197a"],"sg2site-a-hidenaga-grave-20261206":[4910,"v1",["sg-0dde8259f8df"],"8726fe4627981343e0785c8d111f8275e8ae30622454c20310a1869f297f4c7f"],"sg2site-a-hidenaga-shungaku-20261206":[4869,"v1",["sg-0dde8259f8df"],"58ec5b104144c6db7179b1d12874da19306b717c11a09c731d84daf7433a76e3"]})){
      const site=sites.get(id);
      check(site?.approval.sheetRow===row && site.approval.version===version && site.approval.sha256===hash && site.approval.personId===people.join('\n') && ![...index.linkSites.values()].some(s=>s.has(id)),'related site changed');
      sites.set(id,{...site,relatedOnly:true,relatedPersonIds:people});
    }
    const sameSet=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&new Set(a).size===a.length&&a.every(v=>b.includes(v));
    const binding={"sg2site-a-katsuyori-keitokuin-20261111":[4149,4976,"v5"],"sg2site-a-nobutora-daisenji-20261111":[3522,4977,"v4"],"sg2site-a-nobutora-keisenin-20261111":[4152,4978,"v4"],"sg2site-a-muneshige-fukugonji-20261111":[3343,4984,"v4"]};
    for(const original of manifest.entries){
      const current=(index.version===NEXT||index.version===release101)&&binding[original.siteId];
      let item=original;
      if(current){
        const [prior,row,version]=current;
        check(original.approvalRow===prior && sites.get(original.siteId)?.approval?.sheetRow===row,'display binding changed');
        item={...original,approvalRow:row,approvalVersion:version};
      }
      const site=sites.get(item?.siteId),approval=site?.approval;
      check(site&&!seen.has(item.siteId)&&site.relatedOnly!==true&&site.bStatus==='合格'&&site.locationReviewed===true&&site.rightsReviewed===true,'関連史跡表示の史跡ID・B審査が不正');
      seen.add(item.siteId);
      check(item.classification==='関連史跡として掲載'&&item.review==='関連表示可・現行承認範囲'&&item.reapproval==='新⑥不要'&&item.aAccepted===true&&/^2026-11-28 B v\d+/.test(item.bReviewedAt||'')&&Number.isInteger(item.ledgerRow)&&item.ledgerRow>=2&&Number.isInteger(item.siteSheetRow)&&item.siteSheetRow>=2,'関連史跡のA分類・B/⑥ゲートが未確認');
      check(approval?.user==='公開OK'&&approval.sourceMatch==='一致'&&approval.quality==='品質合格'&&approval.sourceId===site.siteId&&approval.sheetRow===item.approvalRow&&approval.version===item.approvalVersion&&approval.sha256===item.approvalSHA256&&sameSet(site.codes,item.municipalityCodes),'関連史跡の本文版・自治体が不一致');
      const owners=site.approvedPersonIds||site.personIds||[];
      const approvalOwners=String(approval.personId||'').split('\n').filter(Boolean);
      check(Array.isArray(item.personIds)&&item.personIds.length>0&&new Set(item.personIds).size===item.personIds.length&&item.personIds.every(pid=>owners.includes(pid)&&approvalOwners.includes(pid)&&index.people.has(pid)),'未承認の人物への関連表示');
      // B's independent related-display decision is distinct from the old
      // ④ card-link verdict (including rejected histories). Preserve ④ and
      // already approved exceptional awards; never infer new owners.
      check(typeof item.relationEvidence==='string'&&item.relationEvidence.length>0,'関連表示のB根拠が不足');
      for(const pid of item.personIds)
        check(![...index.linkSites].some(([hid,ids])=>index.histories.get(hid)?.personId===pid&&ids.has(site.siteId)),'直接獲得関係がある史跡は別審査');
      sites.set(site.siteId,{...site,relatedOnly:true,relatedPersonIds:[...item.personIds]});
    }
    return {...index,sites};
  }
  // relatedOnly remains a presentation classification, not an acquisition
  // gate. Do not promote unclassified sites or infer new person attributions.
  function relatedSites(index,visited,personId,found,ownedIds){
    if(!index?.people?.has(personId))return [];
    const seen=visitedCodes(visited),owned=ownedIds||acquiredSiteIds(index,visited,found),items=[];
    for(const site of index.sites.values()){
      if(site.relatedOnly!==true)continue;
      if(!(site.relatedPersonIds||site.approvedPersonIds||site.personIds||[]).includes(personId))continue;
      const matched=site.codes.filter(code=>seen.has(code));
      items.push({siteId:site.siteId,site,acquired:owned.has(site.siteId),visitedMunicipalityCodes:matched});
    }
    return items.sort((a,b)=>a.siteId.localeCompare(b.siteId));
  }
  function collectedRelatedSites(index,visited,personId,found,ownedIds){
    return relatedSites(index,visited,personId,found,ownedIds).filter(entry=>entry.acquired);
  }
  function acquiredPinSiteIds(index,visited,found){
    const result=acquiredSiteIds(index,visited,found);
    for(const siteId of result){
      const site=index.sites.get(siteId);
      if(site.publicPin!==true||!Array.isArray(site.point))result.delete(siteId);
    }
    return result;
  }
  function acquired(index,found,personId){
    let count=0;
    if(!index)return count;
    for(const h of index.histories.values())if(h.personId===personId&&own(found,h.historyId))count++;
    return count;
  }
  function award(index,visited,found,unlockedPeople,at){
    const seen=visitedCodes(visited),next={...found},added=[],when=at||new Date().toISOString(),personUnlocked=new Set(unlockedPeople||[]);
    for(const h of index.histories.values()){
      if(h.kind!=='place'||own(next,h.historyId))continue;
      if(![...(index.codes.get(h.historyId)||[])].some(c=>seen.has(c)))continue;
      const site=[...(index.linkSites.get(h.historyId)||[])].map(sid=>index.sites.get(sid)).find(s=>s.codes.some(c=>seen.has(c)));
      const grave=index.municipalityAwards?.get(h.historyId);
      const graveSite=h.historyId==='sg2hist-a-yoshihiro-death1578-20261125'&&grave?.classification==='墓所特例'&&seen.has(grave.municipalityCode)?grave.relatedSiteId:'';
      next[h.historyId]={at:when,siteId:site?.siteId||graveSite||'',basis:index.version};added.push(h.historyId);personUnlocked.add(h.personId);
    }
    for(const h of index.histories.values()){
      if(h.kind!=='nonplace'||own(next,h.historyId)||!personUnlocked.has(h.personId))continue;
      next[h.historyId]={at:when,basis:index.version};added.push(h.historyId);
    }
    return {records:next,added};
  }

  // STORY-UNLOCK-20261212-v1: grandfather only the exact previous, published rule.
  // Local saves are not signed. Never create a history acquisition or infer an old
  // entitlement from count, date, or possession of cards acquired in this release.
  const STORY_MIGRATIONS=Object.freeze([{"personId":"sg-added-arima-harunobu-20261127","storyApprovalRow":4654,"storySHA256":"4d208b4b66fea19a7ccfd1ef7be5475407ab6b0c1928c4d5563329dd7283dd36","oldRule":{"requiredHistoryCount":20,"requiredPlaceHistoryCount":10,"historyIdsSHA256":"ff3fa41aa51a0b445de2cf47c4678cd06f62d164fddc8fd82b55faa667387746"},"oldIds":["sg2hist-a-arima-baptism-20261127","sg2hist-a-arima-birth-20261127","sg2hist-a-arima-daihachi-20261127","sg2hist-a-arima-death-20261127","sg2hist-a-arima-embassy1582-20261127","sg2hist-a-arima-exile-20261127","sg2hist-a-arima-graca-20261127","sg2hist-a-arima-hideyoshi-20261127","sg2hist-a-arima-hinoe1590-20261127","sg2hist-a-arima-katsumoto-20261127","sg2hist-a-arima-korea-20261127","sg2hist-a-arima-protect-20261127","sg2hist-a-arima-school1580-20261127","sg2hist-a-arima-school1601-20261127","sg2hist-a-arima-sekigahara-20261127","sg2hist-a-arima-shimazu-20261127","sg2hist-a-arima-succession-20261127","sg2hist-a-arima-taiwan-20261127","sg2hist-a-arima-trade-20261127","sg2hist-a-arima-urakami-20261127"],"oldPlaces":["sg2hist-a-arima-embassy1582-20261127","sg2hist-a-arima-exile-20261127","sg2hist-a-arima-graca-20261127","sg2hist-a-arima-hideyoshi-20261127","sg2hist-a-arima-hinoe1590-20261127","sg2hist-a-arima-katsumoto-20261127","sg2hist-a-arima-protect-20261127","sg2hist-a-arima-school1580-20261127","sg2hist-a-arima-school1601-20261127","sg2hist-a-arima-urakami-20261127"],"oldBases":["v2-approved-c-20261128-cv3-94","v2-approved-c-20261206-recovery-v2-94","v2-approved-c-20261206-normal-soma-95","v2-approved-c-20261207-rights-recovery-95","v2-approved-c-20261209-shigisan-red-95","v2-approved-c-20261210-usui-geo-95"],"newRule":{"requiredHistoryCount":21,"requiredPlaceHistoryCount":11,"historyIdsSHA256":"1e4fc8d1d0e61f6f59f054dc0deca58315b251e97fad98f93659a8c18e933acb"},"version":"v2-approved-c-20261212-source-ito51-96"}]);
  function currentStoryRule(index,personId,sha256){
    if(!index||typeof sha256!=='function')return null;
    const story=index.people.get(personId)?.story,rule=story?.unlock;
    if(!rule)return null;
    const histories=[...index.histories.values()].filter(h=>h.personId===personId),ids=histories.map(h=>h.historyId).sort();
    if(histories.length!==rule.requiredHistoryCount||histories.filter(h=>h.kind==='place').length!==rule.requiredPlaceHistoryCount||sha256(ids.join('\n'))!==rule.historyIdsSHA256)return null;
    return {story,rule,histories,ids};
  }
  function migrationFor(index,personId,sha256){
    const live=currentStoryRule(index,personId,sha256);if(!live)return null;
    return STORY_MIGRATIONS.find(m=>m.personId===personId&&(index.version===m.version||((index.version===KONO_RELATED_VERSION||(index.version===NEXT||index.version===release101))&&m.version===FINAL51_VERSION))&&live.story.approval?.sheetRow===m.storyApprovalRow&&live.story.approval.sha256===m.storySHA256&&JSON.stringify(live.rule)===JSON.stringify(m.newRule)&&m.oldIds.length===m.oldRule.requiredHistoryCount&&new Set(m.oldIds).size===m.oldIds.length&&m.oldPlaces.length===m.oldRule.requiredPlaceHistoryCount&&sha256(m.oldIds.join('\n'))===m.oldRule.historyIdsSHA256&&m.oldIds.every(id=>live.ids.includes(id))&&m.oldPlaces.every(id=>index.histories.get(id)?.kind==='place'))||null;
  }
  function validLegacyReceipt(m,receipt,cards){
    return !!(m&&plain(receipt)&&receipt.schema==='SENGOKU-STORY-LEGACY-v1'&&receipt.personId===m.personId&&receipt.historyIdsSHA256===m.oldRule.historyIdsSHA256&&plain(receipt.bases)&&Object.keys(receipt.bases).length===m.oldIds.length&&m.oldIds.every(id=>own(cards||{},id)&&own(receipt.bases,id)&&m.oldBases.includes(receipt.bases[id])));
  }
  function resolveStoryUnlocks(index,cards,cardSources,receipts,sha256){
    const out={};
    for(const r of STORY_MIGRATIONS){
      const m=migrationFor(index,r.personId,sha256);if(!m||!m.oldIds.every(id=>own(cards||{},id)))continue;
      const old=(receipts||[]).map(s=>s?.[m.personId]).find(v=>validLegacyReceipt(m,v,cards));
      if(old){out[m.personId]={schema:old.schema,personId:m.personId,historyIdsSHA256:m.oldRule.historyIdsSHA256,bases:Object.fromEntries(m.oldIds.map(id=>[id,old.bases[id]]))};continue;}
      const bases={};for(const id of m.oldIds){const basis=[cards,...(cardSources||[])].map(s=>s?.[id]?.basis).find(b=>m.oldBases.includes(b));if(basis)bases[id]=basis;}
      const receipt={schema:'SENGOKU-STORY-LEGACY-v1',personId:m.personId,historyIdsSHA256:m.oldRule.historyIdsSHA256,bases};
      if(validLegacyReceipt(m,receipt,cards))out[m.personId]=receipt;
    }
    return out;
  }
  function canUnlockStory(index,personId,found,sha256,receipts){
    const live=currentStoryRule(index,personId,sha256);if(!live||!found)return false;
    if(live.histories.every(h=>own(found,h.historyId)))return true;
    const m=migrationFor(index,personId,sha256);if(!m)return false;
    const proof=resolveStoryUnlocks(index,found,[],[receipts],sha256)[personId];
    return validLegacyReceipt(m,proof,found);
  }

  // Color communicates published access conditions, never discovery or card ownership.
  function pinPresentation(status){
    const config={
      green:{label:'通常見学可能',symbol:'○',fill:'#21864e',stroke:'#125c35'},
      yellow:{label:'注意あり',symbol:'△',fill:'#edb42d',stroke:'#77510c'},
      red:{label:'危険・立入制限あり',symbol:'×',fill:'#ca3a3a',stroke:'#7f1d1d'}
    };
    const selected=config[status];
    check(!!selected,'未確認の立入区分はピンに表示できません');
    return {...selected,colorName:{green:'緑',yellow:'黄',red:'赤'}[status]};
  }
  function pinDetails(site){
    check(plain(site)&&site.publicPin===true&&plain(site.pinReview),'未承認の公開ピンです');
    const p=site.pinReview;
    return {
      name:site.name,municipality:p.municipality,
      positionKind:p.locationKind,checkedAt:p.checkedAt,
      access:pinPresentation(p.accessStatus),restriction:p.restriction,
      officialInfoUrl:p.officialInfoUrl,
      guidance:'立入状況は変わる場合があります。現地の案内に従ってください。',
      noRouting:p.accessStatus==='red'
    };
  }
  return {SCHEMA,SOURCE,PEOPLE,normalizeCodes,municipalityFromKey,visitedCodes,earnedMunicipalities,validate,award,acquired,acquiredSiteIds,withRelatedSitePresentation,relatedSites,collectedRelatedSites,acquiredPinSiteIds,canUnlockStory,resolveStoryUnlocks,pinPresentation,pinDetails};
});