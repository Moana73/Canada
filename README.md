# 関西しおり

2027年1月9日（土）〜10日（日）の関西旅行のしおりを、iPhone のホーム画面に置けるアプリ（PWA）にしたもの。

- ホーム画面から開くと、Safari の枠なしで全画面表示になる
- 一度開けば、電波がない場所でも開ける（ページ・アイコン・フォントを保存）
- 地図・LivePocket・Airbnb のリンクは Safari で開く
- メモ欄の内容はこの端末の中だけに保存される

URL：https://shiori.kansaitabi.workers.dev

## 中身

```
public/
  index.html            しおり本体
  manifest.webmanifest  アプリ名・アイコン・表示方法
  sw.js                 オフライン用の保存（Service Worker）
  icons/                ホーム画面のアイコン（駅名標の「関西」）
wrangler.jsonc          Cloudflare Workers の設定（public/ を配信するだけ）
```

## デプロイ

Cloudflare の Worker `shiori`（以前の名前は `canada`）とこのリポジトリはつながっていて、`main` に push すると自動で反映される。

- ビルドコマンド：`npm run build`（何もしない）
- デプロイコマンド：`npx wrangler deploy`

Worker の名前と `wrangler.jsonc` の `name` は同じにしておく（違うとビルドが失敗する）。

## iPhone のホーム画面に置く

1. URL を **Safari** で開く
2. 共有ボタン →「ホーム画面に追加」
3. ホーム画面の「関西しおり」から開く

前の URL（canada.challenger1124kt.workers.dev）で追加したアイコンは消して、新しい URL から追加し直す（メモ欄も URL ごとに保存されるので引き継がれない）。

## 中身を変えたとき

`public/` を書き換えたら、`public/sw.js` の `CACHE = 'shiori-v1'` の番号を上げてから push する。
電波があるときはいつも最新を読みに行くので、開き直せば新しい内容になる。

## 以前のアプリ

このリポジトリは、以前はカナダワーホリ準備用のアプリ（React + Workers + D1）だった。
コードは git の履歴（コミット `8a3e905` まで）に残っていて、D1 データベース `canada` も Cloudflare に残っている。
