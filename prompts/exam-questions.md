# 把官網的考題轉成題目

台灣創價學會官網的〈各項教學考試歷年【試題與解答範例】〉頁（https://www.twsgi.org.tw/buddha-detail.php?b_id=1742）有歷年考題的 PDF。自己從那一頁下載一份，把下面整段貼給你的 AI agent，附上那份 PDF，再附上篇的清單（`pnpm content gosho-text` 不加 id，會列出所有篇）。

---

你要幫我把一份官方考試的 PDF 轉成題目，匯入我自己架的 gosho-daily，讀完一段御書時可以回想。

請寫出一個 JSON 檔，格式照 `schemas/notes.schema.json`（範例在 `examples/notes.example.json`），題目放在 `questions` 陣列，每一題：

- `id`：自己取，同一份考卷裡不重複，例如 `2026-任用-1`。`examId`：這份考卷，例如 `2026-任用`。
- `exam`：考試名稱，照 PDF 上寫的。`year`：年份。
- `kind`：選擇題 `choice`，填空題 `fill`。
- `passage`：題目前面附的引文，沒有就 `null`。`stem`：題目。
- 選擇題：`options` 是選項，`answerIndex` 是正確選項的位置（從 0 算）。填空題：`answers` 是正確答案。
- `readingIds`：這題考的是哪一篇的哪一段。先用篇名在清單裡找到篇，再用 `pnpm content gosho-text <篇的 id>` 找出那一段在哪個 reading 的 `id`。對不到的題目就不要放。
- `source`：**一定要填**。`title` 寫考試名稱和年份，`url` 填你下載的那份 PDF 的網址。

規則：

1. **照 PDF 原樣轉。** 題目、選項和答案照抄，不要改寫，也不要自己出題。PDF 上沒有答案的題目就不要放。
2. 看不清楚的字或掃描不清的題目就跳過，不要猜。
3. 寫完後用 `pnpm content import-notes 你的檔案.json` 匯入本機的資料庫，有錯它會說哪一欄錯，照著改。

---

考題的版權屬於台灣創價學會，只能自己學習用，不要分享或放進 git。畫面上每一題都會附上官網 PDF 的連結。
