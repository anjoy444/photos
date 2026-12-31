## Why

網站目前只有「相簿」一層，首頁直接列出所有相簿，訪客看不出攝影師拍哪些類型，也找不到攝影師是誰、怎麼聯絡。擁有者要把作品分成「商業拍攝、活動紀錄、婚紗」三個分類，版面參考 Adobe Portfolio 作品集常見的結構：上方選單、分類頁的作品封面格子、作品頁的照片由上往下排，以及關於頁。

## What Changes

- 新增三個固定分類：商業拍攝（網址 `commercial`）、活動紀錄（`events`）、婚紗（`wedding`）。每本相簿在 `album.yaml` 寫 `category:` 指定分類（只寫中文）；網站上顯示為「商業拍攝｜WORK」「活動紀錄｜EVENT」「婚紗｜WEDDING」。之後擁有者再加上第四個分類「人像」（網址 `portrait`，顯示為「人像｜PORTRAIT」）。
- **BREAKING**：`album.yaml` 變成必要檔案，而且必須有 `category`。沒有這個檔案、沒寫分類或分類不是這幾個之一時，建置失敗並說明是哪個資料夾。
- 新增網站資料檔 `site.yaml`（在專案根目錄），寫網站名稱、一句介紹、關於頁的自我介紹、Instagram 帳號和 email。
- 首頁改成：網站名稱、一句介紹，加上每個分類一個大入口，用該分類最新相簿的封面當圖。還沒有相簿的分類不出現。
- 新增上方選單：網站名稱連回首頁，接著是有相簿的分類，最後是「關於」。
- 新增分類頁 `/<分類網址>/`：該分類的相簿封面格子，每格顯示標題和年份，最新的在前。
- **BREAKING**：相簿頁 `/<相簿網址>/` 改成所有照片由上往下排的大圖，最下面是同分類的其他作品和「回到頂端」。
- **BREAKING**：移除每張照片的全螢幕看圖頁 `/<相簿網址>/<第幾張>/`、鍵盤左右鍵切換，以及拍攝參數（相機、鏡頭、光圈、快門、ISO）的顯示。
- 新增關於頁 `/about/`：顯示自我介紹、Instagram 和 email 連結。`site.yaml` 沒寫自我介紹時不產生這一頁，選單也不顯示「關於」。
- 相簿網址和分類頁、關於頁的網址相同時，建置失敗並說明是哪個資料夾。
- 外觀改成接近參考網站：白底深灰字、襯線字的網站名稱、全大寫的選單（目前所在頁面用粗體）、直式 3:4 的封面格子（滑過去出現白字標題和年份），以及右下角固定的「回到頂端」按鈕。

## Non-Goals (optional)

記錄在 design.md 的 Goals / Non-Goals 段落。

## Capabilities

### New Capabilities

- `site-profile`: 網站資料檔 `site.yaml` 的格式，包括網站名稱、一句介紹、自我介紹和聯絡方式

### Modified Capabilities

- `album-library`: `album.yaml` 變成必要檔案並新增必填的 `category`；相簿網址不能和分類頁、關於頁重複
- `gallery-navigation`: 首頁改為分類入口；新增選單（標出目前所在頁面）、分類頁和關於頁；相簿頁改為照片往下排；移除看圖頁和鍵盤切換
- `photo-publishing`: 移除拍攝參數顯示；大圖和縮圖的用途改寫成新的頁面
- `site-deployment`: 「網站放在 photos 路徑下」的範例改成首頁連到分類頁、分類頁連到相簿頁

## Impact

- 受影響的規格：`album-library`、`gallery-navigation`、`photo-publishing`、`site-deployment`，新增 `site-profile`
- 程式：src/lib/albums.js、src/lib/gallery.js、src/layouts/Base.astro、src/pages/index.astro、src/styles/global.css；src/pages/[album]/index.astro 改名為 src/pages/[slug]/index.astro；刪除 src/pages/[album]/[photo].astro、src/lib/exif.js、src/lib/keys.js；新增 src/lib/categories.js、src/lib/site.js、src/components/ 底下的分類頁、相簿頁和關於頁元件（關於頁由 src/pages/[slug]/index.astro 產生，內容在 src/components/AboutPage.astro）、site.yaml
- 測試：tests/albums.test.js、tests/scan.test.js、tests/site.test.js、tests/helpers/site.js；刪除 tests/exif.test.js、tests/keys.test.js；新增 tests/site-profile.test.js
- 文件：README.md
- 照片資料：擁有者電腦上的 albums/2026-11-still-life/album.yaml 需要加上 `category: 商業拍攝`，否則建置會失敗
- 已分享出去的看圖頁網址（例如 `/photos/still-life/2/`）會失效
