# 安裝說明：架一個只給自己用的讀御書 app

裝好之後，你會有一個自己的網址，每天照你選的時間送一段御書到 Telegram、LINE 或 Email（都是選用），也可以直接在網站上讀。

不用會寫程式，跟著點就好，大約 15 分鐘。全部免費。

## 先準備帳號

| 帳號 | 做什麼 | 費用 |
|---|---|---|
| [GitHub](https://github.com/signup) | 放你自己的那一份程式 | 免費 |
| [Cloudflare](https://dash.cloudflare.com/sign-up) | 執行程式、存資料的地方 | 免費 |
| [Telegram](https://telegram.org)（選用） | 每天收到御書 | 免費 |
| [Resend](https://resend.com/signup)（選用） | 每天用 Email 收到御書 | 免費（一天最多 100 封） |
| [LINE 官方帳號](https://manager.line.biz)（選用） | 每天在 LINE 收到御書 | 免費方案每月 200 則推播，自己用夠了 |

每個人都要架**自己的一份**。御書有版權，網站的條款只允許個人使用，所以不能共用別人的網址和鑰匙。

## 第 1 步：產生一把鑰匙

鑰匙就是一組很長的密碼，只有你知道。登入你的 app 要用它，別人拿到你的網址也進不去。

用 iPhone／Mac 的「密碼」App，或任何密碼管理器，產生一組**至少 20 個字**的密碼，只用英文、數字、連字號。先存在密碼管理器裡，等一下要貼。

## 第 2 步：一鍵部署

點這個按鈕：

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/cades/gosho-daily)

1. 登入 Cloudflare，再連結你的 GitHub。
2. 名稱可以不改。它會在你的 GitHub 建一個 repo、在你的 Cloudflare 建一個 Worker 和一個 D1 資料庫。
3. 如果畫面要你填 `GOSHO_KEY`，貼上第 1 步的鑰匙。
4. 按 Deploy（部署），等它跑完，大約 3～5 分鐘。

> 同一個 Cloudflare 帳號要裝第二份時，除了 Worker 的名稱，也要把新 repo 裡 `wrangler.jsonc` 的 `gosho-daily-fetch-book` 改成別的名字。兩份用同一個名字的話，先裝的那一份會沒辦法抓御書。

部署完會看到你的網址，長這樣：

```
https://gosho-daily.你的名字.workers.dev
```

## 第 3 步：確認鑰匙設好了

打開你的網址。

- 看到「鑰匙」輸入框：鑰匙已經設好，跳到第 4 步。
- 看到「這個網站還沒設定鑰匙」：照下面設定。

1. 打開 [Cloudflare 後台](https://dash.cloudflare.com) → **Workers & Pages** → 點你的 Worker（沒改名的話叫 **gosho-daily**）。
2. 到 **Settings** → **Variables and Secrets** → **Add**。
3. Type 選 **Secret**，Variable name 填 `GOSHO_KEY`，Value 貼上你的鑰匙。
4. 按 **Deploy**（或 Save），回到你的網址重新整理。

## 第 4 步：登入，等御書抓進來

1. 在你的網址輸入鑰匙登入。
2. 第一次會請你挑一條學習路線（例如「第 1 冊，照頁序」）、頻率和時間。

登入之後，Worker 會在背景從官網把御書抓進你的資料庫：每分鐘約 20 頁，全部抓完大約要 2 個半小時，網頁關掉也會繼續。畫面上會寫目前抓到哪裡；已經抓到的篇馬上就能讀，不用等全部抓完。

## 第 5 步：接 Telegram（選用）

想每天在 Telegram 收到御書，要建一個只屬於你的 bot。

1. 在 Telegram 找 [@BotFather](https://t.me/BotFather)，傳 `/newbot`，照它的問題取名字。
2. 它最後會給你兩樣東西：bot 的帳號（`@` 開頭，例如 `@my_gosho_bot`）和一串 token（像 `123456:ABC-...`）。token 等於 bot 的密碼，不要給別人。
3. 回到 Cloudflare 後台你的 Worker → **Settings** → **Variables and Secrets**，加兩個：
   - Type **Secret**，名稱 `TELEGRAM_BOT_TOKEN`，值是那串 token。
   - Type **Text**，名稱 `TELEGRAM_BOT_USERNAME`，值是 bot 的帳號（`@` 可加可不加）。
4. 按 **Deploy**（或 Save）。
5. 回到你的網址，**登出再登入一次**。登入時程式會自動把 bot 接到你的網址。
6. 打開「設定」→「通知」，按「連結 Telegram」，照畫面在 Telegram 按「開始」。

接好之後，每天會照你選的時間收到一段，讀完才送下一段。在 Telegram 傳 `/pause` 暫停、`/resume` 恢復。

連結好之後，從 Telegram 的「讀這段」按鈕打開 app 不用再登入：Telegram 會帶一份用你的 bot token 簽過的身分資料，app 確認是你連結的那個 Telegram 帳號就直接讓你進來，別人的 Telegram 帳號打不開。

## 用 Email 收（選用）

想每天在信箱收到御書，要有一個寄信服務幫你寄。這裡用 [Resend](https://resend.com)，免費方案一天最多 100 封，自己用很夠。跟 Telegram 可以只選一個，也可以兩個都開。

1. 到 [Resend](https://resend.com/signup) 註冊，記得你註冊用的 email。
2. 登入後到 **API Keys** → **Create API Key**，名字隨便取，權限選 **Sending access**，按 **Add**。它會給你一串 `re_` 開頭的 key，只會顯示這一次，先存在密碼管理器裡。這串 key 等於寄信的密碼，不要給別人。
3. 回到 Cloudflare 後台你的 Worker → **Settings** → **Variables and Secrets** → **Add**：Type 選 **Secret**，名稱 `RESEND_API_KEY`，值貼上那串 key。
4. 按 **Deploy**（或 Save）。
5. 回到你的網址，打開「設定」→「通知」，在 Email 那一列填**你註冊 Resend 的那個 email**，按「寄確認信」。
6. 到信箱打開「確認用這個信箱收御書」，按「確認這個信箱」，再按頁面上的「確認」。之後就會照你選的時間收到信。

**只能寄到你註冊 Resend 的信箱**：沒有自己的網域時，信是從 Resend 的測試寄件地址（`onboarding@resend.dev`）寄出，Resend 只讓它寄到你的帳號信箱。這個 app 只給你自己用，所以剛好夠。

**想寄到別的信箱，或用自己的寄件地址**：要有自己的網域。在 Resend 的 **Domains** 加入網域，照畫面到你的網域商加 DNS 紀錄，等它顯示 Verified。再到 Worker 的 **Variables and Secrets** 加一個 **Text** 變數 `EMAIL_FROM`，值像 `御書每日研讀 <gosho@你的網域>`，按 **Deploy**。

每封信最下面都有「取消 Email 通知」，按了就不會再寄，其他通知和進度都不受影響。想暫時不收，也可以在「設定」→「通知」按「關閉」。

## 用 LINE 收（選用）

想每天在 LINE 收到御書，要開一個只屬於你的 LINE 官方帳號，只有你自己會加它好友。跟 Telegram、Email 可以只選一個，也可以都開。這一步比 Telegram 多幾個畫面，大約 15 分鐘，用電腦做比較方便，最後的連結要用手機。

**開官方帳號，打開 Messaging API**

1. 到 [LINE Official Account Manager](https://manager.line.biz) 用你的 LINE 帳號登入，建立一個 LINE 官方帳號。名稱隨便取（例如「我的御書」），方案用免費的「輕用量」就夠了。
2. 在官方帳號的頁面，點右上角「設定」→ 左邊「Messaging API」→「啟用 Messaging API」。第一次會要你填名字和 email 建一個開發者帳號，再選或建立一個「服務提供者」（provider），名稱也隨便取。provider 選了之後不能換，建一個新的最單純。啟用之後，同一頁的 **Webhook 網址** 填 `https://你的網址/api/line/webhook`（你的網址就是第 2 步部署完拿到的那個，結尾不要多斜線），按儲存。沒填這個，下一步的「Webhook」打不開。
3. 同一頁的左邊「回應設定」：「Webhook」打開，「自動回應訊息」關掉，「加入好友的歡迎訊息」也可以關掉。這樣你傳給官方帳號的訊息才會交給你的 app 回答。

**拿兩串密碼**

4. 到 [LINE Developers Console](https://developers.line.biz/console/)，用同一個 LINE 帳號登入，點剛才的 provider，再點跟官方帳號同名的 channel。
5. **Basic settings** 分頁拉到下面，複製 **Channel secret**。
6. **Messaging API** 分頁拉到最下面，在 **Channel access token** 按 **Issue**，複製那一長串。這兩串都等於官方帳號的密碼，不要給別人。
7. 同一個 **Messaging API** 分頁，確認 **Webhook URL** 是第 2 步填的網址，**Use webhook** 是打開的。

**設到 Cloudflare**

8. 回到 Cloudflare 後台你的 Worker → **Settings** → **Variables and Secrets**，加兩個，Type 都選 **Secret**：
   - 名稱 `LINE_CHANNEL_SECRET`，值是第 5 步的 Channel secret。
   - 名稱 `LINE_CHANNEL_ACCESS_TOKEN`，值是第 6 步的 channel access token。

   按 **Deploy**（或 Save）。
9. 回到你的網址，**登出再登入一次**，讓程式讀到剛加的兩個設定。登入時程式也會再把 webhook 網址設一次，以後網址換了會自動跟上。

**加好友、連結**

10. 用手機加你的官方帳號好友：在 LINE Official Account Manager 的官方帳號首頁，有「加入好友」的 QR code 和連結。加好友之後，它會回你「請到御書網站的通知設定頁，按『連結 LINE』」，表示 webhook 接好了。
11. 用**手機**打開你的網址 →「設定」→「通知」，按「連結 LINE」。LINE 會打開官方帳號的聊天室，訊息已經打好（「連結」加一串字），直接按傳送。它回「連結好了」就完成了。

接好之後，每天會照你選的時間在 LINE 收到一段。在 LINE 傳「暫停」暫停、「恢復」恢復、「解除連結」解除連結。

按「讀這段」預設會用手機的瀏覽器打開 app，所以手機的瀏覽器要先登入過（建議做第 6 步，用 Face ID 登入比較快）。想直接在 LINE 裡讀，做下面這段。

**在 LINE 裡打開（選用，建議）**

做完之後，「讀這段」會在 LINE 裡打開 app，不用登入。讀到一半可以把它縮小（往下滑，或右上角選單的「縮小」），先去聊天，回來再接著讀。iPhone 要 LINE 12.18 以上；Android 要 LINE 15.0 以上，而且要允許 LINE「顯示在其他應用程式上層」。免費，也不算在每月的推播則數裡。

12. 到 [LINE Developers Console](https://developers.line.biz/console/)，點**跟官方帳號同一個** provider（第 2 步建的那個）。一定要同一個：不同 provider 看到的 LINE 帳號 ID 不一樣，app 會認不出是你。
13. 按 **Create a new channel** → **LINE Login**。Channel name 和 description 隨便填（名稱不能有「LINE」這個字），App types 勾 **Web app**，填你的 email，看過條款再按 **Create**。channel 會停在「Developing」，不用改成 Published：這樣只有你這個管理員能用它登入，剛好。
14. 在這個 LINE Login channel 的 **LIFF** 分頁按 **Add**：
    - **LIFF app name**：隨便取，例如「御書」（一樣不能有「LINE」）。
    - **Size**：選 **Full**。選別的就不能縮小。
    - **Endpoint URL**：`https://你的網址/line`
    - **Scopes**：只勾 **openid**。不要勾 `chat_message.write`，勾了就不能縮小。
    - **Add friend option**：Off。

    按 **Add**，會得到一個 **LIFF ID**，長得像 `1657123456-AbCdEfGh`。
15. 回到 Cloudflare 後台你的 Worker → **Settings** → **Variables and Secrets** → **Add**：Type 選 **Text**，名稱 `LINE_LIFF_ID`，值貼 LIFF ID（只要那串 ID，不要整個網址）。按 **Deploy**。

之後收到的通知，按「讀這段」就會在 LINE 裡打開。設之前已經送到的通知，按鈕還是會開瀏覽器。

關於費用：LINE 官方帳號的免費方案每月可以推播 200 則（[LINE 官方說明](https://tw.linebiz.com/column/LINEOA-2026-Price-Plan/)，2026 年 11 月起的方案）。每天一段，加上沒讀時的提醒和蓋到新章的通知，一個月通常幾十則。官方帳號回你的訊息（例如回「暫停了」）不算在裡面。免費方案不能加購，也不會自動扣錢；真的用完了，那個月剩下的通知會送不出去，下個月 1 號重新計算。

## 第 6 步：用 Face ID 或指紋登入（選用，建議）

每次都貼鑰匙很麻煩。在 app 裡新增一個 passkey，之後用 Face ID、指紋或裝置密碼就能登入。不用另外申請帳號，也不用改 Cloudflare 的設定。

1. 先用鑰匙登入，打開「設定」→「登入方式」。
2. 按「**新增 passkey**」，照手機或電腦的提示存起來。
3. 登出試試看：登入頁會多一個「**用 passkey 登入**」。

- **其他裝置**：iPhone、iPad、Mac 用同一個 Apple 帳號，或 Android 用同一個 Google 帳號，passkey 通常會自動同步。沒有同步的裝置，先用鑰匙登入，再新增一個。
- **鑰匙還是要留著**：passkey 不見了，或換到沒有同步的裝置時，要用鑰匙登入。
- **passkey 跟著網址走**：想用自己的網域，先換好再新增。之後換了網址，舊的 passkey 在新網址不能用，用鑰匙登入後重新新增就好。
- **手機不見了**：到「設定」→「登入方式」刪掉那個 passkey。已經登入的裝置不會因此登出，要全部登出就換一把鑰匙（第 3 步）。

## 另一種登入方式：Cloudflare Access（選用）

已經照第 6 步新增 passkey 的話，這段可以跳過。想用 email 驗證碼登入時才需要。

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
7. **建立 Cloudflare 的 passkey**：跟第 6 步在 app 裡新增的不是同一個。前面只是允許用 passkey，你自己的還要建一次。用平常的瀏覽器視窗打開你的網址（還在登入狀態的話先登出，再按「用 Cloudflare Access 登入」）：
   1. 如果自動跳出 passkey 視窗，先取消。
   2. 不要填 email 輸入框，那是收驗證碼用的。按 **Sign in with a passkey** → **Don't have a passkey? Set one up**。
   3. 用 email 驗證碼確認身分，取個名字，按 **Add passkey**，照裝置的提示存起來。
   4. 按 **Back to sign in**，用剛建好的 passkey 登入。

app 會自己再檢查一次 Access 給的身分（簽章、AUD、email），email 不是 `OWNER_EMAIL` 就不讓進。設好之後，如果沒有照第 6 步新增 passkey，登入頁會直接帶你去 Cloudflare 的登入頁；想用鑰匙登入，打開 `你的網址/login?method=key`。登出之後也會停在鑰匙登入頁，按「用 Cloudflare Access 登入」就能再進來。

## 每點一下都要等？讓程式靠近資料庫（選用）

在 app 裡換頁、打開御書或存檔，每次都要等一秒以上時才需要看這段。要用電腦，會打幾個指令，大約 10 分鐘。

資料庫固定在一個地方，程式則預設在你連進 Cloudflare 的地方執行，兩邊可能離很遠。例如從台灣上網，有時會從美國聖荷西連進 Cloudflare，資料庫卻在新加坡，程式每查一次資料都要橫跨太平洋來回。把程式固定在資料庫旁邊就好。

### 先看是不是這個問題

1. **你從哪裡連進 Cloudflare**：用瀏覽器打開 `你的網址/cdn-cgi/trace`，找 `colo=` 那一行。後面三個字母是機場代碼，例如 `SJC` 是聖荷西。
2. **資料庫在哪裡**：先裝 [Node.js](https://nodejs.org)（22.19 以上），再打開終端機（Windows 用 PowerShell）執行下面兩行。第一行會打開瀏覽器請你登入 Cloudflare；部署時改過資料庫名稱的話，把 `gosho-daily` 換成你的。

   ```
   npx wrangler login
   npx wrangler d1 execute gosho-daily --remote --json --command "select 1"
   ```

   在結果裡找 `served_by_colo`，例如 `"SIN"` 是新加坡。

兩個代碼一樣，或是在附近的城市，就不用改，慢是別的原因。離很遠（例如 `SJC` 和 `SIN`）再往下做。

### 把程式固定在資料庫旁邊

1. 照資料庫的代碼，找出要填的地區：

   | 資料庫的代碼 | 填這個 |
   |---|---|
   | `SIN` 新加坡 | `aws:ap-southeast-1` |
   | `HKG` 香港 | `aws:ap-east-1` |
   | `NRT` 東京 | `aws:ap-northeast-1` |
   | `KIX` 大阪 | `aws:ap-northeast-3` |
   | `ICN` 首爾 | `aws:ap-northeast-2` |
   | `SJC` 聖荷西 | `aws:us-west-1` |

   其他代碼，從 [AWS 的地區列表](https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-regions.html)選離那個城市最近的。這裡只是用 AWS 的地區名稱告訴 Cloudflare 位置，不用有 AWS 帳號。
2. 登入 [GitHub](https://github.com)，打開第 2 步部署時建立的那個 repo，點 `wrangler.jsonc`，再點右上角的鉛筆。
3. 找到 `"workers_dev": true,`，在它下面加一行，地區換成你查到的：

   ```
   "placement": { "region": "aws:ap-southeast-1" },
   ```
4. 按 **Commit changes**，直接存到 `main`。Cloudflare 會自動重新部署，大約 3～5 分鐘。
5. 確認有生效：在終端機執行下面這行，網址換成你的（Windows 把 `curl` 改成 `curl.exe`）。

   ```
   curl -sI https://gosho-daily.你的名字.workers.dev/login
   ```

   看到 `cf-placement: remote-SIN` 這樣的一行，後面是資料庫的代碼或附近的城市，就設好了。

想改回來，把加的那一行刪掉再存一次。之後照下面「更新到新版」做時，`wrangler.jsonc` 會被新的檔案蓋掉，這一行要再加一次。

## 更新到新版

平常不用更新。遇到下面「卡住了？」寫著要更新的問題，或想用新功能時再做，大約 5 分鐘，要用電腦。

你的網址、鑰匙、讀過的進度和筆記都會留著。

1. **下載新版**：點[這個連結](https://github.com/cades/gosho-daily/archive/refs/heads/main.zip)，會下載一個 zip 檔。解壓縮後打開資料夾，一直點進去，直到看見 `src` 資料夾和 `package.json`。
2. **打開你自己的那一份**：登入 [GitHub](https://github.com)，點右上角頭像 → **Repositories**，點第 2 步部署時建立的那個 repo。網址裡要是**你的** GitHub 帳號，不是 `cades`。
3. 點檔案列表上方的 **Add file** → **Upload files**。
4. 回到剛才解壓縮的資料夾，把裡面的東西全部拖進 GitHub 的頁面。GitHub 一次最多只能上傳 100 個檔案，太多的話先拖 `src` 以外的，再分幾次拖 `src` 裡的資料夾。
5. 看一下列出來的檔名：要像 `src/env.ts`，不能是 `gosho-daily-main/src/env.ts`。是後者的話，表示拖到外面那層資料夾了，重新整理頁面再拖一次。
6. 拉到最下面，選 **Commit directly to the `main` branch**，按 **Commit changes**。
7. Cloudflare 會自動重新部署，資料庫要改的地方也會自動改，大約 3～5 分鐘。回到 repo 的首頁，檔案列表上方的黃點變成綠色勾勾，就更新好了。
8. 之前設定過「讓程式靠近資料庫」的話，把 `wrangler.jsonc` 裡的那一行再加回去。

出現紅色叉叉表示這次沒有更新成功，原本的版本會繼續運作。到[這裡](https://github.com/cades/gosho-daily/issues)開一個 issue，附上截圖。

不要用「再按一次部署按鈕」來更新：那個按鈕是用來裝新的一份，不是更新原本那份。

## 卡住了？

| 狀況 | 怎麼辦 |
|---|---|
| 網站說「這個網站還沒設定鑰匙」 | 做第 3 步 |
| 網站說「GOSHO_KEY 太短了」 | 鑰匙至少要 12 個字，建議 20 個字以上。到第 3 步換一把長的 |
| 鑰匙不對 | 確認輸入的跟 Cloudflare 裡 `GOSHO_KEY` 的值一樣，前後沒有多的空白 |
| 想換鑰匙 | 照第 3 步改成新的。所有登入中的裝置會被登出，passkey 和 Telegram 裡舊的連結也會失效。用新鑰匙登入，再到「設定」→「登入方式」重新新增 passkey |
| 登入頁沒有「用 passkey 登入」 | 還沒新增、換過鑰匙或換過網址都會這樣。用鑰匙登入，到「設定」→「登入方式」看原因，再新增一個 |
| 一直顯示「正在從官網抓御書」，數字不動 | 官網可能暫時沒回應，程式會每 10 分鐘再試。想看卡在哪裡：Cloudflare 後台 → **Workers & Pages** → **Workflows** → **gosho-daily-fetch-book**。超過一天都沒動，到 [這裡](https://github.com/cades/gosho-daily/issues) 開 issue |
| 登入頁說「沒有收到 Cloudflare Access 的登入資料」 | Access 應用程式的路徑要是 `api/sign-in/access`，`ACCESS_AUD` 要跟那個應用程式的 AUD 一樣。先用鑰匙登入 |
| 登入頁說「這個 email 不是這個網站的擁有者」 | `OWNER_EMAIL` 要跟你收驗證碼的 email 一樣 |
| 每點一下都要等一秒以上 | 先更新到新版。還是慢的話，照「[每點一下都要等？讓程式靠近資料庫](#每點一下都要等讓程式靠近資料庫選用)」檢查 |
| Telegram 收不到 | 確認第 5 步兩個設定都加了，而且加完之後有登出再登入一次 |
| 通知設定頁寫「Email 尚未設定」 | `RESEND_API_KEY` 還沒加，或加完沒按 Deploy。照「用 Email 收」的第 3、4 步 |
| 按「寄確認信」說只能寄到註冊 Resend 的信箱 | 改填你註冊 Resend 用的 email，或照「用 Email 收」最後一段改用自己的網域 |
| 按「寄確認信」說寄不出去 | 確認 `RESEND_API_KEY` 是完整的 `re_` 開頭那串，前後沒有空白。到 Resend 後台的 **Emails** 或 **Logs** 看有沒有錯誤 |
| 確認信或御書的信收不到 | 先看垃圾信匣。用測試寄件地址的信比較容易被當成垃圾信，把 `onboarding@resend.dev` 加進聯絡人 |
| 從 LINE 打開時說「這個 LINE 帳號還沒有連結御書推播」 | 先照「用 LINE 收」第 11 步連結。已經連結了的話，第 12 步的 LINE Login channel 可能建在別的 provider，要建在跟官方帳號同一個 provider 底下 |
| 按「讀這段」還是開瀏覽器 | `LINE_LIFF_ID` 要是 `數字-英數字` 那串，不是 `https://liff.line.me/...` 整個網址。設好之後新送的通知才會在 LINE 裡打開 |
| 設定頁沒有 LINE | 「用 LINE 收」第 8 步的 `LINE_CHANNEL_SECRET` 和 `LINE_CHANNEL_ACCESS_TOKEN` 兩個都要加，名稱要一字不差 |
| 加官方帳號好友之後它沒回話，或回的是 LINE 的預設訊息 | 確認「用 LINE 收」第 3 步「Webhook」打開、「自動回應訊息」關掉，第 2 步的 Webhook 網址填對、第 7 步 **Use webhook** 打開，而且第 9 步有登出再登入。在 LINE Developers Console 的 **Messaging API** 分頁，Webhook URL 應該是 `你的網址/api/line/webhook`，按 **Verify** 要顯示 Success |
| 按「連結 LINE」說連不上 LINE | `LINE_CHANNEL_ACCESS_TOKEN` 可能貼錯或少貼了一段。照「用 LINE 收」第 6 步重新 Issue 一串，貼到 Cloudflare 再試 |
| 部署失敗或畫面跟上面寫的不一樣 | 到 [這裡](https://github.com/cades/gosho-daily/issues) 開一個 issue，附上截圖 |

## 注意

- 這不是創價學會的官方工具。信仰和教學上的問題，以學會的指導為準。
- 抓下來的字可能因為官網改版而解析錯。引用之前點「官網原文」連結核對，以官網和紙本為準。
- 鑰匙、Telegram token、Resend 的 key 和 LINE 的 channel secret、access token 要自己保管好。這個程式「按現狀」提供，作者不負任何保證或責任，詳見 [README 的「使用風險」](../README.md#使用風險)。
- 只給自己學習用。不要把網址和鑰匙給別人，也不要把全文匯出或大量轉貼。
- 詳細的版權說明在 [COPYRIGHT.md](../COPYRIGHT.md)，程式怎麼運作在 [how-it-works.md](how-it-works.md)。
