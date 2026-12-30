## 1. 分類和網站資料

- [x] 1.1 實作「分類固定為三個，寫在 album.yaml 的 category」：新增 src/lib/categories.js 定義 Fixed category list（商業拍攝 `commercial`、活動紀錄 `events`、婚禮 `wedding`，依此順序）；`parseAlbumMeta` 讀取必填的 `category`，`scanAlbums` 回傳的每本相簿帶 `category`（網址名稱），有照片但沒有 `album.yaml`、沒寫 `category` 或值不在三者之中時丟出 `AlbumError`，訊息寫出資料夾或檔案並列出三個可用值，沒有照片的資料夾照舊只警告（Album file with title, description and category，原名 Optional album title and description file）。tests/helpers/site.js 的測試相簿同時補上 `album.yaml` 和分類，讓既有的建置測試繼續通過。驗證：tests/albums.test.js 和 tests/scan.test.js 新增的案例涵蓋規格「category validation」表格的每一列，以及「Albums grouped by category」；`npm test` 全部通過。
- [x] 1.2 [after: 1.1] 實作「相簿網址不能和分類頁、關於頁相同」（Album slugs stay clear of site pages）：相簿網址名稱等於 `commercial`、`events`、`wedding` 或 `about` 時，不分大小寫和 Unicode 組合方式，建置失敗並寫出資料夾名稱。驗證：tests/albums.test.js 涵蓋規格「reserved slugs」表格的三列；`npm test` 通過。
- [x] 1.3 實作「網站名稱和自我介紹寫在 site.yaml」：新增 src/lib/site.js 讀取專案根目錄的 `site.yaml`（Site profile file），路徑可用環境變數 `SITE_FILE` 覆寫，做法比照 astro.config.mjs 處理 `ALBUMS_DIR` 的方式；`instagram` 去掉開頭的 `@` 後組成 `https://www.instagram.com/<帳號>/`（Instagram handle normalization）；新增只有 `name: 攝影作品集` 的 `site.yaml`。驗證：新增 tests/site-profile.test.js，涵蓋「profile validation」和「handle forms」表格的每一列；`npm test` 通過。

## 2. 頁面

- [x] 2.1 [after: 1.1, 1.3] 在 src/layouts/Base.astro 做 Site menu on every page：選單先放 `site.yaml` 的名稱並連到首頁，接著是有相簿的分類，依分類順序，`site.yaml` 有 `about` 時最後是「關於」；瀏覽器標題的網站名稱改用 `site.yaml` 的 `name`。tests/helpers/site.js 的測試資料要有兩個分類有相簿、婚禮沒有相簿、活動紀錄有兩本相簿，並寫入一份測試用的 `site.yaml`，透過 `SITE_FILE` 傳給建置。驗證：tests/site.test.js 新增選單測試，涵蓋「Menu contents」和「No about text」兩個情境；`npm test` 通過。
- [x] 2.2 [after: 2.1] 實作「首頁的分類入口用最新相簿的封面」（Home page shows category entrances，原名 Home page lists album covers）：src/pages/index.astro 顯示名稱、有寫時的 `tagline`，以及有相簿的分類入口，每個入口用該分類最新相簿封面的大圖，連到 `/<分類網址名稱>/`。驗證：tests/site.test.js 的首頁測試改寫成「Visitor opens the home page」和「Entrance image」兩個情境；`npm test` 通過。
- [x] 2.3 [after: 2.2] 實作「分類頁和相簿頁共用一個網址路由」：把 src/pages/[album]/index.astro 改成 src/pages/[slug]/index.astro，`getStaticPaths` 同時產生有相簿的分類頁和每本相簿頁，並刪除 src/pages/[album]/[photo].astro，移除 Viewer page per photo。分類頁的內容放在 src/components/ 底下（Category page lists its albums：封面縮圖、標題、年份、最新的在前）；相簿頁改成照片的大圖由上往下排，每張有 `alt`，接著是同分類其他相簿，最多 8 本，最後是「回到頂端」（Album page stacks every photo，原名 Album page shows a photo grid）。驗證：tests/site.test.js 刪除看圖頁測試，新增「Visitor opens a category」「Empty category」「Visitor opens an album」「Only album in its category」「other albums list size」的測試，並確認建置結果沒有 `/<相簿>/<數字>/` 頁面；`npm test` 通過。
- [x] 2.4 [after: 2.3] 實作「移除看圖頁、鍵盤切換和拍攝參數」和「快門速度格式隨拍攝參數一起移除」：刪除 src/lib/keys.js、tests/keys.test.js（Keyboard navigation in the viewer）、src/lib/exif.js、tests/exif.test.js（Camera settings shown in the viewer）；src/lib/gallery.js 不再讀拍攝參數；Base.astro 的 `bare` 選項和 src/styles/global.css 裡看圖頁的樣式一併刪除；`exifr` 套件保留給 src/lib/check-output.js 使用。驗證：搜尋 src 和 tests 找不到 `readCameraSettings`、`cameraSettingsText`、`targetForKey`、`viewer-`；`npm test` 和 `npm run build` 都通過。
- [x] 2.5 [after: 2.1] 實作 About page：在 src/pages/[slug]/index.astro 加入關於頁（`kind` 為 `about`），內容放在 src/components/AboutPage.astro，只有 `site.yaml` 有 `about` 時才產生 `/about/`，依空行分段，有 `instagram` 時顯示 Instagram 連結，有 `email` 時顯示 `mailto:` 連結。驗證：tests/site.test.js 新增「Full profile」和「No about text」兩個情境的測試；`npm test` 通過。
- [x] 2.6 [after: 2.3, 2.5] 更新 Links respect the configured base path 的測試：用 `--base /portfolio` 建置時，首頁連到 `/portfolio/events/`、分類頁連到 `/portfolio/kyoto/`、選單連到 `/portfolio/about/`；用專案設定建置時，所有連結和圖片都在 `/photos/` 之下，並依 site-deployment 的 Site is served under the photos path 更新「kyoto album links」範例：首頁連到 `/photos/events/`、分類頁連到 `/photos/kyoto/`、相簿頁的圖片網址都在 `/photos/` 之下。驗證：tests/site.test.js 的「Sub-path deployment」測試和「Built with the project configuration」測試通過。
- [x] 2.7 [after: 2.3] 依「只公開縮小過的照片，用途改成新的頁面」更新 Published images are size-limited 的測試：相簿頁的照片和首頁入口用大圖（長邊 2048 像素以內），分類頁封面和其他作品用縮圖（800 像素以內），原本的 EXIF、GPS、外流檢查測試保留。驗證：tests/site.test.js 用規格「resize results」表格的尺寸檢查相簿頁和分類頁的 `width`、`height`；`npm test` 通過。

## 3. 文件和照片資料

- [x] 3.1 [after: 2.4, 2.5] 更新 README.md：網站頁面的說明改成首頁、分類頁、相簿頁、關於頁；「新增一本相簿」加上必須寫 `category` 以及三個可用值；新增 `site.yaml` 各欄位的說明；說明相簿網址不能叫 `commercial`、`events`、`wedding`、`about`，以及舊的看圖頁網址已經失效；刪除拍攝參數和鍵盤操作的說明。驗證：內容審閱，確認 README.md 和 design.md 的 Implementation Contract 一致，而且沒有提到已刪除的看圖頁功能。
- [x] 3.2 [after: 2.3] 在擁有者電腦上的 albums/2026-11-still-life/album.yaml 加上 `category: 商業拍攝`，保留原本的 `title` 和 `description`。驗證：`npm run build` 成功，產生 `dist/commercial/index.html` 和 `dist/still-life/index.html`，外流檢查通過。

## 4. 擁有者確認

- [ ] 4.1 [after: 2.6, 2.7, 3.2, 5.3, 6.3, 7.6] 擁有者填好 `site.yaml` 的 `name`、`tagline`、`about`、`instagram`、`email`，執行 `npm run dev` 在瀏覽器打開終端機顯示的網址。驗證：首頁看得到名稱、介紹和「商業拍攝」入口；選單有「商業拍攝」和「關於」；點入口進到分類頁，看得到「靜物」和年份 2026；點進去看到 5 張照片往下排，最下面有「回到頂端」；關於頁的 Instagram 和 email 連結都打得開；外觀和參考網站 `https://huivisual11.myportfolio.com/lookbook` 並排比較時，底色、文字顏色、網站名稱和選單的字體、封面格子的比例和滑過去的效果都相近；分類頁和相簿頁的左欄版面和 `https://aaurastudio.com/` 並排比較時，左欄位置、直排選單和 3 欄橫式封面格子相近。
- [ ] 4.2 [after: 4.1] 擁有者執行 `npm run deploy`。驗證：`https://anjoy444.github.io/photos/` 顯示新的首頁，`https://anjoy444.github.io/photos/commercial/` 和 `https://anjoy444.github.io/photos/still-life/` 都打得開。

## 5. 外觀

- [x] 5.1 [after: 2.5] 實作 Menu marks the current page：src/lib/menu.js 依目前頁面標出選單項目（分類頁標該分類、相簿頁標相簿所屬的分類、關於頁標「關於」、首頁不標），src/layouts/Base.astro 在該連結加上 `aria-current="page"`。驗證：tests/menu.test.js 涵蓋「Current page on each kind of page」的 current page examples 每一列；tests/site.test.js 檢查 `/events/`、`/kyoto/`、`/about/`、`/` 建置結果的 `aria-current`；`npm test` 通過。
- [x] 5.2 [after: 5.1] 依「外觀採用參考網站的顏色、字體和格子比例」改 src/styles/global.css 的顏色和字體：白底 `#fff`、文字 `#282828`、次要文字 `#999`；網站名稱用襯線字、粗體、全大寫、置中；選單和內文用無襯線字，選單 16px 全大寫，`aria-current="page"` 的連結用粗體；`color-scheme` 改成 light。驗證：內容審閱，逐項對照決定裡的數值表；`npm test` 和 `npm run build` 通過。擁有者的外觀確認在 4.1。
- [x] 5.3 [after: 5.2] 依同一個決定改作品格子和回到頂端的樣式：分類頁和其他作品的封面一排 4 欄、間距 12px、直式 3:4，寬度 900px 以下 2 欄、540px 以下 1 欄；滑過去（含鍵盤聚焦）蓋上 `#222`、不透明度 0.9 的深色層，標題和年份以白字置中顯示；首頁分類入口維持直式 3:4、白字名稱；「回到頂端」改成右下角固定的 60px 圓形按鈕，仍然是連到 `#top` 的一般連結。驗證：內容審閱，對照數值表；tests/site.test.js 既有的分類頁、相簿頁測試仍然通過（標題、年份、`a.back-to-top` 的 `href` 不變）；`npm test` 和 `npm run build` 通過。擁有者的外觀確認在 4.1。

## 6. 分類顯示名稱和示意相簿

- [x] 6.1 [after: 5.3] 依「分類固定為三個，寫在 album.yaml 的 category」更新後的對照表，在 src/lib/categories.js 為每個分類加上顯示名稱（商業拍攝｜WORK、活動紀錄｜EVENT、婚紗｜WEDDING），第三個分類的 `category` 值從「婚禮」改成「婚紗」；選單、首頁入口、分類頁標題和分類頁的瀏覽器分頁標題都改用顯示名稱（Fixed category list 的 Category labels）。驗證：tests/categories.test.js 涵蓋「Category labels」；tests/menu.test.js 和 tests/site.test.js 的選單、首頁、分類頁、目前頁面標記的預期值改成顯示名稱；寫 `category: 婚禮` 的 `album.yaml` 會建置失敗；`npm test` 通過。
- [x] 6.2 [after: 6.1] 在擁有者電腦上新增兩本示意相簿，各放一張從 albums/2026-11-still-life/ 複製的照片：`albums/2026-12-event-sample/`（`title: 活動示意`、`category: 活動紀錄`）和 `albums/2026-12-wedding-sample/`（`title: 婚紗示意`、`category: 婚紗`）。這兩本只在擁有者電腦上，不進 git。驗證：`npm run build` 成功，產生 `dist/events/index.html`、`dist/wedding/index.html`、`dist/event-sample/index.html`、`dist/wedding-sample/index.html`，外流檢查通過。
- [x] 6.3 [after: 6.1] 更新 README.md：`category` 可以寫的值改成「商業拍攝」「活動紀錄」「婚紗」，並說明網站上顯示的名稱。驗證：內容審閱，README.md 裡沒有「婚禮」，分類的值和顯示名稱和 design.md 的對照表一致。

## 7. 分類頁和相簿頁的左欄版面

- [x] 7.1 [after: 6.1] 實作「分類頁和相簿頁用左欄版面」的頁面切換：src/layouts/Base.astro 接受版面選項，分類頁和相簿頁在 `<body>` 加上 `layout-sidebar` class，首頁和關於頁不加；兩種版面的選單連結、順序和 `aria-current="page"` 標記相同。驗證：tests/site.test.js 檢查 `/events/` 和 `/kyoto/` 的 `<body>` 有 `layout-sidebar`、`/` 和 `/about/` 沒有，既有的選單和目前頁面測試在兩種版面都通過；`npm test` 通過。
- [x] 7.2 [after: 7.1] 依同一個決定的數值表改 src/styles/global.css 和 src/components/AlbumCard.astro：`layout-sidebar` 時左欄寬 280px 固定在左側、名稱在上、選單直排，目前頁面粗體深灰、其他灰色；作品封面一排 3 欄、間距 10px、橫式 5:4，名稱 13px 粗體和灰色年份在封面下方，拿掉深色遮罩；900px 以下左欄移到上方、選單橫排，作品 2 欄，540px 以下 1 欄。驗證：內容審閱，對照數值表；用無頭 Chrome 截分類頁和相簿頁的 1440px 寬畫面檢查版面；tests/site.test.js 既有的分類頁測試（`.album-title`、`.album-year`、連結）仍然通過；`npm test` 和 `npm run build` 通過。擁有者的外觀確認在 4.1。
- [x] 7.3 [after: 7.2] 依「分類頁和相簿頁用左欄版面」更新後的「作品名稱」一列，恢復封面的深色遮罩：3 欄橫式 5:4 格子不變；有滑鼠的裝置平常不顯示標題和年份，滑過去或鍵盤聚焦時蓋上 `#222`、不透明度 0.9 的深色層並以白字置中顯示；沒有滑鼠的裝置把標題和年份放在封面下方。驗證：內容審閱，對照數值表；tests/site.test.js 既有的分類頁測試（`.album-title`、`.album-year`、連結）仍然通過；`npm test` 和 `npm run build` 通過。擁有者的外觀確認在 4.1。
- [x] 7.4 [after: 7.3] 依「分類頁和相簿頁用左欄版面」，分類頁右側的分類標題（`.category-heading`）改成畫面上不顯示、螢幕閱讀器讀得到，作品格子從右側最上方開始。驗證：用無頭 Chrome 截 `/photos/events/` 的 1440px 寬畫面，右側沒有分類標題；tests/site.test.js 的「Visitor opens a category」測試仍然讀得到 `.category-heading` 的分類名稱；`npm test` 通過。
- [x] 7.5 [after: 7.4] 依「分類頁和相簿頁用左欄版面」更新後的切換規則，關於頁也加上 `layout-sidebar`；首頁仍然不加。擁有者的 `site.yaml` 加上 `about` 自我介紹（三段），讓關於頁和選單的「關於」出現。驗證：tests/site.test.js 的版面測試改成 `/about/` 有 `layout-sidebar`、`/` 沒有；`npm test` 通過；`npm run build` 產生 `dist/about/index.html`，內容有三段自我介紹、連到 `https://www.instagram.com/yanvitar/` 和 `mailto:anjoy444@gmail.com` 的連結。
- [x] 7.6 [after: 7.5] 依「Site menu on every page」和「Menu marks the current page」，選單的關於連結改名為 `關於｜ABOUT`，關於頁標題（`.about-heading`）和瀏覽器分頁標題也改成 `關於｜ABOUT`；網址仍是 `/about/`。驗證：tests/menu.test.js 和 tests/site.test.js 的選單與目前頁面測試改成預期 `關於｜ABOUT`，先失敗再通過；`npm test` 和 `npm run build` 通過。
