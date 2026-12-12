## 1. 專案骨架

- [x] 1.1 依照「用 Astro 從電腦裡的相簿資料夾產生靜態網站」建立 Astro 靜態輸出專案，加入 Vitest；`npm run dev` 可以在本機預覽，`npm test` 執行單元測試，`npm run build` 先產生 `dist/` 再執行 `check-output`（腳本內容在 3.2 實作，這裡先放一個直接成功結束的佔位腳本）；驗證：在空的 `albums/` 下執行 `npm run build` 和 `npm test`，兩者都以結束碼 0 完成。

## 2. 相簿掃描

- [x] 2.1 [after: 1.1] 實作「albums 底下一個資料夾就是一本相簿，名稱前面加日期」的掃描，滿足 Album folders with a date prefix：從資料夾名稱產生網址名稱和日期；日期開頭錯誤時建置失敗並列出資料夾；網址名稱重複時建置失敗並列出兩個資料夾；驗證：Vitest 測試涵蓋 spec 範例表格裡的 `2026-10-kyoto`、`2026-10-05-taitung-coast`、`kyoto`、`2026-13-kyoto`，以及 `2025-03-kyoto` 與 `2026-10-kyoto` 重複的情況。
- [x] 2.2 [after: 2.1] 實作 Albums ordered newest first：依日期排序，最新的在前，只有年月的日期當作該月第一天，日期相同時依資料夾名稱由小到大排；驗證：Vitest 測試輸入 `2025-06-street`、`2026-10-kyoto`、`2026-10-01-autumn`、`2026-02-14-snow`，得到 spec 範例裡的順序。
- [x] 2.3 [after: 2.2] 依照「用可選的 album.yaml 寫標題和說明」實作 Optional album title and description file：沒有檔案或沒寫 `title` 時，標題用網址名稱；有 `description` 才顯示說明；YAML 格式錯誤時建置失敗並列出檔案；驗證：Vitest 測試涵蓋沒有檔案、只有 description、標題 `京都の秋` 加說明，以及格式錯誤四種情況。
- [x] 2.4 [after: 2.3] 依照「相簿裡的照片依檔名排序」和「封面是 cover.jpg，沒有的話就用檔名排第一的照片」實作 Photos ordered by filename 和 Album cover selection：只收 `.jpg/.jpeg/.png/.webp`（不分大小寫），用檔名自然排序；沒有照片的資料夾跳過並顯示警告；`cover.jpg` 當封面，同時也留在相簿照片裡；驗證：Vitest 測試涵蓋 `10.jpg, 2.JPG, 1.png, notes.txt, album.yaml` 得到 `1.png, 2.JPG, 10.jpg`、空資料夾的警告，以及有 `Cover.JPG` 和沒有 cover 兩種封面情況。

## 3. 拍攝參數和輸出檢查

- [x] 3.1 [after: 1.1] 實作 Camera settings shown in the viewer 需要的資料讀取和格式化：用 exifr 從原檔讀出相機、鏡頭、光圈、快門、ISO，只讀這幾個欄位、不讀 GPS；缺少的欄位省略，讀不到資料時回傳空值、不中斷建置；驗證：Vitest 測試涵蓋 `f/2.8`、`1/250s`、`2s`、`ISO 400`、沒有鏡頭欄位，以及完全沒有 EXIF 的照片。
- [x] 3.2 [after: 1.1] 依照「建置後檢查網站輸出，防止原圖外流」實作 Build output is checked for leaks：`check-output` 掃描指定資料夾（預設 `dist/`）裡所有圖片，只要有長邊超過 2048 像素或帶有 GPS 資訊的圖片，就以非零結束碼失敗並列出檔名，取代 1.1 的佔位腳本；驗證：Vitest 測試把腳本指向一個乾淨資料夾得到結束碼 0，指向一個放了 6000 × 4000 圖片或帶有 GPS 圖片的資料夾時，得到非零結束碼並列出該檔案。

## 4. 頁面和照片處理

- [x] 4.1 [after: 2.4, 3.2] 依照「只公開縮小過、刪除所有附加資訊的照片」實作 Published images are size-limited 和 Published images carry no location data：看圖用的圖片長邊 2048 像素、縮圖長邊 800 像素，不放大小圖，輸出不帶 EXIF/XMP/IPTC 資訊，原始照片不會出現在 `dist/`；加入一本測試相簿，裡面有一張 6000 × 4000、帶有 GPS 資訊的照片；驗證：用測試相簿執行 `npm run build`，結束碼 0，並且 `check-output` 通過。
- [x] 4.2 [after: 4.1] 實作 Home page lists album covers：`/` 依相簿順序列出每本相簿的封面縮圖和標題，點下去會開啟 `/<album-slug>/`；驗證：建置後檢查 `dist/index.html`，相簿順序和連結都符合 2.2 的排序結果。
- [x] 4.3 [after: 4.2] 實作 Album page shows a photo grid：`/<album-slug>/` 顯示標題、有寫才顯示的說明，以及依照片順序排列的縮圖，第 N 張縮圖連到 `/<album-slug>/N/`；驗證：建置後檢查測試相簿的 `index.html`，縮圖數量和照片數量相同，第三張縮圖連到 `/<album-slug>/3/`。
- [x] 4.4 [after: 4.3, 3.1] 依照「全螢幕看圖頁是每張照片各自一個靜態頁面」實作 Viewer page per photo 和 Keyboard navigation in the viewer：每張照片產生 `/<album-slug>/<position>/` 頁面，有符合螢幕大小的照片、回相簿連結，上一張和下一張連結（第一張沒有上一張、最後一張沒有下一張），以及 3.1 產生的拍攝參數；左右方向鍵切換照片，Esc 回到相簿，沒有目標連結的按鍵不做任何事；驗證：建置後檢查一本 3 張照片的測試相簿，三個看圖頁的連結都符合 spec 範例表格。方向鍵由 5.1 的擁有者驗收確認。
- [x] 4.5 [after: 4.4] 實作 Links respect the configured base path：所有站內連結都依照 Astro 的 `base` 設定產生；驗證：設定 `base: '/portfolio'` 後建置，首頁連到 `/portfolio/<album-slug>/`，看圖頁連到 `/portfolio/<album-slug>/2/`，檢查完再移除這項設定。
- [x] 4.6 [after: 4.5] 撰寫 README：說明如何新增相簿（資料夾命名、`album.yaml`、`cover.jpg`）、如何部署 `dist/` 到 Cloudflare Pages 或 GitHub Pages（包括 GitHub Pages 子路徑的 `base` 設定），並提醒公開 repository 會讓 `albums/` 裡的原始照片外流；驗證：代理人檢查 README 內容涵蓋上述每一項。

## 5. 擁有者驗收

- [x] 5.1 [after: 4.4] 擁有者執行 `npm run dev`，在瀏覽器走一遍「首頁 → 相簿 → 看圖」，並按左右方向鍵和 Esc；驗證：每一步都打開預期的頁面，最後一張照片按右方向鍵時停在原地。
- [x] 5.2 [after: 4.6] 擁有者照 README 的步驟，把一本自己的相簿放進 `albums/` 並執行 `npm run build`；驗證：建置成功，網站首頁出現這本相簿，`check-output` 沒有回報任何問題。

## 6. 審查後修正

- [x] 6.1 依照「快門速度依相機慣例顯示」修正拍攝參數的快門格式：0.4 秒顯示 `0.4s`、0.8 秒顯示 `0.8s`、1/3 秒顯示 `1/3s`；驗證：`tests/exif.test.js` 的格式表格新增這幾種情況並通過。
- [x] 6.2 Album folders with a date prefix 的網址名稱重複檢查改成不分大小寫和 Unicode 組合方式，`2025-04-kyoto` 和 `2026-10-Kyoto` 會讓建置失敗並列出兩個資料夾；驗證：`tests/albums.test.js` 新增的兩個測試通過。
- [x] 6.3 依照「預覽時相簿資料夾一有變動就重新載入」，讓 `npm run dev` 在 `albums/` 有變動時清除頁面快取並重新整理瀏覽器；驗證：手動啟動預覽，修改 album.yaml 標題後重新整理即顯示新標題，新增相簿資料夾後首頁即出現新相簿。
- [x] 6.4 補強 Published images are size-limited 的測試：建置輸出只能有轉換過的 `.webp` 圖片，且沒有任何檔案和原始照片完全相同；並測試看圖頁提供給鍵盤操作的上一張、下一張、相簿連結；驗證：`tests/site.test.js` 新測試通過，故意讓程式複製原圖或對調連結時測試會失敗。
