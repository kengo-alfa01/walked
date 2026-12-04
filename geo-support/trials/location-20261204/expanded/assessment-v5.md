# GEO-METHOD-TRIAL-20261204-v5：BODIK WAPI・原データ追跡
研究限定。v2固定38史跡のうち当時座標未設定32を主対象、設定済6を対照とする。37自治体コード。現時点の正本・本番件数ではない。現行A/B、正本、⑥、main、本番に変更なし。
## 実測と解析修正
- 公式仕様: https://www.bodik.jp/project/bodik-api/bodik-api-manual/ および https://www.bodik.jp/project/bodik-api/bodik-api-info/ 。CKANからCC BY / CC BY-SA / CC0のデータを取り込む仕様。個別原典の版・権利は要確認。
- 初回 Actions 47348783537 success、bodik-v5-results.json blob 79e79eec13453aa3df1b067608a1b19964e99ee7。organization一覧は文化財204コード、観光152コード。37コード×2形式（5桁・検査数字付き6桁）×2分類×count/dataをHTTP取得したが、metadata.totalCount と resultsets.features を初回解析器が解釈できなかった。初回のレコード0集計は無効。元応答countは全74コード・分類組について取得し両コード形式一致。
- 修正版 Actions 47349386196 success、bodik-v5-recheck-results.json blob 65c8230930d0989652d5be618c7ab20a939a867a。初回の正しいcount再利用と、所在地コードの追加count/data検索。文化財41/41、観光39/39の照合完了、件数不明0。実データ解析と件数一致。提供元/所在地検索の取得数が一致、二重加算しない。
- 文化財の正数4コード：高山市898、久留米市193、大川市25、宮崎市177（対照）＝1293レコード。観光2コード：長浜市50、多良木町6＝56。固定32のうち正数の提供元コード/所在地コードに対応する史跡は文化財4、観光2、和集合6/32。37コードに対する結果であり全国の収録率ではない。行政区・所在地コード欠損・名称異表記・他カタログへの掲載は別途確認。
- 主対象の名称・所在地一致は江馬輝盛の墓1、座標あり0、関連地物座標あり0。観光は一致0。対照の天昌寺跡（島津家久・豊久公墓二基）1件もAPI座標なし。新規候補座標0、正式審査0、承認0、公開0。
## 原典追跡・重要な制約
Actions 47349680220 success、bodik-origin-check-v5-results.json blob e24c8339e27873e4ec21919ff268aea0744fb86b。
1. 宮崎市の島津家久・豊久公墓二基：APIと原CSVのresource_idが同じ04ef0f13-746d-4b69-8924-a9968aad5ffa。API featureはgeometryキーなし、緯経度プロパティなし。原CSVを再取得し既往試験とSHA256一致、緯度32.049977・経度131.431273を確認。原データ2023-02-15、CC BY 4.0。APIの座標欠落を原典不存在と判断してはならない（原因未特定、旧B座標・候補への正式採用は変更なし）。https://data.bodik.jp/dataset/452017_bunkazai
2. 高山市の江馬輝盛の墓：API resource_id 581e5b53-b179-4b46-bae0-27b1bd314fe1 はdata.bodik.jpでは404、odm.bodik.jpのresource_showでは200。原CSVは2022年版、座標空欄。公式原典では2025年版（2025-10-14更新）も公開され、v1の取得結果でも該当墓の座標なし。BODIKの当該レコードは最新原典に一致しない。https://gifu-opendata.pref.gifu.lg.jp/dataset/c212032-008 。BODIKの更新周期説明を個別最新版の保証にしない。
## 判断
BODIK WAPIは提供自治体・名称・resource_idの探索用に有効だが、座標の唯一の正本にはしない。APIの座標欠落でもresource_show→package_show→原ファイルと自治体公式最新版を確認。resource_idはBODIK ODCSにない場合ODMを確認。位置取得・権利・同一性・精度の個別確認を維持。
次回候補：デジタル庁「オープンデータ取組済自治体一覧」2026-06-30版（https://www.digital.go.jp/resources/data_local_governments）を起点に自治体公式公開先・都道府県カタログの発見を自動化する。BODIK非収録地域とAPI欠落・旧版を補完。固定32に適用し、実データ・原典・版の取得可否を計測。現時点でこの経路の実測は未実施。既存A/B成果を再利用し二重調査しない。
