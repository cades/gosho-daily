# 每點一下都要等？讓程式靠近資料庫（選用）

在 app 裡換頁、打開御書或存檔，每次都要等一秒以上時才需要看這段。要用電腦，會打幾個指令，大約 10 分鐘。

資料庫固定在一個地方，程式則預設在你連進 Cloudflare 的地方執行，兩邊可能離很遠。例如從台灣上網，有時會從美國聖荷西連進 Cloudflare，資料庫卻在新加坡，程式每查一次資料都要橫跨太平洋來回。把程式固定在資料庫旁邊就好。

## 先看是不是這個問題

1. **你從哪裡連進 Cloudflare**：用瀏覽器打開 `你的網址/cdn-cgi/trace`，找 `colo=` 那一行。後面三個字母是機場代碼，例如 `SJC` 是聖荷西。
2. **資料庫在哪裡**：先裝 [Node.js](https://nodejs.org)（22.19 以上），再打開終端機（Windows 用 PowerShell）執行下面兩行。第一行會打開瀏覽器請你登入 Cloudflare；部署時改過資料庫名稱的話，把 `gosho-daily` 換成你的。

   ```
   npx wrangler login
   npx wrangler d1 execute gosho-daily --remote --json --command "select 1"
   ```

   在結果裡找 `served_by_colo`，例如 `"SIN"` 是新加坡。

兩個代碼一樣，或是在附近的城市，就不用改，慢是別的原因。離很遠（例如 `SJC` 和 `SIN`）再往下做。

## 把程式固定在資料庫旁邊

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
2. 登入 [GitHub](https://github.com)，打開[安裝說明](install.md)第 2 步部署時建立的那個 repo，點 `wrangler.jsonc`，再點右上角的鉛筆。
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

想改回來，把加的那一行刪掉再存一次。之後照[安裝說明的「更新到新版」](install.md#更新到新版)做時，`wrangler.jsonc` 會被新的檔案蓋掉，這一行要再加一次。

回到[安裝說明](install.md)。
