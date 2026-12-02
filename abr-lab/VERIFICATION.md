# 実測検証報告／2026-12-03（研究限定・正式採用未承認）

## 実測
- 実データ取込 run [46992203903](https://github.com/kengo-alfa01/walked/actions/runs/46992203903)：公式 v3.0.52 のビルド85.17秒、DB初期化5.31秒、公式配布元 mt_pref_all.csv.zip のHTTP403で取込失敗（15.23秒）。4件とも infrastructure_failure、座標空欄。結果のコミット・読戻し成功。失敗JSONの data_import_date_utc は試行日であって取込成功日ではない。
- 公式同梱データ run [46992945143](https://github.com/kengo-alfa01/walked/actions/runs/46992945143)：成功。公式タグ3.0.52 / 8215e09e805713f97f65604a8acd9e6dbf5d0bf5。Tokyo basic テストDB 2,371,584 bytes、SHA-256 aac36e0ebc03ccbd56eeaf0278343060b1d56a4ca016de96a9630efbb4f465aa。コンテナ構築・起動56.21秒、run全体約86秒。最新版全国データではない。
- 徳川慶喜墓の公式住所（https://t-navi.city.taito.lg.jp/spot/1282）: 東京都台東区谷中7-2 → 谷中7丁目、35.725193 / 139.771225、match_level / coordinates_level とも machiaza_detail、未一致 ["2"]。照合時間6.3ms。これは町丁目代表点、墓石・入口・見学点ではない。テスト結果の使用・配信禁止。
- 同一住所の重複依頼は独立ID2件・同一照合1回、追加文字列は未一致 ["2","架空検証文字列"]、架空入力は都道府県級しか一致せず緯度経度空欄。計4件・API呼び出し3回。GitHubから全結果を読戻した。
- 全国DCATメタデータ取得成功（9,345 dataset）。対象ZIPの byteSize が全件欠落。住居表示4カテゴリ×47配布、地番文字1,887、地番位置1,849（配布件数、データ行数・容量ではない）。全国実データ容量・構築時間・永続キャッシュの実測は未達。公式403の原因・公式代替配布経路は未確定。アクセス制限を迂回しない。
- 本番main: 2ae4ece9678bda71635aaa960acd2b1ea127e5ec（検証前後一致）。本番変更・正本座標変更・承認・ゲーム方針v2の正式採用反映なし。

## 運用案（実データ検証合格後に適用）
依頼ごとに不変ID/公開住所/史跡ID/出典/担当/版を1 JSONに記録。非公表住所禁止。push起動、同一branchの実行直列化、最新HEADの全未処理走査、依頼SHA・結果ID照合、再実行可能な失敗状態。GitHub concurrencyはFIFO保証ではないためイベント1件だけに依存しない。実行中の別依頼・競合・強制終了・再処理の多重試験は未実施。改変は別ID、同住所は同版・同地域・同カテゴリのときのみ再利用。失敗を成功にしない。利用条件、データ各ZIPの last_modified とURL、SHA、元CSVの rep_srid、データ版と処理版を保存する。出力座標の測地系は元データ確認後のみ確定。地番には別途規約あり。データの全国一括展開を前提にせず都道府県単位に分け、標準Linux runnerの無償利用を維持。キャッシュの上限・共有使用量・保持期間・ライセンスを確認してから版固定のDuckDBだけをキャッシュ（DB原本を公開repoへコミットしない）。住所一致＝史跡位置合格ではない。B/βの独立審査、⑥本人承認、C/γの本番QAを維持。

## PCでのCSV一括変換（代替、未実行）
日本国内PCから公式配布にアクセス可能な場合、公式 v3.0.52 をローカルで使う。Docker Engine/Composeが必要（Docker Desktopは適用されるライセンスを確認）。最初は1都道府県・住居表示に限定。
```bash
git clone --branch 3.0.52 --depth 1 https://github.com/digital-go-jp/abr-geocoder.git
cd abr-geocoder
cp .env.example .env
# .env の DB_PASSWORD をローカル専用の値に設定
docker compose up -d postgres
docker compose run --rm abrdb_app init --pref 13 --category rsdtdsp --pos --yes
docker compose run --rm abrdb_app import
docker compose run --rm abrg_app cache build
docker compose up -d abrg_app
docker compose exec -T postgres psql -U postgres -d abrdb -c "SELECT filename,last_modified,source_url FROM abrdb_catalog ORDER BY filename;"
docker compose run --rm abrg_app cache info
```
実際の元ZIP・CSVの出典、更新日、rep_srid、取得日、ハッシュ（DuckDBキャッシュ）を確認して、abr-data-manifest.json を作成。値が不明なら採用判断を止める。PowerShellで本検証ブランチの pc-batch.ps1 を実行する。
```powershell
.\pc-batch.ps1 -InputCsv .\requests.csv -OutputCsv .\abr-results.csv -SourceManifest .\abr-data-manifest.json -Pref 13 -Category rsdtdsp
```
入力CSVヘッダー：request_id,site_id,address,source_url,public_address_confirmed（true）。全件結果CSV/JSON。個別結果の失敗・未一致・一致レベルを審査。PCで実行・復元できるかは未検証。公開リポジトリには公表施設の結果だけ、必ず本人確認・既存審査を経て保存。元データ全体の公開・本番反映はしない。
