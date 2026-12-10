# yuyatinnefeld.github.io

- About: Blog
- Hostserver: Github Page（GitHub Actions でビルドして公開）
- Github Page Domain: https://yuyatinnefeld.github.io
- Main Domain: https://yuyatinnefeld.com
- Main Branch: gh-pages
- SSL: GitHub Pages site with HTTPS

## 構成

デザインの骨組みは監督帳（kantokucho.com）・映画帳（eigacho.com）とそろえている。

| 場所 | 中身 |
|---|---|
| `data/posts/` | 記事（`YYYY-MM-DD-slug.md`、URL は `/YYYY-MM-DD-slug/`） |
| `data/posts/en/` | 英語の記事（日本語と同じファイル名。なければ日本語を表示） |
| `data/pages/` | トップと about の見出しと一言（`lead_en` が英語） |
| `data/projects.yaml` | project ページのカード（`*_en` が英語） |
| `static/` | そのままコピーするファイル（画像・CNAME） |
| `sites/` | 共通の外枠（`layout.mjs`）と見た目（`style.css`） |
| `scripts/` | ビルドとローカルサーバー |
| `dist/` | 生成物（コミットしない） |

## ローカルで見る

```sh
make start   # ビルドして http://localhost:4000
make stop
```

記事を直したあとは `make restart`。

## 公開

`gh-pages` に push すると `.github/workflows/deploy.yml` が公開する。
リポジトリの Settings → Pages → Source は「GitHub Actions」にしておく。
