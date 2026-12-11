# 特戰英豪教學（GitHub Pages 版）

特戰英豪（Valorant）1 對 1 教練與 VOD 檢討的公開網站。單一 `index.html`（內嵌 CSS/JS、無外部依賴），教師資料在執行時從 `teachers.json` 載入，預約送出設定在 `config.json`。

## 啟用 GitHub Pages

1. 把本目錄的檔案推到 GitHub repo 的 `main` 分支根目錄（`index.html`、`teachers.json`、`config.json`，以及 `assets/` 若有照片）。
2. 到 repo 的 **Settings → Pages**。
3. **Build and deployment → Source** 選 **Deploy from a branch**，Branch 選 `main`、資料夾選 `/ (root)`，按 Save。
4. 等一兩分鐘，網址會是 `https://<你的帳號>.github.io/<repo 名稱>/`。

## 教師資料同步（teachers.json）

- 頁面每次開啟都會以 `teachers.json?v=<時間戳>` 重新抓取資料（避開快取），所以只要更新 repo 裡的 `teachers.json`，訪客重新整理就看到新資料，不需要重新發布整個頁面。
- 正式教師資料以 Muse 的「特戰英豪教學」空間為準：同步流程會讀取空間的教師清單，轉成 `teachers.json` 格式（欄位：`id, name, rank, role, agents, topics, rating, reviewCount, lessonsCount, experienceYears, pricePerHour, vodPricePerHour, courseTypes, weekdays, times, headline, intro, teachingStyle, accent, photo, isDemo`）後推回 repo。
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

## 檔案

- `index.html` — 頁面本體（繁體中文、深藍＋特戰紅、手機響應式）
- `teachers.json` — 教師資料（執行時載入）
- `config.json` — 預約轉發設定（`relayUrl`）
- `assets/` — 教師照片（選用）
