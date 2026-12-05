# ABR直接取得の再検証｜2026-12-05
研究限定。既存のJageocoder運用・正本・main・公開に変更なし。
公式ABRジオコーダー最新版3.0.52（2026-10-05、commit 8215e09e805713f97f65604a8acd9e6dbf5d0bf5）を公式GitHub release/README/abrdbのソースで確認。前回の同版取込は46992203903（mt_pref_all.csv.zipでHTTP403）、同梱の東京basic試験データによる処理は46992945143成功。今回エンジンの再ビルドはせず、現行版の公式データフィードを利用した有限の到達性試験を行った。
Actions 47469359864、direct-results.json blob 812cf096293848fbf13121fb53f69dfed2511a7f。公式DCAT https://dataset.address-br.digital.go.jp/api/feed/dcat-us/1.1.json はHTTP200、13,077,529 bytes、9,345データセット、SHA256 85606ef67665d53b9e99c75720671680affbeb62ac17522bc1ca5a26b7f9dc6c。
公式フィードに示された以下5種類の別ZIPに通常のGETを各1回実施。5件とも data.address-br.digital.go.jp でHTTP403。CSV解析・個別位置取得0。都道府県、東京都市区町村、台東区町字、東京都町字位置、東京都住居表示街区位置の異なる種別で再現した。原因（アクセス地域、WAF、配布側の状態その他）は未特定、全配布・全利用環境の不通とは断定しない。アクセス制限の迂回なし。
## 運用判断
- ゲーム方針④89に従い、検証済みJageocoder（2026-04-17全国住居表示・地番版）を住所変換の第一候補に維持し、Geoloniaを補完。Jageocoder辞書にABR等の元資料が含まれるが、公式最新データの直接取得・個別来歴/測地系照合の代替と断定しない。
- 公式ABR直接取得は障害保留。デジタル庁2026-12-01更新の案内では町字より下位の情報は試験公開版、2027年1月下旬のシステム更改に伴う町字CSV形式変更予定。具体的な新仕様・公開経路が確認できる時点で再評価。今回同一失敗の追加反復はしない。現行辞書と依頼キューを破壊せず、障害解消や公式ABRへの切替を待つ必要はない。
- 必要な場合に、公式配布元への正規アクセス・利用条件の確認や国内PCでの正規取得を検討する。外部照会・国内PCでの取得は今回未実施。既存候補への正式採用・公開0。
出典：https://www.digital.go.jp/policies/base_registry_address 、https://www.digital.go.jp/policies/base_registry_address_tos （PDL1.0、地番は登記所備付地図の追加規約）、https://github.com/digital-go-jp/abr-geocoder/releases/tag/3.0.52 、https://github.com/digital-go-jp/abr-geocoder/blob/3.0.52/abrdb/internal/infra/config/config.go 。