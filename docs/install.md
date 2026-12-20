# 安裝說明：架一個只給自己用的讀御書 app

裝好之後，你會有一個自己的網址，每天照你選的時間送一段御書到 Telegram、LINE 或 Email（都是選用），也可以直接在網站上讀。

不用會寫程式，跟著點就好，大約 15 分鐘。全部免費。下面四步做完 app 就能用；收通知、換登入方式這些選用的設定，各有一份說明，最後面有連結。

## 先準備帳號

| 帳號 | 做什麼 | 費用 |
|---|---|---|
| [GitHub](https://github.com/signup) | 放你自己的那一份程式 | 免費 |
| [Cloudflare](https://dash.cloudflare.com/sign-up) | 執行程式、存資料的地方 | 免費 |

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

## 接下來（都是選用）

想每天收到御書，選一個或幾個管道接上：

| 管道 | 要準備 | 說明 |
|---|---|---|
| Telegram | 一個 Telegram 帳號 | [用 Telegram 收](telegram.md) |
| LINE | 一個 LINE 官方帳號（免費） | [用 LINE 收](line.md) |
| Email | 一個 Resend 帳號（免費） | [用 Email 收](email.md) |

其他：

- **不想每次貼鑰匙**：照[登入方式](sign-in.md)新增 passkey，用 Face ID 或指紋登入（建議）。
- **每點一下都要等一秒以上**：照[讓程式靠近資料庫](speed.md)檢查。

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
8. 之前設定過[讓程式靠近資料庫](speed.md)的話，把 `wrangler.jsonc` 裡的那一行再加回去。

出現紅色叉叉表示這次沒有更新成功，原本的版本會繼續運作。到[這裡](https://github.com/cades/gosho-daily/issues)開一個 issue，附上截圖。

不要用「再按一次部署按鈕」來更新：那個按鈕是用來裝新的一份，不是更新原本那份。

## 卡住了？

| 狀況 | 怎麼辦 |
|---|---|
| 網站說「這個網站還沒設定鑰匙」 | 做第 3 步 |
| 網站說「GOSHO_KEY 太短了」 | 鑰匙至少要 12 個字，建議 20 個字以上。到第 3 步換一把長的 |
| 鑰匙不對 | 確認輸入的跟 Cloudflare 裡 `GOSHO_KEY` 的值一樣，前後沒有多的空白 |
| 想換鑰匙 | 照第 3 步改成新的。所有登入中的裝置會被登出，passkey 和 Telegram 裡舊的連結也會失效。用新鑰匙登入，再到「設定」→「登入方式」重新新增 passkey |
| 一直顯示「正在從官網抓御書」，數字不動 | 官網可能暫時沒回應，程式會每 10 分鐘再試。想看卡在哪裡：Cloudflare 後台 → **Workers & Pages** → **Workflows** → **gosho-daily-fetch-book**。超過一天都沒動，到 [這裡](https://github.com/cades/gosho-daily/issues) 開 issue |
| 每點一下都要等一秒以上 | 先更新到新版。還是慢的話，照[讓程式靠近資料庫](speed.md)檢查 |
| Telegram、LINE、Email 或登入方式的問題 | 看各自說明最後的「卡住了？」：[Telegram](telegram.md#卡住了)、[LINE](line.md#卡住了)、[Email](email.md#卡住了)、[登入方式](sign-in.md#卡住了) |
| 部署失敗或畫面跟上面寫的不一樣 | 到 [這裡](https://github.com/cades/gosho-daily/issues) 開一個 issue，附上截圖 |

## 注意

- 這不是創價學會的官方工具。信仰和教學上的問題，以學會的指導為準。
- 抓下來的字可能因為官網改版而解析錯。引用之前點「官網原文」連結核對，以官網和紙本為準。
- 鑰匙、Telegram token、Resend 的 key 和 LINE 的 channel secret、access token 要自己保管好。這個程式「按現狀」提供，作者不負任何保證或責任，詳見 [README 的「使用風險」](../README.md#使用風險)。
- 只給自己學習用。不要把網址和鑰匙給別人，也不要把全文匯出或大量轉貼。
- 詳細的版權說明在 [COPYRIGHT.md](../COPYRIGHT.md)，程式怎麼運作在 [how-it-works.md](how-it-works.md)。
