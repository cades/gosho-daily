# 開發說明

## 在自己電腦上跑

要 [Node.js](https://nodejs.org) 22 以上和 [pnpm](https://pnpm.io)。

```sh
pnpm install                 # 也會產生 Prisma client
cp .dev.vars.example .dev.vars
# 在 .dev.vars 填 GOSHO_KEY；想跳過登入，加一行 GOSHO_DEV_LOGIN=1
pnpm db:migrate:local        # 在本機建 D1 資料表（存在 .wrangler/）
pnpm content import-content --sample   # 放一份假字的範例內容
pnpm dev                     # http://localhost:3010
```

在 `.dev.vars` 加 `GOSHO_DEV_OUTBOX=1` 的話，通知和確認信不會真的送出，會寫成檔案放在 `.outbox/`。

`pnpm dev` 用的是本機的 D1 和 `.dev.vars`，跟部署後的 Worker 一樣，但是不會抓御書：Workflow 要用下面的 `pnpm preview` 才會跑。用 `GOSHO_DEV_LOGIN=1` 時，打開 `/dev/login` 就能直接登入。

想在本機用 Worker 的執行環境跑一次（比較接近正式環境）：

```sh
pnpm preview
```

## 測試

```sh
pnpm test        # 全部測試
pnpm typecheck   # 型別檢查（不含測試檔）
```

資料庫測試（`*.db.test.ts`）用 Wrangler 在記憶體裡開一個真的 D1，套用 `migrations/` 的全部 migration，所以會遇到跟正式環境一樣的限制，例如沒有交易。

測試用的資料都是假字：

- `src/official/fixtures/`：照 cht.sgilibrary.org 的版面手寫的頁面。
- `src/gosho-db/content/sample.ts`、`sampleFigures.ts`：範例內容檔。

真實網頁和真實內容有版權，**不要放進 repo**。要用真實網頁檢查解析器，放在 `research/`（已經寫進 `.gitignore`）。

## 改資料表

1. 改 `prisma/schema.prisma`。
2. `pnpm db:migration 名稱`（小寫加底線），會在 `migrations/` 產生下一個 SQL 檔。打開看一下再 commit。
3. `pnpm db:migrate:local` 套到本機。部署時 `pnpm run deploy` 會先套到 Cloudflare 上的 D1。

Prisma 寫不出部分唯一索引（`Delivery_one_open_per_member`，每人最多一個進行中的段），它是手寫在 `0001_init.sql` 最後面的。產生新 migration 時，檢查裡面有沒有 `DROP INDEX "Delivery_one_open_per_member"`，有的話刪掉那一行。

## 用指令部署

不用部署按鈕的話：

```sh
pnpm exec wrangler login
pnpm exec wrangler d1 create gosho-daily
# 把它印出的 database_id 加到 wrangler.jsonc 的 d1_databases 裡
pnpm exec wrangler secret put GOSHO_KEY
pnpm run deploy
```

`pnpm run deploy` 會建置、套用 migration、部署。Telegram 的設定：

```sh
pnpm exec wrangler secret put TELEGRAM_BOT_TOKEN
# TELEGRAM_BOT_USERNAME 加到 wrangler.jsonc 的 vars，或在後台加成 Text 變數
```

LINE 的設定（官方帳號怎麼開，見[安裝說明的第 6 步](install.md#用-line-收選用)）：

```sh
pnpm exec wrangler secret put LINE_CHANNEL_SECRET
pnpm exec wrangler secret put LINE_CHANNEL_ACCESS_TOKEN
```

### 選用的設定

| 名稱 | 種類 | 用途 |
|---|---|---|
| `GOSHO_KEY` | Secret，必填 | 登入用的鑰匙，其他祕密都從它算出來 |
| `TELEGRAM_BOT_TOKEN` | Secret | 你的 Telegram bot 的 token |
| `TELEGRAM_BOT_USERNAME` | Text | 你的 Telegram bot 的帳號 |
| `RESEND_API_KEY` | Secret | 用 Resend 寄 Email 通知。沒設的話通知設定頁不會出現 Email |
| `EMAIL_FROM` | Text | 寄件人，例如 `御書每日研讀 <gosho@你的網域>`，網域要先在 Resend 驗證。不設的話用 Resend 的測試寄件地址，只能寄到你的 Resend 帳號信箱 |
| `LINE_CHANNEL_SECRET` | Secret | 你的 LINE 官方帳號的 channel secret，用來驗 webhook 的簽章 |
| `LINE_CHANNEL_ACCESS_TOKEN` | Secret | 你的 LINE 官方帳號的 channel access token，用來推播 |
| `LINE_LIFF_ID` | Text | 選用。LIFF app 的 ID（`數字-英數字`），設了之後通知的按鈕會在 LINE 裡打開 app |
| `APP_ORIGIN` | Text | 網站的網址。不設的話，程式在你登入時記下你用的網址 |

## 匯入自己的內容檔

app 支援一種內容檔（`schemaVersion` 1～3，格式在 `src/gosho-db/content/format.ts`），可以帶摘要、時代背景、段落地圖、圖卡、人物地點頁、考題和辭典。這些內容**不在**這個開源專案裡；有自己整理、而且有權使用的內容檔，可以匯入自己的資料庫：

```sh
pnpm content import-content 你的內容檔.json             # 本機的 D1
pnpm content import-content 你的內容檔.json --remote    # Cloudflare 上的 D1（wrangler.jsonc 要有 database_id）
pnpm content import-badges 你的獎章檔.json --remote
pnpm content generate-badges 你的內容檔.json badges.json
```

匯入會用內容檔取代資料庫裡的內容：同一個編號的篇會被覆蓋，內容檔裡沒有的篇和學習路線會標成退役（你讀過的紀錄和筆記都留著）。所以內容檔要是完整的一份，並且等官網抓完（畫面上不再顯示「正在從官網抓」）再匯入。匯入中途失敗的話，再匯入一次同一個檔案就好：每一步都可以重做，最後才寫入「這次匯入完成」的紀錄。

有圖卡的內容檔，匯入前可以量一下卡片高度：`pnpm dev` 開著，另開一個終端機跑 `node scripts/measure-figures.mjs 你的內容檔.json`。

匯入的內容只放在你自己的資料庫。不要把內容檔放進 repo 或分享出去。

## 程式在哪裡

| 路徑 | 做什麼 |
|---|---|
| `worker.ts` | 部署的 Worker：OpenNext 的 Next.js、抓御書的 Workflow、每 10 分鐘的排程 |
| `src/app/` | 頁面和 API（Next.js App Router） |
| `src/official/` | 從 cht.sgilibrary.org 抓御書 |
| `src/schedule/` | 什麼時候送哪一段、提醒 |
| `src/notify/` | 組通知內容，送到 Telegram、LINE 和 Email（`mail/` 是寄信服務，現在接 Resend） |
| `src/line/` | LINE 的 webhook、連結和 Messaging API |
| `src/gosho-db/` | Prisma client、內容檔的格式和匯入、獎章 |
| `prisma/schema.prisma` | 資料表 |
| `migrations/` | D1 的 migration（Wrangler 套用） |

運作細節在[運作原理](how-it-works.md)。

## 匯出和還原你的資料

「設定」→「匯出與匯入」的「匯出我的資料」可以下載你的筆記、讀完的紀錄、送出紀錄、徽章、每日實踐和訂閱設定。不含御書原文，只有篇名和段落編號。

- **JSON**：完整的資料，適合交給 AI agent 分析，也可以放回去。
- **Markdown**：筆記照篇章排好，適合自己讀。

把 JSON 放回去（例如搬到新的部署）：在同一頁的「從檔案匯入」選檔案，或用指令。同一筆會被覆蓋，其他資料不動；段落編號不一樣時照同一頁對過去，對不到的跳過並列出來。格式在[匯出檔格式](export-format.md)：

```bash
pnpm content restore gosho-daily-2026-12-19.json            # 本機的 D1
pnpm content restore gosho-daily-2026-12-19.json --remote   # Cloudflare 上的 D1
```
