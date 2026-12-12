## Context

`photo-portfolio-site` 已完成並封存：`npm run build` 會把 `albums/` 的照片做成網站放到 `dist/`，並由 `scripts/check-output.mjs` 檢查沒有圖片超過 2048 像素或帶有 GPS。現在要把網站發布到 GitHub Pages。

目前狀態（已確認）：
- 專案還沒有任何 commit，也沒有連結任何 GitHub repository；這台電腦沒有安裝 `gh` 指令工具。
- `.gitignore` 沒有排除 `albums/`。
- 網站沒有使用 Astro 的 `site` 設定，站內連結由 `src/lib/paths.js` 依 `base` 產生，`base` 目前是預設的 `/`；`photo-portfolio-site` 的測試已確認設定子路徑時，連結和圖片都會加上前綴。
- 擁有者建立的 repository 是公開、空白的 `anjoy444/photos`，GitHub 上的預設分支是 `main`；本機分支目前叫 `master`。
- 建置結果的圖片和樣式都放在 `dist/_astro/`。

`photo-portfolio-site` 的 design 已在 Risks / Trade-offs 記錄：把 `albums/` 推送到公開 repository 會讓原始照片外流。該變更把「設定網站空間帳號」列為自身範圍外（Non-Goals），留給之後的變更處理，就是這一個。

## Goals / Non-Goals

**Goals:**

- 擁有者在自己電腦執行 `npm run deploy`，網站就會發布到 `https://anjoy444.github.io/photos/`。
- 原始照片永遠不會進入 git，也不會被推送到 GitHub。
- 只有通過輸出檢查的建置結果會被上傳；檢查失敗時什麼都不上傳。
- GitHub Pages 上的網站圖片和樣式都能正常顯示。

**Non-Goals:**

- 不使用 GitHub Actions 在雲端建置。原因：雲端建置需要把 `albums/` 放進 repository；公開 repository 會讓原始照片外流，私人 repository 使用 Pages 需要付費方案。
- 不使用主站網址 `https://anjoy444.github.io/`。原因：擁有者把 repository 命名為 `photos`，並選擇保留這個名稱，主站網址留給之後其他用途。
- 不設定自訂網域。之後需要時可以另開變更。
- 不安裝 `gh` 指令工具，也不由程式自動建立 GitHub repository；建立 repository 和設定 Pages 由擁有者在 GitHub 網站上操作。
- 不清除 git 歷史裡的照片。專案目前沒有任何 commit，`.gitignore` 會在第一次 commit 之前就排除 `albums/`。

## Decisions

### 在本機建置，只把 dist 推送到 gh-pages 分支

網站在擁有者的電腦上建置，`dist/` 的內容由 `gh-pages` 套件推送到同一個 repository 的 `gh-pages` 分支，GitHub Pages 從這個分支提供網站。原始碼放在 `main` 分支（本機的 `master` 分支在第一次推送前改名為 `main`，與 GitHub 的預設分支一致）。
其他考慮過的做法：私人 repository 加 GitHub Actions（需要付費方案）、公開 repository 加 GitHub Actions（原始照片外流）。不採用的原因記錄在 Non-Goals。

### 使用 photos 子路徑，base 設為 /photos

repository 是 `anjoy444/photos`，GitHub Pages 的網址是 `https://anjoy444.github.io/photos/`。`astro.config.mjs` 設定 `base: '/photos'` 和 `site: 'https://anjoy444.github.io'`；站內連結由 `src/lib/paths.js` 依 `base` 產生，圖片網址由 Astro 依 `base` 產生，所以頁面程式不用改。
其他考慮過的做法：把 repository 改名為 `anjoy444.github.io`，使用不需要子路徑的主站網址。不採用，因為擁有者選擇保留 `photos` 這個名稱。

測試用網站建置（`tests/helpers/site.js`）原本依賴設定檔的 `base`；改成預設明確傳入 `--base /`，讓既有的網址測試不受專案設定影響，另外用專案實際設定建置一次，確認網址都在 `/photos/` 底下。

### albums 底下的照片不進版本控制

`.gitignore` 加入 `albums/*` 和 `!albums/.gitkeep`：`albums/` 底下所有檔案和資料夾都被忽略，只保留 `.gitkeep`，讓空的 `albums/` 資料夾仍然存在於 repository 裡。

### 發布前再檢查一次建置結果

`npm run deploy` 執行 `npm run build && node scripts/deploy.mjs`。`npm run build` 本身已包含輸出檢查；`scripts/deploy.mjs` 在上傳前再檢查一次 `dist/`，防止有人單獨執行 `node scripts/deploy.mjs` 時上傳舊的或被改過的 `dist/`。

發布邏輯放在 `src/lib/deploy.js` 的 `deploySite({ dir, check, publish })`：
1. `dir` 不存在，或沒有 `index.html`：失敗，不呼叫 `publish`。
2. `check(dir)` 回報任何有問題的圖片：失敗，列出檔案，不呼叫 `publish`。
3. 全部通過：呼叫 `publish(dir, { dotfiles: true })`，推送到 `gh-pages` 分支。

`check` 預設是 `src/lib/check-output.js` 的 `checkOutput`，`publish` 預設是 `gh-pages` 套件的 `publish`；兩者都可以在測試裡替換。

### 發布時連開頭是點的檔案一起清掉

第一次發布時 `gh-pages` 分支還不存在，gh-pages 套件會從 `main` 的內容開始，再用不含點檔案的規則清除舊檔案，結果 `.claude/`、`.spectra.yaml` 等原始碼留在網站上。`src/lib/deploy.js` 傳入 `remove` 規則，連點檔案和點資料夾一起清除（不碰 `.git`）。`tests/deploy.test.js` 用本機的 bare repository 和真正的 gh-pages 套件驗證：`main` 有點檔案時，`gh-pages` 分支只剩建置結果。

### 用 public 資料夾的 .nojekyll 讓 GitHub Pages 正常提供 _astro 資料夾

GitHub Pages 預設會用 Jekyll 處理網站，並略過名稱以底線開頭的資料夾，`dist/_astro/` 的圖片和樣式就會全部消失。在 `public/.nojekyll` 放一個空檔案，Astro 建置時會原樣複製到 `dist/.nojekyll`；因為 `gh-pages` 預設會略過以點開頭的檔案，所以發布時要帶 `dotfiles: true`。

## Implementation Contract

**行為**

- `npm run deploy`：建置網站 → 輸出檢查 → 發布前再檢查 → 推送 `dist/` 到 `origin` 的 `gh-pages` 分支。成功時顯示已發布的訊息。
- `albums/` 底下的照片、`album.yaml` 和相簿資料夾都不會出現在 `git status` 裡；`albums/.gitkeep` 會。
- `dist/` 裡有 `.nojekyll`，推送到 `gh-pages` 分支的內容也包含它。

**介面**

```
deploySite({ dir: string, check?: (dir) => Promise<{ checked, problems }>,
             publish?: (dir, options) => Promise<void> })
  → Promise<{ published: true }>，失敗時丟出 Error，訊息說明原因
```

**失敗情況**

- 建置失敗或輸出檢查失敗：`npm run build` 以非零結束，`&&` 讓 `scripts/deploy.mjs` 不會執行，什麼都不上傳。
- `dist/` 不存在或沒有 `index.html`：`scripts/deploy.mjs` 以非零結束，訊息提示先執行 `npm run build`，什麼都不上傳。
- 發布前檢查發現有問題的圖片：以非零結束並列出檔案，什麼都不上傳。
- 沒有設定 `origin` 或沒有推送權限：`gh-pages` 回報的 git 錯誤會顯示出來並以非零結束，訊息提示檢查 repository 連結和登入狀態。

**驗收標準**

- Vitest 測試：`deploySite` 在資料夾不存在、沒有 `index.html`、檢查發現問題三種情況下都會失敗而且沒有呼叫 `publish`；全部通過時以 `dotfiles: true` 呼叫 `publish` 一次。
- Vitest 測試：用 `git check-ignore` 確認 `albums/2026-10-kyoto/01.jpg` 和 `albums/2026-10-kyoto/album.yaml` 會被忽略，`albums/.gitkeep` 不會。
- Vitest 測試：測試用網站建置後，`dist/.nojekyll` 存在。
- Vitest 測試：用專案實際設定建置後，首頁連到 `/photos/<相簿>/`，圖片網址以 `/photos/` 開頭。
- 擁有者驗收：執行 `npm run deploy` 後，在 `https://anjoy444.github.io/photos/` 看到首頁、相簿和看圖頁，圖片和樣式都正常。

**範圍**

- 包含：`astro.config.mjs` 的 `base` 和 `site`、`.gitignore`、`public/.nojekyll`、`src/lib/deploy.js`、`scripts/deploy.mjs`、`package.json` 的 `deploy` 指令和 `gh-pages` 套件、README 部署段落，以及列給擁有者的 GitHub 設定步驟。
- 不包含：Non-Goals 列出的所有項目，以及網站頁面和照片處理的任何改變。

## Risks / Trade-offs

- [擁有者在 `.gitignore` 更新之前就 commit 了照片] → tasks 讓 `.gitignore` 的修改排在第一次 commit 之前；第一次 commit 前會列出所有檔案讓擁有者確認，裡面不會有 `albums/` 底下的照片。
- [`gh-pages` 分支是公開的，任何人都看得到上傳的內容] → 上傳的只有通過檢查的 `dist/`：沒有超過 2048 像素的圖片、沒有 GPS、沒有原始照片。
- [GitHub Pages 設定完成後，網站可能要幾分鐘才會出現] → README 和擁有者驗收步驟註明要等候並重新整理。
- [只有放著照片的這台電腦能發布網站] → 這是選擇本機建置的取捨；換電腦時需要把 `albums/` 一起複製過去。
