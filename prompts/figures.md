# 產生背景圖卡

把下面整段貼給你的 AI agent，附上一篇御書的資料檔（`pnpm content gosho-text <篇的 id>` 產生的 JSON）。建議先做好這篇的摘要和時代背景（`prompts/notes.md`），圖卡是把時代背景畫成卡片。

---

你要幫我替一篇御書做背景圖卡，匯入我自己架的 gosho-daily。資料檔是這篇的文言文和白話文，每一段都有 `id`、頁碼（`page`）和官網網址（`officialUrl`）。

請寫出一個 JSON 檔，格式照 `schemas/notes.schema.json`（範例在 `examples/notes.example.json`），`gosho` 陣列裡放這一篇，填 `id`、`figures` 和 `sources`（同 `prompts/notes.md`；如果同一篇也有概要和背景，放在同一筆裡）。

`figures` 是幾張卡片。每張卡片：

- `title`：卡片標題，`tab`：分頁上的短名字，`form`：信件類用 `letter`。
- `blocks`：卡片內容，由幾種區塊組成，常用的有：
  - `facts`：一列一列的事實（收信人、地點、時間），每列有 `label`、`text`。
  - `people`：信裡的人，分組列出。
  - `timeline`：事情的先後，日期用農曆 `YYYY-MM-DD`。
  - `letter`：信的開頭或署名。
  每種區塊有哪些欄位，照 `schemas/notes.schema.json` 裡的定義。
- `sections`：這張卡片屬於哪幾節，對應時代背景的小標。
- `reading`：這張卡片只屬於某一段閱讀時，填資料檔 `readings` 裡的 `id`；屬於全篇就填 `null`。

規則：

1. **只根據資料檔的內容做。** 資料檔沒寫的人、地點、日期不要加，不要猜。
2. **每一個區塊都要有出處**：`sources` 欄位放 `〔冊:頁〕`，例如 `["〔1:23〕"]`。別冊的冊數寫 `7`。
3. **用你自己的話寫**，不要整段照抄白話文。
4. 寫完後用 `pnpm content import-notes 你的檔案.json` 匯入本機的資料庫，有錯它會說哪一欄錯，照著改。開 `pnpm dev` 看卡片長什麼樣子。

---

圖卡是根據有版權的官方譯文整理的衍生內容，只能自己學習用，不要分享或放進 git。畫面上會標「AI 產生，非官方指導」。
