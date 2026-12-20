# 用 Telegram 收御書（選用）

想每天在 Telegram 收到御書，要建一個只屬於你的 bot。

1. 在 Telegram 找 [@BotFather](https://t.me/BotFather)，傳 `/newbot`，照它的問題取名字。
2. 它最後會給你兩樣東西：bot 的帳號（`@` 開頭，例如 `@my_gosho_bot`）和一串 token（像 `123456:ABC-...`）。token 等於 bot 的密碼，不要給別人。
3. 回到 Cloudflare 後台你的 Worker（[安裝說明](install.md)第 2 步部署的那個） → **Settings** → **Variables and Secrets**，加兩個：
   - Type **Secret**，名稱 `TELEGRAM_BOT_TOKEN`，值是那串 token。
   - Type **Text**，名稱 `TELEGRAM_BOT_USERNAME`，值是 bot 的帳號（`@` 可加可不加）。
4. 按 **Deploy**（或 Save）。
5. 回到你的網址，**登出再登入一次**。登入時程式會自動把 bot 接到你的網址。
6. 打開「設定」→「通知」，按「連結 Telegram」，照畫面在 Telegram 按「開始」。

接好之後，每天會照你選的時間收到一段，讀完才送下一段。在 Telegram 傳 `/pause` 暫停、`/resume` 恢復。

連結好之後，從 Telegram 的「讀這段」按鈕打開 app 不用再登入：Telegram 會帶一份用你的 bot token 簽過的身分資料，app 確認是你連結的那個 Telegram 帳號就直接讓你進來，別人的 Telegram 帳號打不開。

## 卡住了？

| 狀況 | 怎麼辦 |
|---|---|
| Telegram 收不到 | 確認第 3 步兩個設定都加了，而且加完之後有登出再登入一次 |

回到[安裝說明](install.md)。
