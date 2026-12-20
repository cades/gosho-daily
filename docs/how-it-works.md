# 運作原理

## 整體流程

```
你的瀏覽器／Telegram ──(登入)──▶ 你的 Worker（Next.js，用 OpenNext 跑在 Cloudflare）
                                         │
                                         └── 你自己的 D1（御書、進度、筆記、獎章）

Cloudflare Workflow（第一次登入後開始）──▶ cht.sgilibrary.org（抓完整部御書就結束）
Cloudflare 排程（每 10 分鐘）──▶ 你的 Worker ──▶ Telegram／LINE／Email（到時間的那一段、提醒）
```

- **網站**：Next.js 16 的 app，用 [OpenNext](https://opennext.js.org/cloudflare) 包成一個 Cloudflare Worker。資料庫是 Cloudflare D1（SQLite），程式用 Prisma 7 讀寫。
- **抓御書**：要跑兩個多小時、只做一次的工作，交給 [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)。迴圈在 `src/official/fetchBook.ts`，不認識 Cloudflare；`worker.ts` 的 `FetchBookWorkflow` 把它接到 Workflow 的步驟和休息。要換到別的雲服務時，換掉接的這一層就好。
- **排程**：`worker.ts` 在 OpenNext 的 Worker 外面加了一個 Cron Trigger，每 10 分鐘叫醒一次（`src/schedule/wakeUp.ts`），看有沒有到時間要送的段落或提醒。御書還沒抓完、Workflow 又停掉時，也由它重新啟動。
- **一個人用**：只有一個使用者，就是部署的人。

## 鑰匙

你只要設一個祕密：`GOSHO_KEY`。

- 它是登入用的密碼，在登入頁輸入。
- 其他要用到的祕密都是從它算出來的（HMAC）：登入狀態的簽章、通知裡連結的簽章、排程呼叫的密碼、Telegram webhook 的密碼。所以換鑰匙，所有裝置都會被登出，passkey 和通知裡的舊連結也會失效。
- 沒設鑰匙之前，網站只顯示怎麼設，排程也什麼都不做。
- 鑰匙打錯會等 1 秒才回應，讓人沒辦法快速亂猜。

Worker 的網址是公開的，所以每一頁都要先登入。請用夠長的鑰匙。

## 登入

有四種方式，都只讓擁有者一個人進來，通過之後 app 給一個 30 天的登入狀態（用鑰匙算出來的簽章）：

- **passkey（選用）**：登入後在「設定」→「登入方式」新增。裝置保管私鑰，D1 只存公鑰，登入時 app 用 [SimpleWebAuthn](https://simplewebauthn.dev/) 驗簽，不經過 Cloudflare 或其他服務。
  - 每次登入要簽的隨機碼放在簽過的 cookie 裡，5 分鐘內有效，同一個回覆不能用第二次。登入頁是公開的，所以隨機碼不寫進資料庫，陌生人一直按也用不掉每天的寫入額度。
  - 每個 passkey 都附一個用鑰匙算出來的驗證碼。有人拿到鑰匙偷偷新增了 passkey，換鑰匙就會一起失效。
  - passkey 綁定新增時的網址，換網址要重新新增。匯出的檔案不含 passkey。
- **Cloudflare Access 的 passkey 或 email 驗證碼（選用）**：Access 只擋 `/api/sign-in/access` 這個路徑。通過的請求會帶 Access 簽的 JWT（`Cf-Access-Jwt-Assertion`），app 用你 team 的公鑰驗簽，檢查 AUD 和簽發者，email 要等於 `OWNER_EMAIL`。其他路徑不經過 Access，所以 webhook、排程、Telegram 都不用放行規則。
- **LINE**：LINE 送來的 webhook 都用 channel secret 簽過（`X-Line-Signature`，HMAC-SHA256），簽章不對就不處理。連結 LINE 要先登入，程式在設定頁產生一個 15 分鐘內有效、只能用一次的連結碼，你從 LINE 傳給官方帳號，app 才記下你的 LINE userId。之後推播只送到這個 userId。沒設 `LINE_LIFF_ID` 時，LINE 裡的「讀這段」用手機的瀏覽器打開。設了之後，按鈕打開 LIFF app（`/line`）：頁面向 LINE 拿一份 ID token，app 把它送到 LINE 的 `/oauth2/v2.1/verify` 確認是真的、還沒過期、是發給你那個 LINE Login channel 的，而且裡面的 LINE userId 要是你連結過的那一個，才給你登入狀態。別人的 LINE 帳號打不開。
- **Telegram**：從 Telegram 打開時，app 驗證 Telegram 用 bot token 簽的身分資料（24 小時內有效），而且那個 Telegram 帳號要是你連結過的。連結 Telegram 本身要先登入，所以只有你能連結。
- **鑰匙**：在登入頁輸入 `GOSHO_KEY`。設了 Access 而且沒有 passkey 時，打開 `/login?method=key` 才會看到。

## 從官網抓御書

御書不放在 repo 裡，部署之後才從官網抓進你自己的 D1。程式在 `src/official/`。

- **怎麼走**：從第 1 冊第 1 頁開始，照每一頁的「下一頁」一路往下走；一冊走完換下一冊，順序是第 1～6 冊、別冊。走到哪裡記在資料庫（`Setting` 表的 `officialFetch`），中斷了也會從那裡接著抓。
- **什麼時候開始**：登入時看一次，還沒抓完就啟動 Workflow；排程每 10 分鐘也看一次。Workflow 用固定的 instance id，所以同時只會有一個在抓。
- **分批**：一批抓 5 頁，每一批是獨立的一次執行（`worker.ts` 的 `PageBatch`）。免費方案每次執行最多 50 個對外請求，而 Workflow 休息幾秒不會換成新的執行，全部在同一次執行裡抓的話，抓到第 50 頁就會停。一批中途失敗時，Workflows 會自己重試。
- **一頁變成什麼**：
  - 一篇御書（`Gosho`）：編號、篇名、執筆年月日、聖壽、對告眾、官網原文連結。執筆年月日的年號換成西元年，用來排年表；月日照書上寫的（舊曆），不換算。
  - 段落（`Paragraph`）：文言文和白話文照網頁的換行一行一行配對。兩邊行數對不起來時，那一頁就當成一整段，不硬配。
  - 一篇的最後一頁抓完時，替這篇建每天讀的段（`Reading`）：一頁一段，加到那一冊的學習路線（「第 N 冊，照頁序」）。
- **整部抓完**：照抓到的內容產生獎章（讀完各冊、讀完長篇、讀幾段、勤行幾天等）。
- **不抓的東西**：摘要、時代背景、圖卡、考題、辭典都不抓，也不提供，見 [COPYRIGHT.md](../COPYRIGHT.md#不在開源範圍的內容)。摘要、背景、圖卡和考題可以自己用 AI agent 產生再匯入，見 [docs/ai-notes.md](ai-notes.md)。
- **解析器**：改寫自 [sgi-sources](https://github.com/cades/sgi-sources)，網頁版面的細節以那邊的測試為準。

## 對網站有禮貌

- 整部御書只抓一次，抓完就不再連官網。
- 每秒最多一次請求，每抓 5 頁休息 10 秒，平均每分鐘約 20 頁，整部大約 2 個半小時。
- 請求失敗就停下來，10 分鐘後再從同一頁試。
- User-Agent 寫明這是個人自架的讀書 app。
- 只連 `https://cht.sgilibrary.org` 的御書內文頁，不用站內搜尋。

## 送段落和提醒

程式在 `src/schedule/`。

- 每 10 分鐘看一次（送的時間只會是整點或半點，中間幾次用來補送失敗的通知）：誰到了該送下一段的時間（照你選的頻率和時間），就從學習路線挑下一段沒讀過的，送到 Telegram、LINE 和 Email（有開的那幾個）。
- 讀完才送下一段。一段沒讀，第 3 天和第 10 天各提醒一次。
- 同一時間只會有一個排程在送（`Lease` 表：用條件式寫入搶一個有期限的租約，排程當掉的話 2 分鐘後自動失效）。每一筆寫入本身也是條件式的，所以就算兩個排程同時跑，也不會把同一段送兩次。

## D1 沒有交易

Cloudflare D1 不支援跨多個查詢的交易，Prisma 的 `$transaction` 在 D1 上不能用。原本在 Postgres 上靠交易保證的地方，改成這樣：

- 每一步都可以重做：用 upsert、條件式 update、遇到重複就跳過（`createOrSkip`），失敗了下一次再做一遍會得到一樣的結果。
- 先寫「之後可以補救」的那一步。例如換路線時，舊的段先關掉；如果新的段沒建成，會把你標成「可以送下一段」，下一次排程（最多 10 分鐘後）就會補送。
- 要真的一次寫完的地方（測試時清空資料表），用 D1 的 `batch`，它本身是一個交易。

標成 `inSequence(...)` 的地方，就是原本用交易、現在照順序做的地方，旁邊都有註解說明中途失敗為什麼沒關係。

## 程式和資料庫的距離

D1 的資料庫固定在一個地方，Worker 預設在使用者連進 Cloudflare 的機房執行。兩邊離得遠時，頁面要等的時間大約是「查詢的輪數 × 來回一次的時間」。

2026-12-19 從台灣實測：使用者從聖荷西（SJC）連進 Cloudflare，資料庫在新加坡（SIN），當時首頁要依序查 11 輪。伺服器處理首頁的時間，中位數是 2.3 秒；把 Worker 固定在新加坡之後是 0.46 秒。

- **減少輪數**：首頁現在只要 2～3 輪，伺服器時間的中位數降到 0.26 秒。`src/gosho-db/roundTrips.ts` 給測試計算輪數，超過上限測試就會失敗。
- **預先載入**：主要的頁面和設定頁會在背景先載好，點下去不用等網路。打開御書和存檔還是要等。
- **固定 Worker 的位置**：在 `wrangler.jsonc` 設 [`placement.region`](https://developers.cloudflare.com/workers/configuration/placement/)。每個人的資料庫位置不一樣，所以 repo 裡沒有預設值，做法在[安裝說明](install.md#每點一下都要等讓程式靠近資料庫選用)。

## 陣列欄位

SQLite 沒有陣列欄位，段落編號這類清單存成 JSON。`src/gosho-db/index.ts` 讓 TypeScript 把它們當成 `string[]`、`number[]`，程式其他地方不用改。

## Cloudflare 免費方案夠不夠

| 限制 | 免費方案 | 這個專案 |
|---|---|---|
| Worker 大小 | 64 MiB（未壓縮） | 約 16 MB |
| 每天請求數 | 10 萬次 | 排程每 10 分鐘 1 次，一天 144 次，加上你自己開網頁；抓整部御書約 540 次 |
| 每次執行的對外請求 | 50 個 | 抓御書每次最多 5 個 |
| D1 儲存 | 5 GB | 整部御書加上進度，幾十 MB 以內 |
| Workflow 步數 | 每天 3,000 步，每次啟動 1,024 步 | 抓整部御書約 540 步，加上中間的休息約 1,080 步 |
| D1 每天寫入 | 10 萬列 | 抓整部御書約 5 萬列，之後每天很少 |
| 每次執行的 CPU | 約 10 毫秒 | 會超過。2026-12-19 在免費方案上量了一天：啟動一次 app，中位數約 40～60 毫秒，936 次網頁請求有 4 次被中斷。Cloudflare 容許偶爾超過。抓御書不啟動 app，一批 5 頁約 100 毫秒，實測連續跑沒有被中斷，被中斷也會自動重試。頁面被中斷時會出錯，重新整理通常就好；常常出錯的話，付費方案（每月 5 美元）的上限是 30 秒 |
