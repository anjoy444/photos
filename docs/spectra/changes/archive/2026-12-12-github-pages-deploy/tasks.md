## 1. 發布設定

- [x] 1.1 依照「albums 底下的照片不進版本控制」實作 Original photos stay out of version control：`.gitignore` 忽略 `albums/` 底下除了 `.gitkeep` 以外的所有檔案和資料夾；驗證：Vitest 測試用 `git check-ignore` 確認 spec 範例表格的四個路徑結果都符合（三個被忽略、`albums/.gitkeep` 不被忽略）。
- [x] 1.2 依照「用 public 資料夾的 .nojekyll 讓 GitHub Pages 正常提供 _astro 資料夾」實作 Build output disables Jekyll processing：新增空的 `public/.nojekyll`，建置後出現在輸出資料夾的 `index.html` 旁邊；驗證：`tests/site.test.js` 新增測試，測試用網站建置後 `.nojekyll` 存在，而且輸出檢查仍然通過。
- [x] 1.3 依照「發布前再檢查一次建置結果」和「在本機建置，只把 dist 推送到 gh-pages 分支」實作 Deploy publishes only checked build output：`src/lib/deploy.js` 的 `deploySite({ dir, check, publish })` 在資料夾不存在、沒有 `index.html`、輸出檢查有問題時丟出說明原因的錯誤且不呼叫 `publish`，全部通過時以 `dotfiles: true` 呼叫 `publish` 一次；`scripts/deploy.mjs` 用 `checkOutput` 和 `gh-pages` 的 `publish` 呼叫它，失敗時以非零結束；`package.json` 新增開發套件 `gh-pages` 和指令 `"deploy": "npm run build && node scripts/deploy.mjs"`；驗證：Vitest 測試涵蓋 spec 的三個情境（替換 `check` 和 `publish`），並執行 `node scripts/deploy.mjs <不存在的資料夾>` 確認以非零結束且提示先執行建置。
- [x] 1.4 [after: 1.3] 改寫 README 的部署段落：說明建立公開的 repository、讓電腦可以推送到 GitHub、連結 repository、執行 `npm run deploy`、在 Settings → Pages 選擇 `gh-pages` 分支，以及 `albums/` 不會被推送的原因；移除 GitHub Actions 雲端建置和子路徑 `base` 的舊說明；驗證：代理人檢查 README 涵蓋上述每一項，且沒有殘留 GitHub Actions 建置步驟。
- [x] 1.5 依照「使用 photos 子路徑，base 設為 /photos」在 `astro.config.mjs` 設定 `base: '/photos'` 和 `site: 'https://anjoy444.github.io'`，讓 Site is served under the photos path：首頁、相簿頁、看圖頁的連結和圖片網址都在 `/photos/` 底下；測試輔助程式預設明確傳入 `--base /`，既有測試不受影響；驗證：Vitest 新測試用專案實際設定建置，首頁連到 `/photos/<相簿>/`、圖片網址以 `/photos/` 開頭，全部測試通過。
- [x] 1.6 [after: 1.4, 1.5] 更新 README 的發布段落：網址改為 `https://anjoy444.github.io/photos/`，repository 改為 `anjoy444/photos`，推送分支改為 `main`，並說明 `base: '/photos'` 已設定；驗證：代理人檢查 README 沒有殘留 `<你的帳號>.github.io` 主站網址的步驟。

## 2. 第一次發布（需要擁有者）

- [x] 2.1 擁有者在 GitHub 網站建立公開、空白（不勾選 README）的 repository `anjoy444/photos`，並讓這台電腦可以推送到 GitHub（GitHub Desktop 登入或設定 SSH key）；驗證：擁有者提供 repository 網址，`git ls-remote <網址>` 可以連線。
- [x] 2.2 [after: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1] 第一次 commit 並推送原始碼：代理人列出所有要 commit 的檔案給擁有者確認後才 commit，接著把本機分支改名為 `main`、把 `https://github.com/anjoy444/photos.git` 設為 `origin` 並推送 `main`；驗證：`git ls-files albums` 只有 `albums/.gitkeep`，`git push` 成功，GitHub 上看得到原始碼。
- [x] 2.3 [after: 2.2] 在 `albums/` 放入要公開的相簿後執行 `npm run deploy`；驗證：指令顯示輸出檢查通過並發布成功，GitHub 上的 repository 出現 `gh-pages` 分支，裡面有 `index.html`、`.nojekyll` 和 `_astro/`，沒有任何 `.jpg` 原始照片。（實作時依照「發布時連開頭是點的檔案一起清掉」修正 `src/lib/deploy.js`：第一次發布後 `gh-pages` 分支殘留 `.claude/` 等原始碼檔案，修正後重新發布，分支只剩建置結果。）
- [x] 2.4 [after: 2.3] 擁有者在 repository 的 Settings → Pages 把來源設為 `gh-pages` 分支的根目錄，等候幾分鐘後打開 `https://anjoy444.github.io/photos/`；驗證：首頁、相簿頁和看圖頁都能打開，圖片和樣式正常顯示。
