# GEO-METHOD-TRIAL-20261204-v1 評価（12月4日）
研究のみ。固定8件は以前の公開戦国カタログのピンなし史跡から選択した非無作為標本。現行③を読み戻した結果4件は座標あり（302,366,371,427）、4件は未設定（319,326,540,595）。旧公開状態・現行の審査状況・座標の有無を区別する。正式判定・⑥・本番・現行調査ロットは変更しない。
## 実行証跡
- 47340060831: results.json (CSV2件、地番ポリゴン1件、町域加重中心1件)
- 47340685621: address-results.json / vector-results.json (Geolonia8件、国土地理院注記8件、道路中心線1件)
- CSV: 1/2で当該文化財の座標あり。宮崎市177件から正式名称・市町・所在地一致、CC BY 4.0。現行③座標とは異なる別候補。高山市774件の江馬輝盛の墓は正式レコードに座標なし。
- 地番: 高山市2025年変換済公共座標の54585地物から「八日町」かつ「660」の完全一致0件。2026年版等や任意座標地図をすべて検索したわけではない。データ取得成功と座標取得成功を区別。
- Geolonia: 8/8数値、1/8（本妙寺）の番地レベル8、7/8町域レベル3。江馬輝盛の墓の660は点レベル3に退行、旧妙覚寺の町域や神流川古戦場は対象物の座標とみなさない。本妙寺の既存候補との差は約0.4m、浄池廟の実体位置とは限らない。
- CODH個別地点: 新規にウェブ原典確認できた3件（浅瀬石城跡・本妙寺・栗橋城跡）、大光寺は既存正本に参照値あり、原典の再取得失敗。栗橋城跡は座標未設定案件の候補だが私有地・公開情報点の独立確認が残る。データセットCC BY 4.0 (doi:10.20676/00000456)。8件の完全検索・不掲載判定ではない。
- 写真: 本妙寺の撮影点2点（Commonsの夜景2013年、参道2008年）を確認、距離約397.7m。撮影位置は霊廟の位置ではなく、平均・三角測量による対象座標確定は不可（必要方向未確認）。公開写真そのもののライセンスと構造化データを区別。
- 町域代表点: 旧妙覚寺の上・下妙覚寺町の面積加重中心（CODH 町丁・字等別境界データセット doi:10.20676/00000450）を計算、2町中心点間約117.6m。国土地理院の道路中心線86地物を取得し、加重中心の最近傍道路への距離1.24m、市区町村道等。歴史資料にある衣棚通との対応・旧寺域・公開安全な情報点を確認する必要がある。道路上への自動ピンは禁止。神流川古戦場について上里町指定所在地大字毘沙吐の町域約1.092平方km、同面積円の半径約590m。町域全体は古戦場指定範囲と同一ではない。
- 国土地理院実験注記タイル: 7/8取得、1/8名称一致（本妙寺）。一タイル(z15)限定で不掲載とは断定しない。1件404。
## 判断
同一8件の全手法を同条件で比較した試験ではない。未実施・取得失敗と真の不成立を区別。候補の取得は確認できたが、独立審査・利用条件の最終確認・安全確認・⑥承認は未実施。現行座標未設定4件を今回だけで正式解消した数は0。自治体文化財CSVを有力な追加経路とし、CODH等の個別地点との照合を優先する暫定判断。広域史跡・移転旧地には公開範囲と公的地物を組み合わせた代表点方式を検証する価値がある。住所変換の数値取得率のみで採用手法を決めない。大規模採用の順位確定は同じ母集団での追加比較後。 
## 出典
- 宮崎市文化財一覧 https://data.bodik.jp/dataset/452017_bunkazai/resource/04ef0f13-746d-4b69-8924-a9968aad5ffa
- 宮崎市指定史跡 https://www.city.miyazaki.miyazaki.jp/culture/art/2162.html
- 高山市文化財一覧 https://gifu-opendata.pref.gifu.lg.jp/dataset/c212032-008
- 高山市史跡名勝 https://www.city.takayama.lg.jp/kurashi/1000021/1000119/1000847/1000954/1004126.html
- 登記所備付地図変換 https://www.geospatial.jp/ckan/dataset/aigid-moj-21203
- CODH個別地点 https://geoshape.ex.nii.ac.jp/nrct-poi/resource/02/020000143700.html ; https://geoshape.ex.nii.ac.jp/nrct-poi/resource/44/440000180700.html ; https://geoshape.ex.nii.ac.jp/nrct-poi/resource/08/080000383600.html
- CODH町域 https://geoshape.ex.nii.ac.jp/ka/resource/26/26104003012.html ; https://geoshape.ex.nii.ac.jp/ka/resource/26/26104003013.html ; https://geoshape.ex.nii.ac.jp/ka/resource/11/113850160.html
- 上里町指定文化財 https://www.town.kamisato.saitama.jp/1324.htm
- Wikimedia Commons https://commons.wikimedia.org/wiki/File:Honmyō-ji_Temple_night_Kumamoto.jpg ; https://commons.wikimedia.org/wiki/File:Stairway_at_Honmyouji-temple.jpg
- 国土地理院 https://github.com/gsi-cyberjapan/vector-tile-experiment ; https://github.com/gsi-cyberjapan/experimental_rdcl
