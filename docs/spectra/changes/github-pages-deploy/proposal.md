## Why

作品集網站已經完成，但還沒有發布到網路上。擁有者決定發布到 GitHub Pages，repository 是 `anjoy444/photos`，網址是 `https://anjoy444.github.io/photos/`，並採用「在自己電腦建置，只上傳完成的網站」的做法：免費，而且 `albums/` 裡帶有完整解析度和 GPS 位置的原始照片永遠不會離開這台電腦。

## What Changes

- `albums/` 底下的照片不再被 git 追蹤，只保留 `albums/.gitkeep`，原始照片不會被推送到 GitHub。
- 新增 `npm run deploy` 指令：先建置網站並執行輸出檢查，發布前再檢查一次 `dist/`，全部通過才把 `dist/` 的內容推送到 repository 的 `gh-pages` 分支；任何檢查失敗都不會上傳。
- 網站輸出加入 `.nojekyll` 檔案，讓 GitHub Pages 正常提供 `_astro/` 資料夾裡的圖片和樣式。
- 新增開發用套件 `gh-pages`，負責把資料夾推送到 `gh-pages` 分支。
- README 的「部署」段落改寫成這個做法的步驟，取代原本「用 GitHub Actions 在雲端建置」的說明。
- 網站設定子路徑 `base: '/photos'`，所有站內連結和圖片網址都加上 `/photos/`。
- 由擁有者完成的設定：建立公開的 `photos` repository、讓電腦可以推送到 GitHub、做第一次 commit 並推送原始碼、執行第一次部署，以及在 GitHub 設定 Pages 使用 `gh-pages` 分支。

## Non-Goals (optional)

記錄在 design.md 的 Goals / Non-Goals 段落。

## Capabilities

### New Capabilities

- `site-deployment`：網站怎麼發布到 GitHub Pages，包括原始照片不進版本控制、只上傳通過檢查的建置結果，以及讓 GitHub Pages 正確提供網站檔案。

### Modified Capabilities

無。

## Impact

- 修改 .gitignore：忽略 albums/ 底下除了 .gitkeep 以外的所有檔案。
- 新增 public/.nojekyll，建置時會複製到 dist/。
- 新增 scripts/deploy.mjs 和 src/lib/deploy.js：發布前檢查並推送 dist/。
- 修改 package.json：新增 deploy 指令和 gh-pages 開發套件。
- 修改 README.md 的部署段落。
- 修改 astro.config.mjs：設定 `base: '/photos'` 和 `site: 'https://anjoy444.github.io'`。
- 外部系統：GitHub repository `anjoy444/photos` 和它的 GitHub Pages 設定，由擁有者在 GitHub 網站上操作。
