# 登入方式（選用）

平常用鑰匙登入。這裡有兩種更方便的方式，都是選用：在 app 裡新增 passkey（建議），或用 Cloudflare Access 的 email 驗證碼。

## 用 Face ID 或指紋登入（建議）

每次都貼鑰匙很麻煩。在 app 裡新增一個 passkey，之後用 Face ID、指紋或裝置密碼就能登入。不用另外申請帳號，也不用改 Cloudflare 的設定。

1. 先用鑰匙登入，打開「設定」→「登入方式」。
2. 按「**新增 passkey**」，照手機或電腦的提示存起來。
3. 登出試試看：登入頁會多一個「**用 passkey 登入**」。

- **其他裝置**：iPhone、iPad、Mac 用同一個 Apple 帳號，或 Android 用同一個 Google 帳號，passkey 通常會自動同步。沒有同步的裝置，先用鑰匙登入，再新增一個。
- **鑰匙還是要留著**：passkey 不見了，或換到沒有同步的裝置時，要用鑰匙登入。
- **passkey 跟著網址走**：想用自己的網域，先換好再新增。之後換了網址，舊的 passkey 在新網址不能用，用鑰匙登入後重新新增就好。
- **手機不見了**：到「設定」→「登入方式」刪掉那個 passkey。已經登入的裝置不會因此登出，要全部登出就換一把鑰匙（[安裝說明](install.md)第 3 步）。

## 另一種登入方式：Cloudflare Access（選用）

已經照上面新增 passkey 的話，這段可以跳過。想用 email 驗證碼登入時才需要。

用 Cloudflare 的 Access 可以改成用存在 Cloudflare 的 passkey（Face ID、Touch ID 或裝置密碼）登入，或是「輸入 email，收信拿 6 位數驗證碼」登入。兩種都只有你的 email 進得來。鑰匙還是要留著（其他祕密都是從它算出來的），也可以當備用登入方式。

Access 只擋**登入那一個路徑**（`/api/sign-in/access`）。通過之後，app 自己給你一個 30 天的登入狀態，所以網站其他頁、Telegram 的「讀這段」、bot 的 webhook 和排程都不經過 Access，不用另外設放行規則。

> 不要用 Worker 設定頁裡那個一鍵「Enable Cloudflare Access」。它會擋住整個 Worker，連 Telegram 和 bot 的 webhook 也一起擋掉。

1. **開 Zero Trust**：Cloudflare 後台左邊選 **Zero Trust**，取一個 team name（例如 `myteam`，之後的登入頁會在 `myteam.cloudflareaccess.com`）。方案選 **Free**（最多 50 位使用者免費）。依照 Cloudflare 官方文件，選 Free 也要先填付款資料，但不會收費。
2. **加登入方式**：到 Zero Trust → **Integrations** → **Identity providers**，新增 **Passkeys** 和 **One-time PIN**（email 驗證碼）。已經在列表上的不用再加。
3. **建一個只擋登入路徑的應用程式**：Zero Trust → **Access** → **Applications** → 新增一個 **Self-hosted** 應用程式。
   - 網域填你的 Worker 網址（例如 `gosho-daily.你的子網域.workers.dev`），**路徑填 `api/sign-in/access`**。
   - Session duration 建議 24 小時就好：Access 只在登入那一下用到，app 自己的登入會維持 30 天。
   - 登入方式只勾 Passkeys 和 One-time PIN。
   - 政策（Policy）選 **Allow**，Include 選 **Emails**，填你自己的 email。只填你自己。
4. **複製 AUD**：存好後打開這個應用程式，複製 **Application Audience (AUD) Tag**。
5. **告訴 app**：回到 Workers & Pages → 你的 Worker → **Settings** → **Variables and Secrets**，加三個 **Text** 變數，然後按 **Deploy**（或 Save）：
   - `ACCESS_TEAM_DOMAIN`：你的 team name，例如 `myteam`（填 `myteam.cloudflareaccess.com` 也可以）。
   - `ACCESS_AUD`：第 4 步複製的 AUD。
   - `OWNER_EMAIL`：你的 email，要跟第 3 步政策裡填的一樣。
6. **試試看**：開一個無痕視窗打開你的網址。它會跳到 Cloudflare 的登入頁，輸入 email、到信箱拿驗證碼，貼上之後就回到 app 了。
7. **建立 Cloudflare 的 passkey**：跟上面在 app 裡新增的不是同一個。前面只是允許用 passkey，你自己的還要建一次。用平常的瀏覽器視窗打開你的網址（還在登入狀態的話先登出，再按「用 Cloudflare Access 登入」）：
   1. 如果自動跳出 passkey 視窗，先取消。
   2. 不要填 email 輸入框，那是收驗證碼用的。按 **Sign in with a passkey** → **Don't have a passkey? Set one up**。
   3. 用 email 驗證碼確認身分，取個名字，按 **Add passkey**，照裝置的提示存起來。
   4. 按 **Back to sign in**，用剛建好的 passkey 登入。

app 會自己再檢查一次 Access 給的身分（簽章、AUD、email），email 不是 `OWNER_EMAIL` 就不讓進。設好之後，如果沒有照上面新增 passkey，登入頁會直接帶你去 Cloudflare 的登入頁；想用鑰匙登入，打開 `你的網址/login?method=key`。登出之後也會停在鑰匙登入頁，按「用 Cloudflare Access 登入」就能再進來。

## 卡住了？

| 狀況 | 怎麼辦 |
|---|---|
| 登入頁沒有「用 passkey 登入」 | 還沒新增、換過鑰匙或換過網址都會這樣。用鑰匙登入，到「設定」→「登入方式」看原因，再新增一個 |
| 登入頁說「沒有收到 Cloudflare Access 的登入資料」 | Access 應用程式的路徑要是 `api/sign-in/access`，`ACCESS_AUD` 要跟那個應用程式的 AUD 一樣。先用鑰匙登入 |
| 登入頁說「這個 email 不是這個網站的擁有者」 | `OWNER_EMAIL` 要跟你收驗證碼的 email 一樣 |

回到[安裝說明](install.md)。
