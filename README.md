# 攝影作品集

用電腦裡的照片資料夾產生的靜態網站。每個資料夾就是一本相簿，執行建置後會產生可以直接放上網的網站檔案。

- 首頁：所有相簿的封面，最新的在最前面
- 相簿頁：這本相簿的照片縮圖
- 看圖頁：全螢幕顯示一張照片，可以按上一張、下一張（鍵盤左右鍵也可以，Esc 回到相簿），並顯示相機、鏡頭、光圈、快門、ISO

## 需要的環境

- Node.js 22.23.4 以上（22 版長期支援版即可）

第一次使用先安裝套件：

```sh
npm install
```

## 常用指令

| 指令 | 用途 |
|---|---|
| `npm run dev` | 在本機預覽網站，終端機會顯示網址 |
| `npm run build` | 產生網站到 `dist/`，並自動執行輸出檢查 |
| `npm run preview` | 預覽 `dist/` 裡建置好的網站 |
| `npm run deploy` | 建置、檢查並發布到 GitHub Pages（見下方「發布到 GitHub Pages」） |
| `npm test` | 執行自動測試 |

## 新增一本相簿

1. 在 `albums/` 底下建立一個資料夾，名稱用日期開頭：
   - `2026-10-kyoto`（年-月-名稱）
   - `2026-10-05-taitung-coast`（年-月-日-名稱）
2. 把照片放進去。支援 `.jpg`、`.jpeg`、`.png`、`.webp`（大小寫都可以）。
3. 執行 `npm run build`。

### 規則

- **順序**：相簿依日期排序，最新的在前。只寫年月的，當作該月 1 號。日期相同時依資料夾名稱排序。
- **網址**：資料夾名稱去掉日期，就是相簿的網址。例如 `2026-10-kyoto` 的網址是 `/kyoto/`。兩本相簿去掉日期後名稱一樣時，建置會失敗並列出這兩個資料夾，請改掉其中一個。
- **照片順序**：依檔名排序，而且會照數字大小排，所以 `2.jpg` 在 `10.jpg` 前面。
- **封面**：把想當封面的照片改名為 `cover.jpg`。沒有的話，用檔名排第一的照片。`cover.jpg` 也會出現在相簿裡。
- **沒有照片的資料夾**：會被略過，建置時顯示警告。
- 資料夾名稱沒有日期開頭時，建置會失敗並告訴你是哪個資料夾。

### 標題和說明（可省略）

在相簿資料夾裡放一個 `album.yaml`：

```yaml
title: 京都の秋
description: 三天兩夜的紅葉
```

- 沒有這個檔案或沒寫 `title`：標題用網址名稱（例如 `kyoto`）。
- 沒寫 `description`：不顯示說明。
- 格式寫錯時，建置會失敗並告訴你是哪個檔案。

## 照片會怎麼處理

- 看圖頁用的圖片縮到長邊 2048 像素，縮圖縮到長邊 800 像素。比這更小的照片不會被放大。
- 公開的圖片會移除所有附加資訊（EXIF、XMP、IPTC），**GPS 位置也一起移除**。
- 拍攝參數只在建置時從原檔讀取相機、鏡頭、光圈、快門、ISO，寫成網頁上的文字。
- 原始照片不會被放進網站。

每次 `npm run build` 最後都會執行 `scripts/check-output.mjs`，檢查 `dist/` 裡的每一張圖片。只要有圖片超過 2048 像素或帶有 GPS 資訊，建置就會失敗，並列出有問題的檔案。看到這個錯誤時，請不要發布；`npm run deploy` 也會自動停止。

## 發布到 GitHub Pages

網站發布在 **https://anjoy444.github.io/photos/**（GitHub repository：`anjoy444/photos`）。做法是**在自己電腦建置，只上傳完成的網站**：

```
你的電腦                                   GitHub repository anjoy444/photos
albums/ 原始照片 ──(不會上傳)                 main 分支：原始碼（沒有照片）
npm run deploy ── 建置 → 檢查 → 上傳 dist/ ──▶ gh-pages 分支：網站檔案 → GitHub Pages
```

- `albums/` 已在 `.gitignore` 裡排除，原始照片（完整解析度、可能帶有 GPS）**永遠不會被推送到 GitHub**。
- 上傳的只有通過輸出檢查的 `dist/`：圖片最大 2048 像素、沒有 GPS、沒有原始照片。
- 只有放著照片的這台電腦能發布網站；換電腦時要把 `albums/` 一起複製過去。

### 第一次設定

1. **建立 repository**（已完成）：GitHub 上的**公開** repository `anjoy444/photos`。
2. **讓電腦可以推送到 GitHub**：最簡單的是安裝 GitHub Desktop 並登入；也可以設定 SSH key。
3. **連結 repository 並推送原始碼**（在專案資料夾執行）：
   ```sh
   git branch -M main
   git remote add origin https://github.com/anjoy444/photos.git
   git push -u origin main
   ```
4. **發布網站**：
   ```sh
   npm run deploy
   ```
5. **開啟 GitHub Pages**：到 repository 的 **Settings → Pages**，「Source」選 **Deploy from a branch**，分支選 **`gh-pages`**、資料夾選 **`/ (root)`**，按 Save。
6. 等幾分鐘後打開 https://anjoy444.github.io/photos/ 。

### 之後更新網站

新增或修改相簿後，執行：

```sh
npm run deploy
```

它會依序做三件事，任何一步失敗都**不會上傳**：

1. `npm run build` 建置網站並執行輸出檢查
2. 上傳前再檢查一次 `dist/`（必須有 `index.html`，且所有圖片通過檢查）
3. 把 `dist/` 推送到 `gh-pages` 分支

修改程式碼後，記得另外 commit 並 `git push`，原始碼才會更新到 GitHub。

### 常見問題

- **網站沒有圖片、沒有樣式**：確認 `gh-pages` 分支裡有 `.nojekyll` 檔案。它來自 `public/.nojekyll`，請不要刪除；少了它，GitHub Pages 會略過放圖片和樣式的 `_astro/` 資料夾。
- **發布失敗並提到 remote 或權限**：確認已執行上面第 3 步的 `git remote add origin`，而且這台電腦可以推送到 GitHub。
- **網址和子路徑**：GitHub Pages 會把 repository `photos` 放在 `/photos/` 底下，所以 `astro.config.mjs` 已設定 `base: '/photos'`，所有站內連結和圖片網址都會自動加上這個子路徑。在本機用 `npm run dev` 預覽時，網址也會是 `http://localhost:4321/photos/`。如果之後改了 repository 名稱，`base` 也要改成新名稱。
- 建置時如果環境變數裡有 `BASE_URL`，Astro 會用它取代 `base` 設定，請不要設定這個變數。

## 專案結構

```
albums/                  原始照片（一個資料夾一本相簿，不會進 git）
src/lib/albums.js        掃描相簿資料夾：命名、排序、封面、album.yaml
src/lib/exif.js          讀取並格式化拍攝參數（不讀 GPS）
src/lib/sizing.js        計算縮圖尺寸
src/lib/gallery.js       建置時產生縮小、去除附加資訊的圖片
src/lib/check-output.js  建置後的輸出檢查
src/lib/deploy.js        發布前的檢查與上傳
src/pages/               首頁、相簿頁、看圖頁
scripts/check-output.mjs 輸出檢查指令
scripts/deploy.mjs       發布指令（npm run deploy 會呼叫）
public/.nojekyll         讓 GitHub Pages 正常提供 _astro/ 資料夾
tests/                   自動測試
```
