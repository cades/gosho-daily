# gosho-daily：御書每日研讀

一個只給你自己用的讀御書 app。照你選的頻率，每天送一段御書（文言文＋白話文）到 Telegram、LINE 或 Email，讀完才送下一段；可以寫筆記、看年表、蓋獎章。

架在你自己的 Cloudflare 帳號上，全部免費。御書原文在部署之後，才從[御書文白並列本檢索網](https://cht.sgilibrary.org)抓進你自己的資料庫；這個 repo 不含任何御書內容。

非官方專案。

## 可以做什麼

| 功能 | 內容 |
|---|---|
| **每天一段** | 照頁序一天一頁，每天、每 2 天、每週都可以，時間自己選 |
| **讀完才送下一段** | 沒讀完不會越堆越多；一段沒讀，第 3 天和第 10 天各提醒一次 |
| **Telegram 推播** | 用你自己的 Telegram bot 收，也能在 Telegram 裡直接打開閱讀（選用） |
| **Email 通知** | 用你自己的 Resend 帳號寄到你的信箱（選用） |
| **LINE 推播** | 用你自己的 LINE 官方帳號收，按鈕直接打開閱讀（選用） |
| **文白對照** | 文言文、白話文並列，或只看其中一種 |
| **筆記** | 讀的時候在段落上寫筆記，全部收在一頁 |
| **年表** | 依執筆年排列每一篇，看哪些讀過、讀到一半 |
| **獎章** | 讀完一冊、讀完長篇、勤行打勾滿幾天，都會蓋一個章 |

## 安裝

不會寫程式也能裝，大約 15 分鐘，全部免費。照[安裝說明](docs/install.md)做：點下面的按鈕部署、設一把鑰匙、等它把御書抓完。之後在設定頁新增 passkey，就能用 Face ID 或指紋登入。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/cades/gosho-daily)

第一次登入之後，Worker 開始從官網抓御書，每分鐘約 20 頁，全部抓完大約要 2 個半小時。已經抓到的篇馬上就能讀。

## 內容從哪裡來

| 內容 | 從哪裡來 | 在不在這個 repo |
|---|---|---|
| 御書的篇名、執筆年月日、聖壽、對告眾、文言文、白話文 | 部署後從 [cht.sgilibrary.org](https://cht.sgilibrary.org) 抓進你自己的 D1 資料庫 | 不在 |
| 學習路線 | 照《御書文白並列本》的頁序，每冊一條，程式自動排 | 只有排法 |
| 摘要、時代背景、段落地圖、圖卡 | 你自己用 AI agent 從抓下來的原文產生，[說明和 prompt](docs/ai-notes.md) | 只有說明、prompt、格式和假資料範例 |
| 考題 | 你自己從台灣創價學會官網下載考卷 PDF，用 AI agent 轉，[說明和 prompt](docs/ai-notes.md) | 只有說明、prompt、格式和假資料範例 |
| 人物地點頁、辭典條目 | 不提供 | 不在 |

後三列是 app 支援、但這個開源版**不附**的內容。它們是根據官方內容另外整理的衍生內容，不在開源範圍裡，一開始是空的。你可以照 [docs/ai-notes.md](docs/ai-notes.md) 用自己的 AI agent 產生，只放在你自己的資料庫，只給自己學習用。畫面上會標「AI 產生，非官方指導」並附出處。

## 授權與版權

- **程式碼**：[MIT 授權](LICENSE)。
- **御書內容**：版權屬於創價學會，不在 MIT 範圍內。這個 repo 不含任何御書內容，測試用的頁面都是照網站結構手寫的假字。
- **只供個人學習**：每個人用自己的 Cloudflare 帳號架自己的一份，一定要設鑰匙，不做成給多人用的網站。

這不是官方專案。詳細的使用範圍、網站條款，以及這個專案怎麼配合，寫在 [COPYRIGHT.md](COPYRIGHT.md)。

## 使用風險

- **不是官方工具**：這個 app 不代表創價學會的立場。信仰和教學上的問題，以學會的指導為準。
- **抓下來的字可能有錯**：程式照網頁的版面解析，官網改版時可能解析錯、漏字或段落對不齊。引用之前，點每一篇的「官網原文」連結核對，以官網和紙本為準。
- **你的帳號你負責**：Worker 架在你自己的 Cloudflare 帳號上。費用、鑰匙保管、遵守網站的條款，都由你自己負責。免費方案就夠一個人用，付費方案會照用量計費。
- **不要分享**：不要把網址和鑰匙給別人，也不要把抓下來的全文匯出、轉貼或做成給多人用的服務。
- **不提供保證**：程式依 [MIT 授權](LICENSE)「按現狀」提供，作者不負任何保證或責任。

## 更多說明

| 文件 | 給誰看 |
|---|---|
| [安裝說明](docs/install.md) | 不會寫程式，想裝或更新 |
| [Telegram](docs/telegram.md)、[LINE](docs/line.md)、[Email](docs/email.md) | 接上收通知的管道（選用） |
| [登入方式](docs/sign-in.md) | 用 passkey 或 Cloudflare Access 登入（選用） |
| [運作原理](docs/how-it-works.md) | 想知道程式怎麼跑、怎麼抓官網、資料存在哪裡 |
| [用 AI 產生摘要、背景、圖卡和考題](docs/ai-notes.md) | 想替抓下來的御書加上概要、時代背景、圖卡和考題 |
| [匯出檔格式](docs/export-format.md) | 想讓別的 app 輸出可以匯入 gosho-daily 的檔案 |
| [開發說明](docs/development.md) | 想在自己電腦上跑、改程式、用指令部署、匯入自己的內容檔 |
| [版權與使用範圍](COPYRIGHT.md) | 想知道網站的條款，和這個專案怎麼配合 |

## 開發

```sh
pnpm install
pnpm test        # 單元測試和資料庫測試（用 Wrangler 在本機開的 D1）
pnpm typecheck
pnpm dev         # http://localhost:3010
```

測試用的頁面放在 `src/official/fixtures/`，是照網站結構手寫、內文換成假字的版本。真實網頁有版權，不要放進 repo（`research/` 已經寫進 `.gitignore`）。細節看[開發說明](docs/development.md)。
