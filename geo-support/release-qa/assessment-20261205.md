# GEO 残課題対応第2回｜OSM適用範囲の設計・出典表示QA（2026-12-05 JST）
研究ブランチ限定。正本・main・公開・個別承認・既得/訪問履歴は変更しない。GEO-OPS-20261205-v1および現行OSM採用保留を維持。

## 固定mainの監査
main 2ae4ece9678bda71635aaa960acd2b1ea127e5ecを開始・終了時に確認。同一コミット。
戦国カタログ sengoku/v2/approved-c-20261128-cv3-94.json、SHA256 cfac22daffecf53ab00cd866196f533e2e1bc4c72ee7d1d406bafb770a77c679。94人、594史跡、公開ピン556、ピンなし38。位置・本文・出典・承認は同一史跡レコードにある。556件全てpositionSourceIdsあり、個別attributionsは136件。OSM明示テキストは1件：大友氏館跡（sg2site-a-sorin-funai-residence-20261114、③419・⑥3599 v2）。approvedEはユーザー提供Plus Code復元値採用、OSMは独立照合のみ、OSM座標/図形転写なしと明記。文字列監査であって全個別原典への来歴監査ではない。明示的OSM採用を検出しなかったことをもって全件OSM非由来とは断定しない。
地域図鑑公開 catalog.json は20261102-line-c、458項目・467地域対応、項目座標欄0。新全国版v3の採用/公開件数ではない。現行地域図鑑のスキーマに座標を無断追加しない。

## 適用範囲の技術方針（公開ライセンス判断は別）
1. 既存史跡の採用元・本文・ユーザー履歴を一律にODbLへ変更しない。位置取得元、出典URL、地物ID/時点/取得ハッシュ、位置種別、承認行・版・SHAを別に追跡。OSM研究候補を公開用入力にしない。
2. 優先する検討経路は、独立した歴史調査によって選んだ個別史跡の限定的な位置検索（selective_lookup）。名称等と位置の最小限の結果、抽出の累積範囲・頻度・系統性を記録し、全施設/同種主要地物の網羅的抽出や汎用地理DB化をしない。小規模であることだけで免除を主張しない。Overpass面形状由来の代表点がgeocoding guidelineの条件を満たすかは個別に評価。条件未確認時は既存規定どおり照合のみ又は保留。
3. ODbL派生DBが必要な経路（derivative_db）は、派生対象の範囲と他情報源の適合性を確認し、配信対象DBの機械可読ファイル・ライセンス・出典・版/ハッシュを提供。ファイル分離だけで共有義務の免除を主張しない。実際の配信構成・累積抽出・権利を確認できるまでは採用保留。本文や非OSM座標・個人履歴の無断再ライセンス禁止。公開前に必要な権利確認、独立審査、本人の版別承認を行う。
根拠（確認日2026-12-05）: https://opendatacommons.org/licenses/odbl/1-0/ (§4.2〜4.6)、https://osmfoundation.org/wiki/Licence/Community_Guidelines/Geocoding_-_Guideline 、https://osmfoundation.org/wiki/Licence/Community_Guidelines/Collective_Database_Guideline_Guideline 、https://osmfoundation.org/wiki/Licence/Community_Guidelines/Substantial_-_Guideline 、https://osmfoundation.org/wiki/Attribution_Guidelines 。
本書は技術設計。適用法の最終判断、特定配信のライセンス適合性、法的免責を保証しない。

## 実装・QA
position-source-credit.js：既存Leaflet地図の帰属コントロールと史跡詳細シートにOSMクレジット、copyright/ODbL/元地物/データ時点、必要時の位置DBリンクを追加できる隔離アダプター。既存帰属を除去しない。選択フィルタ時の重複を防ぐ。現行版の承認行/版/ハッシュ、位置審査行・同一点、個別権利、B審査、出典と照合。未承認・不一致・研究層・出典欠落等を拒否する。宣言/ハッシュの形式一致だけで実際の法的判断や承認を作らない。C/γの正式ビルド検証で、検証済みの承認・出典データを入力する必要がある。
初回Actions 47467786022：19項目、PC/iPhone相当2試験成功。実データのpinApprovalにはbReviewフィールドがないという構造差を発見し、現在のlocationReviewed/rightsReviewed/bStatus、pinApproval.quality/sourceMatch/kind/sourceId/rightsと照合するよう修正。
修正版コミット82a6937e5df9676d7d63eeb15cf68c2a10d6e564、Actions 47468109398 success、credit-qa-report.json blob 386c6483bd17f332078cb347d144417109134acc。保存読戻し済。単体23/23合格、Chromium desktop・WebKit iPhone相当2/2合格。既存Leaflet/SengokuV2/ピン詳細シート/角丸三角試作を用いた合成7ピン、表示クレジット、出典リンク、フィルタと重複、三角の概略注意・赤の安全表示を検査。位置DBリンクの表示を検証したが、実配信用のDB作成・配信・ダウンロード検証ではない。架空の承認・地物参照はテスト限定。既存本番データの変更なし。実ゲームindex.htmlへの接続・正式ビルドの承認ゲート・実機回帰QAは未実施。
 
## 残課題
- OSM取得：前回3/3応答、1件候補取得。古いスナップショット、個別来歴・現況確認を残す。
- ODbL適用範囲：技術経路と保留条件を整理。実際の抽出・配信形態の適合性は未確定。正本の採用保留を維持。
- 出典表示・版照合：隔離試作23+2合格。本番統合・真正な承認との照合、実DB配信QAは未完。
- 三角ピン：既存隔離試作を今回も利用、戦国の実ゲームへの統合と回帰QAは未完。
- ABR：デジタル庁2026-12-01更新の案内では町字より下位は試験公開、2027年1月下旬システム更改・町字CSV変更予定。現在の公式GitHub READMEはGo系abrdb/abrg・PostgreSQL/DuckDBを用いる手順を提示。直接取得403の再試験や新版導入は今回未実施。次の有限試験は現行公式取得手順・小範囲の公開データで実施し、Jageocoderの既存運用を破壊しない。 https://www.digital.go.jp/policies/base_registry_address 、https://github.com/digital-go-jp/abr-geocoder 。
