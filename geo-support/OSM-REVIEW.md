# OSM取得・利用設計（GEO-20261203-v1、正式採用前）
## 公式ガイドラインと設計判断
確認日 2026-12-03。
- OSMF Geocoding Guideline: https://osmfoundation.org/wiki/Licence/Community_Guidelines/Geocoding_-_Guideline
  個別の住所/POI検索から得る名称・住所・緯度経度の限定的な結果は、条件を満たせば他データとの併存が可能。ただし全体または実質的な部分の抽出、都市規模以上で同種の主要地物を網羅する体系的な集約、汎用地理DBの構築は別。全国史跡の継続収集を一律に非実質的抽出と扱わない。
- OSMF Collective Database Guideline: https://osmfoundation.org/wiki/Licence/Community_Guidelines/Collective_Database_Guideline_Guideline
  OSMと非OSMのDBの独立性は実態で判断する。JSONを別ファイルにしただけで共有条件を免除できるとはみなさない。
- Attribution Guidelines: https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
  OSM由来の採用点を使用する地図に「© OpenStreetMap contributors」と https://www.openstreetmap.org/copyright へのリンクを分かりやすく表示。既存の国土地理院などの地図出典は保持。史跡詳細には対象地点の出典・取得時の版・位置種別を表示。
- OSMF Editing API: https://operations.osmfoundation.org/policies/api/
  編集用APIを研究・読み取り基盤の恒常的な取得手段にしない。個別地物の人による閲覧、読み取り用Overpassまたはダウンロードされた地域抽出データを用いる。
- Public Nominatim: https://operations.osmfoundation.org/policies/nominatim/
  一括・体系的POI収集を公共Nominatimに行わせない。個別検索でも規約・頻度・同定・キャッシュ・プライバシー条件を確認する。自動全国再点検は許可された地域抽出データ等で行う。
- ODbL 1.0: https://opendatacommons.org/licenses/odbl/1-0/
  OSMの実質的な抽出や派生DBの公開が必要になった場合、対象範囲と派生層の公開条件を定める。歴史本文・出典本文・ユーザー獲得履歴を無断でODbLへ変更しない。独立性を確認できない混合設計は採用前に裁定する。
## 取得・審査
1. 国・自治体・管理者の個別地点を先に確認。OSMは史跡名/別称で該当地物を探し、実在する石碑・墓・建造物等に対応するか確認。広域敷地と個別地物を区別する。
2. OSMデータ取得は対象地物の同定に必要な範囲に限定し、必要に応じ地方別のODbL配布抽出データを一時的に使う。背景地図の画像やタイルから座標を復元しない。非公表個人住所等を外部照会・登録しない。
3. 探索証跡は site_id/版、取得元、地物種別 node/way/relation、OSM ID、取得データの版またはスナップショット時刻、名称、位置種別、同一性根拠、利用条件、取得方法を記録。必要以上の地物タグ・形状・編集者情報は公開用のゲームデータに取り込まない。
4. nodeの座標でも実史跡との同一性・位置対応を独立照合。way/relationの中心や面内代表点は実測個別点と区別し概略位置候補。取得点が面外の場合もあるため単純な境界中心・頂点平均を自動採用しない。根拠がない点は非採用。
5. OSM候補の累積範囲・対象カテゴリ・取得方式・出典表示と、必要なODbL派生データ公開範囲を管理。採用可否とライセンス適用範囲は管理/B/βが判断。独立審査・本人承認・本番QAを維持。
## 実装準備
- 住所変換キューとは別のOSM候補データ層を設ける案。非OSM由来の座標や史実本文へ無断で上書き・平均化しない。最終の版別公開データはB/β判定後にC/γが生成する。
- ゲームの背景地図は従来の地理院タイルを維持し、OSM採用点を表示する際に適切な出典リンクを追加する。OSM地図タイルへの変更は不要。
- 公開QAはODbL適用範囲・出典リンクの視認性（iPhone/PC）・承認版・位置精度区分・既得保持を検査する。
## 現状
公式規約確認と設計案まで。OSM個別地物の実取得・派生DB判定・本番出典実装・公開QAは未完。公式OSM地物ページの直接取得は今回の取得環境では未達。旧正本のODbL採用保留を解除しない。
## 2026-12-03 実取得試験結果
- 3つの公表史跡を限定検索するOverpass試験 47089699830: 3/3接続失敗（URLError [Errno 101] Network is unreachable）。HTTP応答に到達していない。地物なしとは判定しない。
- Geofabrik公開地域抽出の関東・中部を取得し、同3件をローカル検索する試験 47090055930: 2地域とも接続失敗（同エラー）。候補0は未取得であり、OSM登録なしではない。
- 証跡: geo-support/osm-candidates/summary.json、geo-support/osm-extract-results/summary.json。未取得を採用・ピンなし確定としない。繰り返し同じ接続先への負荷をかけず、取得経路の調査・公式許可された別配布/個別取得に進む。ODbLの採用保留は維持。
