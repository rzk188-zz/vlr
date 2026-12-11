# 特戰英豪教學（GitHub Pages 版）

特戰英豪（Valorant）1 對 1 教練與 VOD 檢討的公開網站。單一 `index.html`（內嵌 CSS/JS、無外部依賴），教師資料在執行時從 `teachers.json` 載入，預約送出設定在 `config.json`。

## 啟用 GitHub Pages

1. 把本目錄的檔案推到 GitHub repo 的 `main` 分支根目錄（`index.html`、`teachers.json`、`config.json`，以及 `assets/` 若有照片）。
2. 到 repo 的 **Settings → Pages**。
3. **Build and deployment → Source** 選 **Deploy from a branch**，Branch 選 `main`、資料夾選 `/ (root)`，按 Save。
4. 等一兩分鐘，網址會是 `https://<你的帳號>.github.io/<repo 名稱>/`。

## 教師資料同步（teachers.json）

- 頁面每次開啟都會以 `teachers.json?v=<時間戳>` 重新抓取資料（避開快取），所以只要更新 repo 裡的 `teachers.json`，訪客重新整理就看到新資料，不需要重新發布整個頁面。
- 教師資料可直接用後臺編輯器（`admin.html`）修改並發布，欄位為：`id, name, rank, role, agents, topics, rating, reviewCount, lessonsCount, experienceYears, pricePerHour, vodPricePerHour, courseTypes, weekdays, times, headline, intro, teachingStyle, accent, photo, isDemo`。網站文字在 `site.json`，同樣可用後臺編輯。
- `weekdays` 用 0–6 表示週日到週六；`vodPricePerHour` 為 `null` 時，VOD 價格自動沿用 `pricePerHour`。
- `photo` 可放圖片網址；為 `null` 時卡片顯示代表色＋名字首字佔位圖。照片若放在 repo 的 `assets/`，`photo` 填相對路徑（例如 `assets/teacher-mira.jpg`）即可。

## 預約通知（Discord via Apps Script）

`config.json` 的 `relayUrl` 控制預約送出方式：

- **留空**：頁面產生預約訊息文字，讓用戶複製後傳給教練（備援模式）。
- **填入 Apps Script 網路應用程式網址**：用戶按「送出預約」後，頁面會把預約 JSON 直接送到該網址，由 Apps Script 驗證後推送 Discord 通知到教練頻道，用戶不用複製任何東西。

設定步驟：

1. 依 `valorant-booking-relay/apps-script/Code.gs` 的程式碼，在 [script.google.com](https://script.google.com) 建立專案並貼上程式碼。
2. 在「專案設定 → 指令碼屬性」新增 `DISCORD_WEBHOOK_URL`，值填 Discord 頻道的 Webhook 網址（Webhook 只存在 Google 那邊，不會出現在公開頁面）。
3. 「部署 → 新增部署作業 → 網路應用程式」：執行身分選「我」、存取權選「所有人」，複製部署後的網址（`https://script.google.com/macros/s/.../exec`）。
4. 把網址填入 `config.json` 的 `relayUrl` 並推回 repo，預約通知即生效。

## 後臺編輯器（admin.html）

不用改程式碼就能更新網站內容：開 `https://<你的帳號>.github.io/<repo 名稱>/admin.html`（本站為 <https://rzk188-zz.github.io/vlr/admin.html>），連接 GitHub 後即可編輯，按「發布到網站」直接提交到 repo，GitHub Pages 約 1 分鐘後更新。

### 第一次使用：建立 Token

1. 開 [GitHub 建立 Token 頁面](https://github.com/settings/personal-access-tokens/new)（Fine-grained personal access token）。
2. Repository access 選 **Only select repositories**，勾選 `rzk188-zz/vlr`。
3. Permissions → Repository permissions → **Contents** 設為 **Read and write**。
4. 按 Generate token，把 Token 貼到後臺編輯器的連接欄位。

### 可以編輯什麼

- **教師**：新增、複製、刪除、排序；姓名、牌位、角色、主玩特務、專長、評分、價格（1 對 1／VOD）、課型、開課星期與時段、介紹、教學風格、代表色、示範標示；照片可直接上傳（自動縮小至寬 900px，存到 repo 的 `assets/`）。
- **網站文字**（`site.json`）：主標題、副標題、示範提示橫幅、頁尾、「會練到的六件事」、兩種上課方式、上課步驟、常見問題。
- **預約設定**（`config.json`）：Discord 預約轉發網址（`relayUrl`）。

### 安全注意事項

- Token 只存在你這台裝置瀏覽器的 localStorage，只會送到 `api.github.com`，不會傳到其他地方，也不會出現在網站檔案裡。
- Token 權限請只給 `rzk188-zz/vlr` 這一個 repo 的 Contents 讀寫；不要用權限過大的 Token。
- 請勿在公用電腦使用後臺；用完請按「登出」，並可到 GitHub 的 Token 設定刪除該 Token。
- 後臺網址本身是公開的，但沒有 Token 無法讀寫任何資料；所有變更都以 Git commit 形式留在 repo 歷史裡，可追溯與還原。

## 檔案

- `index.html` — 頁面本體（繁體中文、深藍＋特戰紅、手機響應式）
- `admin.html` — 後臺編輯器（連接 GitHub 後編輯並直接發布）
- `teachers.json` — 教師資料（執行時載入）
- `site.json` — 網站文字（主標題、六件事、課型、步驟、常見問題、頁尾；載入失敗時頁面使用內建預設文字）
- `config.json` — 預約轉發設定（`relayUrl`）
- `assets/` — 教師照片（後臺上傳的照片存放在這裡）
