# 座標の根拠・精度・データ利用条件（検証メモ、正式採用前）
## Jageocoder
提供元: https://jageocoder.info-proto.com/license （2026-04-17版）
辞書: https://www.info-proto.com/static/jageocoder/latest/ 全国住居表示・地番版。同梱READMEのSHA-256を固定し、出典表示を結果に付す。商用/非商用を問わず条件付き利用可。複製時はREADMEを同じ場所に維持。測量法に基づく国土地理院長承認（使用）R 8JHs 42。デモAPIに依存せずローカル辞書で照合。
- 行政区域名/代表点: ROIS-DS歴史的行政区域データセットβ版地名辞書2022年度版、CC BY4.0。行政中心点を史跡座標に代用しない。
- 大字・町丁目・街区: 国交省 令和6年位置参照情報、専用利用約款。代表点であり史跡・住居入口の実測点ではない。https://nlftp.mlit.go.jp/isj/
- Geolonia: v0.6.6、CC BY4.0、町丁目の位置参照。上流資料を共有するためABR等との座標一致は独立測量とはみなさない。
- 住居表示: 国土地理院2026-03-26更新版。国土地理院の現行名称JGD2024はJGD2011の水平座標値を引き継ぐ。https://www.gsi.go.jp/kihonjohochousa/jukyo_jusho.html ／ https://www.gsi.go.jp/sokuchikijun/datum-main.html
- ABR: 2025-08-09更新の町字/住居表示/位置参照等、2026-04-01取得と記載。https://www.digital.go.jp/policies/base_registry_address_tos/ 個別レコードの測地系は元仕様/rep_srid等で照合。
- 地番: 法務省登記所備付地図データをデジタル庁が加工した地番/位置参照拡張、2026-04-01取得と記載。個別追加規約 https://www.geospatial.jp/ckan/dataset/houmusyouchizu-riyoukiyaku 。地番点は史跡実位置を保証しない。公式ABR issue #256 の地番座標誤り報告にも注意: https://github.com/digital-go-jp/abr-geocoder/issues/256
- 住所辞書内のpriorityとdataset情報を実測で取得。レベルは住所要素階層であって実測誤差ではない。Jageocoderの一時補完機能を避けるため require_coordinates=False と元レコードの座標照合を追加。元座標レベルと実位置精度を別列で管理。座標源が同じでも実際の史跡と対応するか別資料で確認。
- 参考: WGS84とITRFの関係 https://www.gsi.go.jp/LAW/G2000-g2000faq-1.htm 。日本測地系旧系との混同は不可。JGD2024＝自動的に全Jageocoder出力がWGS84であるとみなさず、元資料とデータ変換を確認。個別地番の精度・出典の確定は残る。
## OSM
OSMFのGeocoding guideline: https://osmfoundation.org/wiki/Licence/Community_Guidelines/Geocoding_-_Guideline 
個別の限定的検索結果の保存には条件付きの取り扱いがあるが、市規模以上で特定地物を網羅する体系的集約や実質的な抽出は別。全国史跡プロジェクトで一律に非実質的抽出と断定しない。
設計案: OSM由来の座標・地物ID・取得日時/版・位置種別を追跡可能にし、独自記事・訪問履歴・人物等を無断でODbL化しない。必要なら独立したOSM由来データ層のODbL公開と出典表示を行う。別ファイルにしただけで独立性が自動保証されないため、データ構成・結合・公開範囲・混合の妥当性を確認してから採用。表示に © OpenStreetMap contributors、https://www.openstreetmap.org/copyright とライセンス情報を明記（https://osmfoundation.org/wiki/Licence/Attribution_Guidelines）。既存の地理院地図表示の出典は保全。
OSMF Collective Database guideline https://osmfoundation.org/wiki/Licence/Community_Guidelines/Collective_Database_Guideline_Guideline
Nominatim公共サービスの体系的なPOI収集・大量検索は禁止（https://operations.osmfoundation.org/policies/nominatim/）。公式データ配布・許される検索方法を使い、公開個別地物を対象に版・同一性を確認。非公表住宅・危険区画の位置を抽出しない。
## UI
本番 index.html の refreshSengokuPins は現在 L.circleMarker。既存の白ハロー・安全色・黒/白縁・クリック/ボトムシートを保持し、承認済み precision=approximate のみ角丸三角を使う仕様。未確認精度の既存座標の一括丸分類・未承認座標配信は不可。形状を変えても獲得判定は自治体のまま。C/γの変更ブランチと承認・本番QAが必要。本メモでは本番に手を加えない。

## 2026-12-03 追記：個別出典ID・測地系と位置種別
実機辞書の dataset 情報（run 47085161550）により、priority=3 は国交省街区レベル位置参照情報、priority=4 は国土地理院住居表示住所、priority=8 は国交省大字・町丁目レベル位置参照情報、priority=9 はABRと確認した。priorityだけで元資料内の個別点の精度や測地系を断定しない。
- 国交省の街区・大字町丁目位置参照情報は公式データ形式に世界測地系（JGD2000）との記載がある。2024年版の個別製品仕様・更新履歴・代表フラグも確認する。代表点であり史跡の実測座標ではない。https://nlftp.mlit.go.jp/isj/data.html ／ https://nlftp.mlit.go.jp/isj/dls/form/23.0a.html
- 国土地理院「住居表示住所」は基礎番号を表すフロンテージ中央付近の位置で、建築物そのものを識別しない。2025-07-31よりJGD2024表記。位置精度コード・基礎番号・更新年を原典に照合する。https://www.gsi.go.jp/kihonjohochousa/jukyo_jusho.html
- 国交省位置参照情報および国土地理院の元資料の水平座標とWeb地図WGS84の扱いは、対象年次・測地系・必要な変換を確認して決定する。座標小数桁で精度を断定しない。ABR・法務省地番は個別rep_srid等の確認が残る。
- OSMF公式 Geocoding Guideline では、限定的な座標等の個別結果を他データと併存させることが認められる条件がある。ただし市規模以上で特定種類の地物の全件又は実質的全部を体系的に集約する場合や汎用地理DBへの蓄積は別。日本見風録は特定人物・史跡に限定するが、全国の歴史地物を収集するため、無条件の非実質的抽出とは扱わない。必要に応じODbL由来層を公開できるように分離し、累積収集範囲・API規約・出典表示を管理する。https://osmfoundation.org/wiki/Licence/Community_Guidelines/Geocoding_-_Guideline
