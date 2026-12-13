# Sena — AIDD

Sena（Funakoshi Sena）の個人サイト。AI駆動型開発をテーマにした、黒と白だけの静的なWebサイトです。ビルド工程はなく、HTML・CSS・JSを直接編集して配信します。

- 本番URL: <https://senaf.me>
- 対応言語: 日本語（`ja/`）と英語（`en/`）のみ
- デザイン: グラファイトのモノクロ（黒 #0A0A0B / 白 #F4F4F2 / 灰 #A1A1AA）。Inter Tight / Noto Sans JP、等幅は数値のみ
- ページ: Home / About / Services / Stack / Contact（各JA・EN）

## 構成

```
.
├── index.html              ルートの言語ゲート（noindex、JSで /ja/ か /en/ へ）
├── 404.html                404ページ（noindex）
├── ja/                     日本語ページ
│   ├── index.html
│   ├── about.html
│   ├── services.html
│   ├── stack.html
│   └── contact.html
├── en/                     英語ページ（同じ構成）
├── styles.css              全スタイル（デザインシステム・レスポンシブ）
├── script.js               メニュー、reveal、時計、コピー、スタックの絞り込み
├── sitemap.xml             10 URL + hreflang
├── robots.txt
├── CNAME                   senaf.me
├── .nojekyll               GitHub Pages 用
├── favicon.ico / icon-192.png / icon-512.png / apple-touch-icon.png
├── manifest.webmanifest
├── og.png / og-en.png / og-ja.png   OGP画像（1200×630）
└── icons/                  スタック用のツールSVG（simple/ に白のモノクロ版）
```

## ローカル確認

`file://` でも開けますが、リンク確認はローカルサーバー経由が確実です。

```powershell
python -m http.server 8000
```

- <http://localhost:8000/en/>
- <http://localhost:8000/ja/>

## 編集

### 文言・ページ

各言語のHTMLを直接編集します。ヘッダー、フッター、meta、構造化データは全ページで揃えてください。ページを追加する場合は、JA・EN両方のHTML、`sitemap.xml`、ナビゲーション、`hreflang` を更新します。

### スタイル

`styles.css` の `:root` に色・書体・余白のトークンがあります。白い反転セクションは `.section-invert`、コンタクトの白パネルは `.contact-panel` が内側でトークンを上書きします。色は追加せず、`--ink` / `--paper` / `--text` / `--muted` / `--line` の範囲で調整してください。

ブレークポイントは 1180 / 1000 / 860 / 720 / 420px です。PC・iPad・スマートフォンを想定しています。

### JS

`script.js` は依存なしの単一ファイルです。

- モバイルメニュー（フォーカス移動、Escape、背景クリック）
- `[data-reveal]` のスクロール表示（`prefers-reduced-motion` を尊重）
- JST時計と年号
- Discord IDのコピー
- スタックの絞り込み（`[data-filter-bar]` と `[data-tool]`）

### アセットのバージョン

ブラウザキャッシュ対策として、HTML内の `styles.css` と `script.js` に `?v=31` を付けています。更新時は全HTMLのクエリを上げてください。

```powershell
Get-ChildItem ja,en -Filter *.html | ForEach-Object {
  (Get-Content $_.FullName -Raw) -replace '\?v=31', '?v=31' |
    Set-Content $_.FullName -NoNewline -Encoding utf8
}
```

### OGP・アイコン

`og-en.png` / `og-ja.png` / `og.png` は1200×630、`icon-192.png` / `icon-512.png` / `favicon.ico` / `apple-touch-icon.png` はモノクロの「S.」マークです。差し替える場合も黒背景・白の線と文字を基本にしてください。

## デプロイ（GitHub Pages）

1. リポジトリのルートへ push（`main` ブランチ）。
2. Settings → Pages:
   - Source: **Deploy from a branch**
   - Branch: `main` / **/ (root)**
3. Custom domain に `senaf.me`（`CNAME` 設定済み）。
4. DNS:

   | 種別 | 名前 | 値 |
   |---|---|---|
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `<GitHubユーザー名>.github.io` |

   IPv6を使う場合は `2606:50c0:8000::153` / `8001::153` / `8002::153` / `8003::153` をAAAAで追加。

5. DNS反映後、Pagesで **Enforce HTTPS** を有効化。

> canonical / sitemap / OGP は `https://senaf.me` を前提にしています。ドメインを変える場合は全ファイルのURLを置換してください。

## 公開後の確認

- [Google Search Console](https://search.google.com/search-console) に `senaf.me` を登録
- [Bing Webmaster Tools](https://www.bing.com/webmasters) に登録
- `sitemap.xml` を送信
- インデックス状況を確認（`site:senaf.me`）
- 実機で 375px / 768px / 1024px / 1440px を確認
- Lighthouse で Performance / Accessibility / Best Practices / SEO を確認

## メモ

- ブランド表記は **Sena**、本名 **Funakoshi Sena** はタイトル・meta・About・フッターに控えめに使用。
- 言語設定の保存キーは `rua-lang`。ルートゲートとヘッダーの言語切替が共有します。
- 外部フォント（Google Fonts）以外の外部依存はありません。画像はすべてローカルです。
- FAVESページと多言語（zh / ru / ar / es）は削除済みです。
