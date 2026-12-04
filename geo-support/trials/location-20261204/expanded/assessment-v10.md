# GEO-METHOD-TRIAL-20261204-v10：公開案内地点・散策地図・自治体GIS
研究限定。v9の公開案内地点グループ7件（326,351,484,556,558,574,594）。現行A/B工程、正本、⑥、main、本番を変更しない。
## 公的・地域資料の照合
- 326 神流川古戦場：埼玉県公式「本庄宿の再発見 vol.10」は上里町側堤防の説明板と新町側の碑を区別。上里町サイクルマップにも当該項目あり。ただし町の地図情報システム利用条件3は営利利用禁止。商用利用を視野に入れる本研究ではそのGISから座標の抽出・転用をしない。県資料の公開説明板の位置根拠を別の適法な取得経路へつなぐ。https://www.pref.saitama.lg.jp/b0111/midokoro-nakasendou10.html / https://www.town.kamisato.saitama.jp/5781.htm / https://www.sonicweb-asp.jp/kamisato/feature?featureclass=1961%28th_29%29&layers=1961%28th_29%29&theme=th_29
- 351 江上・八院合戦：大川市歴史文化資料PDF37頁は三太夫地蔵尊と古戦場の関係を記載。私有農地への接近・公開安全性未確認につき数値・案内点採用なし。https://www.city.okawa.lg.jp/s065/010/010/020/zenbun.pdf
- 484 河原辺合戦：山梨県「山梨城マップ」No.75大坪古戦場跡（富士見1丁目）。NPO掲載散策コースでも個別項目あり。地図・第三者座標の利用条件と碑の位置対応が未確定。https://www.pref.yamanashi.jp/documents/99115/yamanashishiromapura1-5.pdf / https://moshicom.com/course/4726
- 556 唐松野古戦場：大仙市の指定文化財一覧・唐松城跡と公開施設を確認。A班の既存依頼GEO-SENGOKU-A-RECHECK-556-V1-20261204の結果ファイルを読戻し、研究用住所参照点、住所一致8、座標元階層8、自治体05212、元DB照合済、approved=false、測地系個別確認待ちを確認（新規候補に加算しない）。https://www.city.daisen.lg.jp/archive/contents-1415 / https://www.city.daisen.lg.jp/archive/contents-7384 / https://github.com/kengo-alfa01/walked/blob/research/abr-geocoder-poc-20261203/geo-support/results/GEO-SENGOKU-A-RECHECK-556-V1-20261204.json
- 558 中富川古戦場：「勝瑞周辺の史跡・みどころ」No.14で合戦場と犬伏左近墓所の関係を確認。墓を実戦地点とは認定しない。https://aizumi-shouzui.sakura.ne.jp/iseki/pdf/aizumi-shuuhen.pdf
- 574 十河氏墓所：十河コミュニティセンターの十河歴史マップNo.19とNo.20は墓所と城址を区別。高松市教育委員会探訪資料も確認。既存墓所ID、見学条件・自治体獲得を維持。https://www.sogo-community.com/history/ / https://www.city.takamatsu.kagawa.jp/kurashi/kosodate/bunka/bunkazai/furusato/kako.files/h2605furutan.pdf
- 594 八日町合戦：岐阜県公式観光資料は江馬輝盛墓と十三士之碑を区別。碑固有の適法な座標、公開安全性が未確認。https://www.kankou-gifu.jp/blog/detail_458.html
## 実測
GitHub Actions 47361601131 success、public-guide-v10-results.json blob c660280a3ba5c14b506e4535144857379f51dbb3。公開PDF6/6取得・解析成功、190頁。PDFの /LGIDict と /VP・/Measureの地理参照情報は0ファイル。対象語のテキスト一致5ファイル。山梨城マップの文字抽出一致なし（公開検索本文ではNo.75確認済み、図版スクリーン取得失敗）。他PDFも画像スクリーン失敗または未取得、画像上の座標推定未実施。地理参照メタデータがないことは地図情報がないことを意味しない。
高松市のオープンデータ4/4 GeoJSON取得解析成功。墓地29、観光52、歴史民俗施設6、文化財185＝272レコード。日本の緯経度範囲に入るPointは計142（29+52+6+55）。十河氏墓所名一致0。別の十河城跡1件（有効数値座標なし）は転用しない。高松市の公式公開基盤は営利・非営利利用可能と明示（個別条件確認）。https://opendata.takamatsu-fact.com/about/ / https://github.com/takamatsu-city/opendata
## 次の有力経路・制約
秋田県遺跡地図の公式ガイドは市町村別KMLを保存・再利用用に公開している（大仙市 ruins_data_10.kml）。ただし県の2026-11-20付告知はシステム利用一時停止、再開未定。リンク取得に失敗したため追加の大量取得・回避操作をしない。公開再開後、個別ライセンス・元版・城域との位置対応を確認する価値がある。https://common3.pref.akita.lg.jp/heritage-map/guide/index1.html / https://www.pref.akita.lg.jp/pages/archive/100806
今回新規数値座標候補0、既存A結果読戻し1、正式採用0、公開0。一般の公開散策PDF・GISは位置同定の根拠に有用だが、直接再利用可能な数値データとは別。今後は地理参照済み自治体遺跡ポリゴン・KML・SHP等の公開原データがある県を対象に、対象史跡IDと照合する有限試験へ移す。既出地番や同一PDFの探索を反復しない。
