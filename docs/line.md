# 用 LINE 收御書（選用）

想每天在 LINE 收到御書，要開一個只屬於你的 LINE 官方帳號，只有你自己會加它好友。跟 Telegram、Email 可以只選一個，也可以都開。這一步比 Telegram 多幾個畫面，大約 15 分鐘，用電腦做比較方便，最後的連結要用手機。

## 開官方帳號，打開 Messaging API

1. 到 [LINE Official Account Manager](https://manager.line.biz) 用你的 LINE 帳號登入，建立一個 LINE 官方帳號。名稱隨便取（例如「我的御書」），方案用免費的「輕用量」就夠了。
2. 在官方帳號的頁面，點右上角「設定」→ 左邊「Messaging API」→「啟用 Messaging API」。第一次會要你填名字和 email 建一個開發者帳號，再選或建立一個「服務提供者」（provider），名稱也隨便取。provider 選了之後不能換，建一個新的最單純。啟用之後，同一頁的 **Webhook 網址** 填 `https://你的網址/api/line/webhook`（你的網址就是[安裝說明](install.md)第 2 步部署完拿到的那個，結尾不要多斜線），按儲存。沒填這個，下一步的「Webhook」打不開。
3. 同一頁的左邊「回應設定」：「Webhook」打開，「自動回應訊息」關掉，「加入好友的歡迎訊息」也可以關掉。這樣你傳給官方帳號的訊息才會交給你的 app 回答。

## 拿兩串密碼

4. 到 [LINE Developers Console](https://developers.line.biz/console/)，用同一個 LINE 帳號登入，點剛才的 provider，再點跟官方帳號同名的 channel。
5. **Basic settings** 分頁拉到下面，複製 **Channel secret**。
6. **Messaging API** 分頁拉到最下面，在 **Channel access token** 按 **Issue**，複製那一長串。這兩串都等於官方帳號的密碼，不要給別人。
7. 同一個 **Messaging API** 分頁，確認 **Webhook URL** 是第 2 步填的網址，**Use webhook** 是打開的。

## 設到 Cloudflare

8. 回到 Cloudflare 後台你的 Worker → **Settings** → **Variables and Secrets**，加兩個，Type 都選 **Secret**：
   - 名稱 `LINE_CHANNEL_SECRET`，值是第 5 步的 Channel secret。
   - 名稱 `LINE_CHANNEL_ACCESS_TOKEN`，值是第 6 步的 channel access token。

   按 **Deploy**（或 Save）。
9. 回到你的網址，**登出再登入一次**，讓程式讀到剛加的兩個設定。登入時程式也會再把 webhook 網址設一次，以後網址換了會自動跟上。

## 加好友、連結

10. 用手機加你的官方帳號好友：在 LINE Official Account Manager 的官方帳號首頁，有「加入好友」的 QR code 和連結。加好友之後，它會回你「請到御書網站的通知設定頁，按『連結 LINE』」，表示 webhook 接好了。
11. 用**手機**打開你的網址 →「設定」→「通知」，按「連結 LINE」。LINE 會打開官方帳號的聊天室，訊息已經打好（「連結」加一串字），直接按傳送。它回「連結好了」就完成了。

接好之後，每天會照你選的時間在 LINE 收到一段。在 LINE 傳「暫停」暫停、「恢復」恢復、「解除連結」解除連結。

按「讀這段」預設會用手機的瀏覽器打開 app，所以手機的瀏覽器要先登入過（建議照[登入方式](sign-in.md)新增 passkey，用 Face ID 登入比較快）。想直接在 LINE 裡讀，做下面這段。

## 在 LINE 裡打開（選用，建議）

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

## 費用

LINE 官方帳號的免費方案每月可以推播 200 則（[LINE 官方說明](https://tw.linebiz.com/column/LINEOA-2026-Price-Plan/)，2026 年 11 月起的方案）。每天一段，加上沒讀時的提醒和蓋到新章的通知，一個月通常幾十則。官方帳號回你的訊息（例如回「暫停了」）不算在裡面。免費方案不能加購，也不會自動扣錢；真的用完了，那個月剩下的通知會送不出去，下個月 1 號重新計算。

## 卡住了？

| 狀況 | 怎麼辦 |
|---|---|
| 從 LINE 打開時說「這個 LINE 帳號還沒有連結御書推播」 | 先照第 11 步連結。已經連結了的話，第 12 步的 LINE Login channel 可能建在別的 provider，要建在跟官方帳號同一個 provider 底下 |
| 按「讀這段」還是開瀏覽器 | `LINE_LIFF_ID` 要是 `數字-英數字` 那串，不是 `https://liff.line.me/...` 整個網址。設好之後新送的通知才會在 LINE 裡打開 |
| 設定頁沒有 LINE | 第 8 步的 `LINE_CHANNEL_SECRET` 和 `LINE_CHANNEL_ACCESS_TOKEN` 兩個都要加，名稱要一字不差 |
| 加官方帳號好友之後它沒回話，或回的是 LINE 的預設訊息 | 確認第 3 步「Webhook」打開、「自動回應訊息」關掉，第 2 步的 Webhook 網址填對、第 7 步 **Use webhook** 打開，而且第 9 步有登出再登入。在 LINE Developers Console 的 **Messaging API** 分頁，Webhook URL 應該是 `你的網址/api/line/webhook`，按 **Verify** 要顯示 Success |
| 按「連結 LINE」說連不上 LINE | `LINE_CHANNEL_ACCESS_TOKEN` 可能貼錯或少貼了一段。照第 6 步重新 Issue 一串，貼到 Cloudflare 再試 |

回到[安裝說明](install.md)。
