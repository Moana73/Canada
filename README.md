# canada

カナダワーホリ（2027年4月1日 入国予定・POEレターの期限は5月27日）で絶対にやることを、「行く前」「ほぼ必須」「着いたあと」に分けて管理する自分専用の PWA。
tasks と同じ白ベースの Liquid Glass UI に緑と黄緑の光（tasks と同じ漂う背景）、Cloudflare Workers + D1、Google ログインのみ。

| 操作 | 動き |
| --- | --- |
| 開く | 入国までの残り日数・進捗・次にやること5件・結果メモが出る |
| 項目をタップ | 小さなチェック（やること）・やり方・公式ページが読め、結果メモを書いて「完了にする」 |
| 小さなチェックをタップ | つける／外す。全部つけると項目も完了、1つでも外すと未完了に戻る |
| 完了した項目をタップ | メモを直す／未完了に戻す（閉じただけでもメモは残る） |
| 右上の吹き出しボタン | 「聴き取りにくいので、文字で確認させてください」などの英語フレーズを開く。タップで全画面に大きく表示して相手に見せる（圏外でも開ける） |
| セクション見出しをタップ | 開く・閉じる |

項目は3つのセクション（カナダに行く前に絶対やること 8／ほぼ必須 2／着いたあとに絶対やること 6）に分けて `src/lib/checklist.ts` にまとまっている。
手続きがいくつかに分かれる項目（日本側の手続き、入国書類、空港での Work Permit の確認など）は、小さなチェック（`steps`）を持つ。
やり方は IRCC・Service Canada・CRA・Health Canada・オンタリオ州・BC州・日本年金機構・国税庁・総務省・外務省・日本郵便などの公式ページで確認した内容で、確認日は `SOURCES_CHECKED_ON`。制度は変わるので、手続きの前にリンク先を確認する。

以前の版の項目 ID（`entry-flight`・`city-move-out` など）は、新しい項目か小さなチェックの ID としてそのまま使っているので、保存済みのチェックとメモは引き継がれる。
一覧から外した項目（`tax-income` など）にメモが残っていれば、「結果メモ」に「以前の項目」として出る。

---

## 構成

```
src/                フロントエンド（React 19、esbuild）
  index.html        JS より先に出る全画面スケルトン（CSS はビルド時にインライン化）
  App.tsx           画面（進捗・次にやること・結果メモ・セクション・項目シート・フレーズの全画面表示）
  lib/checklist.ts  項目・小さなチェック・やり方・英語フレーズ・公式ページのデータ
  lib/store.ts      ローカル優先ストア（localStorage キャッシュ・送信キュー・Last-Write-Wins）
  components/       シート・ログイン・スケルトンなど
  sw.js             Service Worker（2回目以降は圏外でも開ける）
worker/             Cloudflare Worker（API・Google 認証）
migrations/         D1 スキーマ
scripts/            ビルド・アイコン生成・テスト用ローカルサーバー
tests/              Playwright E2E（iPhone 15 Pro 相当）
```

API は `GET /api/checklist` と `PUT /api/checklist/:id` だけ。D1 にはユーザーが変えた項目・小さなチェックの `checked`・`note`・`updated_at` だけを保存する（小さなチェックも項目と同じ形で1行ずつ保存するので、DB の変更はない）。
書き込みは `x-gt: 1` ヘッダー必須（CSRF 対策）、セッションは60日・Cookie は HttpOnly、DB にはトークンの SHA-256 だけを保存。

## 開発

```bash
npm install
npx playwright install chromium   # テストを回す場合
npm test                          # ビルド → E2E テスト
npm run local                     # http://localhost:8788 （/auth/dev-login でログイン）
```

## デプロイ（Cloudflare と GitHub の連携）

D1 データベース `canada` は作成済みで、`migrations/0001_init.sql` も本番に適用済み。

1. **Google のリダイレクト URI を追加**：Google Cloud Console →「API とサービス」→「認証情報」→ tasks で使っている OAuth クライアント ID を開き、承認済みのリダイレクト URI に
   `https://canada.challenger1124kt.workers.dev/auth/callback` を追加して保存。
2. **Cloudflare に Worker を作る**：Cloudflare ダッシュボード →「Workers & Pages」→「作成」→「Git リポジトリをインポート」→ `Moana73/canada` を選ぶ。
   - プロジェクト名：`canada`
   - ビルドコマンド：`npm run build`
   - デプロイコマンド：`npx wrangler deploy`
3. **秘密情報を登録**：作成した Worker の「設定」→「変数とシークレット」で、種類を「シークレット」にして追加。
   - `GOOGLE_CLIENT_SECRET`：tasks と同じクライアントシークレット
   - `ALLOWED_EMAILS`：ログインを許すGmail（自分専用にする）
4. `main` に push すると自動でビルド・デプロイされる。iPhone の Safari で `https://canada.challenger1124kt.workers.dev` を開き、共有ボタン →「ホーム画面に追加」。

## ライセンス
MIT
