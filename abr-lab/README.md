# 日本見風録 ABR調査支援検証（本番とは別）
検証専用ブランチ。mainへのマージ禁止。本番コード・Pages・正本・既得履歴とは無関係。
ABR v3.0.52 / abrdb v3.0.29 を公式リリースのコミット 8215e09e805713f97f65604a8acd9e6dbf5d0bf5 に固定。東京都の住居表示（地番は対象外）で実データを取り込み、位置参照点の候補だけを取得する。住所一致と座標一致の階層は別。史跡の実位置、入口、墓石、立入可否を保証しない。
データ出典：デジタル庁 https://www.digital.go.jp/policies/base_registry_address
利用規約：https://www.digital.go.jp/policies/base_registry_address_tos （PDL1.0、個別規約優先。地番は別途確認）
入力は abr-lab/requests/<一意ID>.json。公表施設の公表住所のみ。個人宅・非公開地点は禁止。公開ソースのURL・確認者・史跡IDを記録。依頼は不変とし修正は別ID。既処理IDは再利用しない。結果は abr-lab/results/<ID>.json。失敗・未一致・複数候補を明記。最新ブランチの未処理全件を走査し、同一実行内同一住所は再利用。GitHub Actions同時実行を直列化。push競合はrebase後に再試行し、衝突時は停止。失敗時の再実行は新規依頼または失敗ジョブ再実行。課金なしの標準Linux runnerを使用、永続キャッシュや大容量成果物は保存しない。データ容量と取得日時はmetrics、実行時間はActionsログ。全国対応・キャッシュ再利用・測地系・規約個別確認は本検証後の採用条件。結果の独立審査・本人承認・公開QAは従前どおり。
