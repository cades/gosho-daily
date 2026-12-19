# 用 AI 產生摘要、背景、圖卡和考題

開源版只附官網的御書原文和白話文。概要、時代背景、段落地圖、背景圖卡和考題，可以用你自己的 AI agent（例如 Claude Code）產生，再匯入**你自己的**資料庫。這份文件說明整個流程。

這個 repo 只提供產生的方法：說明、prompt、格式定義（JSON Schema）和一份全部用假文字的範例。**repo 裡沒有任何官方內文，也沒有任何產生好的內容。**

## 先讀這一段：版權和正確性

- **這是衍生內容。** AI 產生的摘要、背景和圖卡，是根據有版權的官方譯文整理的；考題是從官方的考卷轉過來的。版權屬於創價學會，你只能自己學習用。
- **不要分享，也不要放進 git。** 不要把產生的檔案上傳、轉貼、做成給別人用的服務，也不要 commit 回這個 repo 或你的 fork。`.gitignore` 已經排除 `notes/` 資料夾，建議檔案都放在那裡。
- **AI 會出錯。** 它寫的摘要和背景可能有錯，或跟學會的解釋不同。畫面上這些內容會標「AI 產生，非官方指導」，並附上出處連結。讀的時候請對照原文，以官方的指導為準。
- 以上是這個專案的整理，**不是法律意見**。

## 需要什麼

- 已經照[安裝說明](install.md)部署好，官網的御書已經抓完（畫面上不再顯示「正在從官網抓」）。
- 在自己電腦上 clone 你的 repo、`pnpm install`，並用 `pnpm wrangler login` 登入 Cloudflare。
- `wrangler.jsonc` 的 `d1_databases` 裡填上你的 `database_id`（Cloudflare 後台 → D1 → 你的資料庫），下面加了 `--remote` 的指令才連得到 Cloudflare 上的資料庫。這一行只留在你自己的電腦，不用 commit。
- 一個能讀檔、寫檔、跑指令的 AI agent。

## 流程

### 1. 列出所有篇

```bash
mkdir -p notes
pnpm content gosho-text --remote > notes/gosho-list.json
```

每一篇有 `id`、篇名、冊和頁，`hasNotes` 表示是不是已經有概要。

### 2. 取出一篇的原文給 agent

```bash
pnpm content gosho-text <篇的 id> --remote > notes/<篇的 id>.json
```

這個檔案有這一篇每一段的 `id`、文言文、白話文、頁碼和官網網址，還有這篇分成哪幾段閱讀（`readings`）。

### 3. 請 agent 產生筆記

把對應的 prompt 貼給 agent，附上第 2 步的檔案：

| 要產生的東西 | prompt |
|---|---|
| 概要、時代背景、段落地圖 | [`prompts/notes.md`](../prompts/notes.md) |
| 背景圖卡 | [`prompts/figures.md`](../prompts/figures.md) |
| 考題（從官網的考卷 PDF 轉） | [`prompts/exam-questions.md`](../prompts/exam-questions.md) |

agent 要寫出一個符合 [`schemas/notes.schema.json`](../schemas/notes.schema.json) 的檔案。格式長什麼樣子，看 [`examples/notes.example.json`](../examples/notes.example.json)（全部是假文字）。

一個檔案可以放很多篇和很多題。

### 4. 先匯入本機試，再匯入 Cloudflare

```bash
pnpm content import-notes notes/我的筆記.json           # 本機的 D1，pnpm dev 可以看
pnpm content import-notes notes/我的筆記.json --remote  # Cloudflare 上的 D1
```

匯入前會先檢查：格式不對、缺出處、段落或閱讀的 id 不是這一篇的，都會被擋下來，並說是哪一欄。照著改再匯入就好。

同一篇再匯入一次，會用新的內容取代舊的；同一個 id 的考題也一樣。沒有放進檔案的篇和題目不會被動到。

## 出處規則

每一樣內容都要附出處，證明不是隨便生成的：

- **每一篇的筆記**：`sources` 至少要有一個連到官網（cht.sgilibrary.org）這一篇的網址。畫面上會顯示成可以點的「出處」。
- **概要、背景、段落地圖的每一句**：句尾標 `〔冊:頁〕`（例如 `〔1:23〕`，別冊寫 `7`），畫面上點了會跳到那一頁的原文。不要用 `〔推論〕`，匯入時會被擋下來。
- **圖卡的每一個區塊**：`sources` 欄位放 `〔冊:頁〕`。
- **每一題**：`source` 一定要填官網考卷 PDF 的網址，畫面上每一題都附這個連結。

出處的網址只能是官方網站：cht.sgilibrary.org、www.twsgi.org.tw、www.sokaglobal.org。

## 格式定義

`schemas/notes.schema.json` 是從程式裡的格式（`src/gosho-db/notes/format.ts`）產生的。改了格式之後，用這個指令重新產生：

```bash
pnpm content notes-schema > schemas/notes.schema.json
```

測試會檢查兩者一致。
