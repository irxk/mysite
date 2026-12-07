# Sena — senaf.me

Sena（Funakoshi Sena）の個人サイト。6言語（ja / en / zh / ru / ar / es）の静的サイトで、ビルド工程はありません。HTML・CSS・JS を直接編集してそのまま配信します。

## 構成

```
rua/
├─ index.html            ルートの言語振り分け（noindex）
├─ about.html など       ルートの言語スタブ（noindex）
├─ 404.html              404ページ（独立・noindex）
├─ ja/ en/ zh/ ru/ ar/ es/
│  ├─ index.html
│  ├─ about.html
│  ├─ stack.html
│  ├─ faves.html         700件のリンク集＋フィルタ
│  ├─ services.html
│  └─ contact.html
├─ styles.css            全体（ヘッダー、フッター、背景、モーション）
├─ pages.css             下層ページ（FAVESカード、About、Contact など）
├─ script.js             フィルタ、ページネーション、canvas、reveal など
├─ smooth-scroll.js
├─ page-transition.js
├─ sitemap.xml           36 URL＋hreflang
├─ robots.txt
├─ CNAME                 senaf.me
├─ .nojekyll             GitHub Pages 用
├─ favicon.ico / icon-192.png / icon-512.png / apple-touch-icon.png
├─ manifest.webmanifest
├─ og.png                既定のOGP画像（1200×630）
└─ og-<lang>.png         言語別OGP画像（ja / en / zh / ru / ar / es）
```

## ローカル確認

`file://` でも動きますが、リンク確認はローカルサーバー経由が確実です。

```powershell
# Python がある場合
python -m http.server 8000

# Node がある場合
npx serve .
```

`http://localhost:8000/en/` を開く。`file://` で確認する場合は `file:///C:/Users/pirik/Downloads/rua/en/index.html`。

## デプロイ（GitHub Pages）

1. このフォルダを GitHub リポジトリの**ルート**に push（`main` ブランチ）。
2. リポジトリの Settings → Pages:
   - Source: **Deploy from a branch**
   - Branch: `main` / **/ (root)**
3. Custom domain に `senaf.me` を入力（`CNAME` は同梱済み）。
4. DNS（ドメイン側）:

   | 種別 | 名前 | 値 |
   |---|---|---|
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `<GitHubユーザー名>.github.io` |

   IPv6 を使う場合は `2606:50c0:8000::153` / `8001::153` / `8002::153` / `8003::153` を AAAA で追加。

5. DNS 反映後、Pages の **Enforce HTTPS** を有効化。

> `https://senaf.me` で配信する前提で canonical / sitemap / OGP を絶対URLで書いています。ドメインを変える場合は全ファイルの `https://senaf.me` を置換してください。

## 公開後にやること

- [Google Search Console](https://search.google.com/search-console) に `senaf.me` を登録（DNS 確認が簡単）
- [Bing Webmaster Tools](https://www.bing.com/webmasters) に登録（Search Console からインポート可）
- `sitemap.xml` を送信
- インデックス状況を確認（`site:senaf.me`）

確認用の meta タグが必要になったら、各言語の `index.html` の `<head>` に追加するか、指定の確認ファイルをルートに置きます。

## よくある編集

### FAVES にリンクを追加する

`<lang>/faves.html` の `.fave-grid` 内にカードを追加します。

```html
<article class="tool-card fave-card" data-cat="inference" style="--fave-accent:#9bd4ff">
  <div class="fave-head">
    <span class="fave-mark" aria-hidden="true">ABC</span>
    <span class="fave-tags"><span class="tool-cat">Inference</span></span>
  </div>
  <h3>Service Name</h3>
  <p>One-line description.</p>
  <a class="fave-link" href="https://example.com/" target="_blank" rel="noreferrer"
     aria-label="Service Name — example.com">example.com <span aria-hidden="true">↗</span></a>
</article>
```

- `data-cat`: `router` / `inference` / `proxy` / `private` / `open` / `hosting` / `nsfw` / `gray`
- グレー系は `data-risk="low|medium|high"` を追加
- ホスティングは `data-host="vps|dedicated|shared|paas|game|domains"` を追加
- 追加後は 6言語ぶん同じカードを入れる（リンクと説明文は言語ごとに翻訳）

### 表示件数（もっと見る）

`script.js` の `PAGE_SIZE`（既定 `100`）を変えると、初回表示件数と1回あたりの追加件数が変わります。フィルタを切り替えると先頭100件に戻ります。JS が無効な場合は全件表示されます。

### CSS / JS を更新したとき

ブラウザキャッシュを避けるため、全ページの `?v=` を上げます。

```powershell
# styles.css を v=28 にする例（36ページ）
Get-ChildItem -Recurse -Filter *.html | ForEach-Object {
  (Get-Content $_.FullName -Raw) -replace 'styles\.css\?v=27', 'styles.css?v=28' |
    Set-Content $_.FullName -NoNewline
}
```

現在のバージョン: `styles.css?v=27` / `pages.css?v=26` / `script.js?v=23`。

### ページを追加したとき

1. 6言語ぶん HTML を作る（`lang` 属性・`hreflang`・canonical を各言語に合わせる）
2. 各ページの `<head>` に canonical / OG / Twitter / JSON-LD / `og:image:alt` を入れる
3. `sitemap.xml` に URL と hreflang、`lastmod` を追加
4. フッターのナビと `page-index` を更新

## 方針メモ

- 表示ブランドは **Sena**。本名 **Funakoshi Sena** はタイトル・meta・About の小さな行・フッターに控えめに出す。
- 内部キーは `rua-lang` / `rua-iris`、フォルダ名 `rua` は変更しない。
- 外部フォント（Google Fonts）と canvas 背景を使用。アクセス解析は入れていない。
- 画像はすべてローカル。外部画像の埋め込みはしない。
