# GEO residual tasks｜OSM alternative acquisition & ODbL preflight (2026-12-05 JST)
統括共通基盤・研究ブランチ限定。ゲーム方針④87〜91およびGEO-OPS-20261205-v1の採用保留を維持。main、正本、公開、担当、既承認、ユーザー獲得履歴を変更していない。

## 1. 実取得
以前の接続障害を別公開取得元で再試験。Private.coffeeの公開Overpass（https://overpass.private.coffee/api/interpreter、利用条件 https://overpass.private.coffee/ ）へ3公開文化史跡限定の逐次POST。全国一括取得・公共Nominatimは利用しない。各1回、半径500〜1000m、名称/別称5タグ、20地物上限、geomで点/面を検査。GitHub Actions 47461540054 success、alternative-results.json blob d1291b2408b04e5cbb01340858edc2f43cd9c811。読戻し完了。
|対象|HTTP|結果|OSMデータ時刻|
|---|---:|---|---|
|徳川慶喜の墓|200|墓所way 778183077、ポリゴン内代表点、住所参照点と21.8m|2026-06-01T08:52:28Z|
|運正寺|200|限定検索の返却0|2026-07-24T11:04:51Z|
|岐阜関ケ原古戦場記念館|200|限定検索の返却0|2026-07-24T11:04:51Z|
接続成功3/3、研究候補1/3。0件を全OSM不掲載としない。APIの返却ベース時刻が古く検索ごとに異なるため、実際の最新データ・対象位置/公開安全性・元来歴を別途確認。検索アンカーは探索用で真の測量値ではない。関係の複雑なrelationの完全性は未検証。今回成立したのはwayであり、代表点は丸確定でなく概略候補。公開済み墓所でも独立審査・版別本人承認を省略しない。
APIは商用利用も明示される一方、節度ある利用・個人情報を含めない等の条件あり。研究対象は歴史文化・観光ゲームの公開地点のみ。全国の自動大量調査はこのAPIに依存せず、必要時は許可された地域抽出をオフライン処理。Geofabrik地方抽出の今回再取得は未実施。https://download.geofabrik.de/asia/japan/

## 2. ODbL分離・公開前チェック試作
ODbL-1.0のOSM由来研究データを別層へ生成。geo-support/osm-validation/odbl-research-layer.json（blob adcb7670e9dbdee6d40ea4ee6eb9c7ab69fd0879）。1レコード、地物ID/名称/座標/点種別/元URL/スナップショット/応答ハッシュ。許可フィールド限定、ゲーム本文・ユーザー履歴・ゲームID・編集者情報を出力しない。研究層を本番入力にしない。
odbl_preflight.py、Actions 47461754145 success。14/14単体試験合格、odbl-preflight-report.json blob ed3b49e46c9e6c947f9ef1754fd5eba25dd44492、読戻し確認。承認済み候補混入、異ライセンス、時刻欠落、無効点、元URL不一致、bounding center、重複競合、失敗応答の候補混入、版不一致、配信前条件不足を検出。仮の全条件合格でも can_publish=false。実際の本番ビルドへの組込みは未実施。
実データによるpreflightは7項目未通過：研究データの直接runtime利用不可、継承範囲未確定、混在座標の権利適合未確認、独立コンテンツ境界未確認、機械可読公開DBのQA未確認、PC/iPhone帰属表示未確認、版別審査/本人承認未確認。新規正式採用・公開0。

## 3. ODbL条件と今後の設計
OSMF Geocoding guidelineは限定的な抽出を条件付きで扱うが、全国継続収集を無条件に非実質的と判定しない。Horizontal Layers/Collective Databaseのガイドライン上、同じfeature typeの補完や相互参照がある場合は別ファイルにしても自動で独立とならない。OSM由来の研究層をODbLとすることと、最終配信DB全体の共有範囲決定は別。
- OSM由来値・更新履歴を明示し、必要な派生データの機械可読提供、ODbLリンク、地図上の「© OpenStreetMap contributors」＋copyrightリンクの視認性、旧地理院出典を保持する。
- 混合配信設計の継承範囲と第三者座標の再許諾条件を照合。非OSM座標/本文等を勝手にODbLへ再ライセンスしない。全国の抽出規模・系統性を管理し、混合範囲が未確定なら採用保留。必要な場合は適切なライセンス確認・裁定を経る。
- 次は実際のゲームの公開地理データの構成・結合方式を調査し、ODbLの適用範囲を決定できる設計を作る。共通UIに出典表示の隔離試験を追加し、承認済み版のみC/γ統合・PC/iPhone QA。実際の個別位置承認、本番統合、法的適合性の最終判断は未完。
公式根拠: https://www.openstreetmap.org/copyright 、https://osmfoundation.org/wiki/Licence/Attribution_Guidelines 、https://osmfoundation.org/wiki/Licence/Community_Guidelines/Geocoding_-_Guideline 、https://osmfoundation.org/wiki/Licence/Community_Guidelines/Collective_Database_Guideline_Guideline 、https://osmfoundation.org/wiki/Licence/Licence_and_Legal_FAQ/Community_Guidelines/Horizontal_Map_Layers_-_Guideline
公式ABR直接取得403は今回未対応。三角ピンは旧隔離試作を再利用予定で本番統合未実施。
