# 特戰英豪教學 × 陪玩店 — Discord Bot 設定步驟

完成後：網站預約會由 Bot 貼到你的 Discord 頻道，訊息下方有「✅ 完成接單（接單數 +1）」和「取消預約」按鈕。點完成 → GitHub 上陪玩師的接單數（或教師的授課堂數）自動 +1，訊息變成已完成狀態、按鈕消失。

## 1. 建立 Discord Bot

1. 開 https://discord.com/developers/applications → **New Application**，名稱隨意（例如「特戰英豪預約」）。
2. 左側 **Bot** → **Reset Token**，複製 Bot Token（等下要用，別貼到聊天）。
3. 左側 **General Information** 複製 **Public Key** 和 **Application ID**。
4. 左側 **OAuth2 → URL Generator**：Scopes 勾 `bot`；Bot Permissions 勾 `View Channel`、`Send Messages`、`Embed Links`。複製產生的網址開啟，把 Bot 邀請進你的伺服器。
5. 在 Discord 設定 → 進階 → 開啟「開發者模式」，對接收預約的頻道按右鍵 → **複製頻道 ID**。

## 2. 建立 GitHub 權杖（給 Worker 改接單數用）

到 https://github.com/settings/personal-access-tokens/new 建一把 fine-grained 權杖：Repository access 選 Only select repositories → 勾 `rzk188-zz/vlr`；Repository permissions → Contents 改 **Read and write**。複製權杖（別貼到聊天）。

## 3. 部署 Cloudflare Worker

1. 註冊/登入 https://dash.cloudflare.com → **Workers & Pages → Create → Worker**，名稱 `vlr-discord-worker`，先 Deploy。
2. 進 Worker → **Edit code**，把 `worker.js` 全部內容貼上覆蓋，Deploy。
   （或用 wrangler：`wrangler deploy`）
3. Worker → **Settings → Variables and Secrets**，新增 4 個 Secret：
   - `DISCORD_BOT_TOKEN`：步驟 1 的 Bot Token
   - `DISCORD_PUBLIC_KEY`：步驟 1 的 Public Key
   - `DISCORD_CHANNEL_ID`：步驟 1 的頻道 ID
   - `GITHUB_TOKEN`：步驟 2 的權杖
4. 記下 Worker 網址（形如 `https://vlr-discord-worker.<你的帳號>.workers.dev`）。

## 4. 設定 Discord 互動端點

回 Discord Developer Portal → 你的 Application → **General Information** → **Interactions Endpoint URL** 填：

```
https://vlr-discord-worker.<你的帳號>.workers.dev/interactions
```

按 Save（Discord 會自動測試，成功才存得起來；失敗通常是 Public Key 或 Worker 沒部署好）。

## 5. 接上網站

把 Worker 網址傳給助理（或自己到網站後臺「預約通知設定」填入）：

```
https://vlr-discord-worker.<你的帳號>.workers.dev/booking
```

之後網站預約就會走 Bot 通知。測試：到網站預約一位陪玩師 → Discord 頻道出現訊息 → 點「完成接單」→ 訊息變已完成、網站上接單數 +1。

## 注意

- Bot Token 和 GitHub 權杖只填在 Cloudflare Secrets，不要貼到聊天或寫進程式碼。
- 按鈕點過一次就消失，不會重複計算。
- 免費方案額度（每天 10 萬次請求）對這個用途綽綽有餘。
