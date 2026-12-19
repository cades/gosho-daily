# 匯出檔格式（第 2 版）

「設定」→「匯出與匯入」的「匯出我的資料」下載的 JSON，和「從檔案匯入」收的是同一個格式。其他 app 也可以照這個格式輸出，讓使用者把自己的紀錄搬進 gosho-daily。

- 正式定義：[`schemas/export.schema.json`](../schemas/export.schema.json)（JSON Schema，draft 2020-12）。程式裡的來源是 `src/export/format.ts`，改了之後用 `pnpm content export-schema > schemas/export.schema.json` 重新產生，測試會檢查兩者一致。
- 目前的版本：`version: 2`。匯入也收第 1 版（沒有 `location`）。

檔案只放**使用者自己的**紀錄：設定、筆記、讀完的紀錄、送出紀錄、徽章、每日實踐。**不放御書原文**，只放篇名和編號。

## 最外層

| 欄位 | 說明 |
|---|---|
| `format` | 固定是 `"gosho-daily-export"` |
| `version` | `2` |
| `exportedAt` | 匯出時間，ISO 8601，要帶時區（例如 `2026-12-19T12:00:00.000Z`） |
| `settings` | 訂閱設定，沒有就 `null` |
| `notes` | 筆記 |
| `completions` | 讀完的紀錄 |
| `deliveries` | 送出紀錄（可省略） |
| `badges` | 徽章（可省略） |
| `dailyPractice` | 每日實踐（可省略） |

所有時間都是 ISO 8601 並帶時區。

## 指到哪一段：`readingId` 和 `location`

筆記、讀完紀錄和送出紀錄都指到一段閱讀（reading），欄位是：

| 欄位 | 說明 |
|---|---|
| `readingId` | 那一段在寫出這個檔案的 app 裡的編號 |
| `readingTitle` | 那一段的標題，沒有就 `null` |
| `goshoId`、`goshoTitle` | 篇的編號和篇名 |
| `location` | 那一段在《御書文白並列本》的位置：`{ "volume": 冊, "firstPage": 起頁, "lastPage": 迄頁 }`。冊是 1～6，別冊寫 7。頁碼和 cht.sgilibrary.org 用的一樣 |

各個 gosho-daily 的段落編號不一定一樣（自己從官網抓的，編號是照頁分的）。匯入時：

1. 這個資料庫有同一個 `readingId`，就用它。
2. 沒有的話，用 `location` 找同幾頁的段落：
   - **讀完紀錄**：那幾頁的每一段都算讀完。
   - **筆記**：放到筆記所在那一頁（`paragraphPage`，沒有就用起頁）的段落，`paragraphId` 會清掉。
3. 還是找不到就跳過，匯入前的確認畫面會說有幾筆。

所以從**別的 app** 輸出時，`location` 一定要填，否則換到新的資料庫幾乎都對不到。

## 各個陣列

**`settings`**：`status`（`ACTIVE`、`PAUSED`、`UNSUBSCRIBED`）、`intervalDays`（幾天送一次）、`sendMinute`（一天中的第幾分鐘，使用者的時間）、`currentRouteId`（這裡沒有這條路線就保留原本的）、`onboardedAt`。

**`notes`**：`id`（同一個 id 再匯入會覆蓋）、上面的段落欄位、`paragraphId`、`paragraphPage`（`paragraphId` 那一段在第幾頁）、`body`（筆記內容）、`createdAt`、`updatedAt`。

**`completions`**：上面的段落欄位、`paragraphIds`、`completedAt`。

**`deliveries`**：`id`、上面的段落欄位、`routeId`、`sentAt`、`outcome`（`OPEN`、`COMPLETED`、`SWAPPED`）、`closedAt`。只匯入已經結束的，而且只在 `readingId` 對得到時匯入。

**`badges`**：`badgeId`、`title`、`description`、`awardedAt`。這裡有定義的徽章才匯入；其他的，匯入後會依讀完的紀錄重新計算。

**`dailyPractice`**：`day`（`YYYY-MM-DD`）、`gongyoAt`、`goal`。

## 匯入的規則

- 同一筆（同一個筆記 id、同一段的讀完紀錄、同一天的每日實踐）用檔案裡的覆蓋，其他資料不會被刪掉。同一個檔案匯入兩次，結果一樣。
- 檔案上限 5 MB。
- 格式不對會整個擋下來，並說是哪一欄錯。

## 範例

```json
{
  "format": "gosho-daily-export",
  "version": 2,
  "exportedAt": "2026-12-19T12:00:00.000Z",
  "settings": { "status": "ACTIVE", "intervalDays": 1, "sendMinute": 420, "currentRouteId": null, "onboardedAt": "2026-11-01T00:00:00.000Z" },
  "notes": [
    {
      "id": "note-1",
      "readingId": "r-1",
      "readingTitle": null,
      "goshoId": "g-1",
      "goshoTitle": "範例篇名",
      "location": { "volume": 1, "firstPage": 10, "lastPage": 11 },
      "paragraphId": null,
      "paragraphPage": null,
      "body": "範例筆記",
      "createdAt": "2026-12-01T12:00:00.000Z",
      "updatedAt": "2026-12-01T12:00:00.000Z"
    }
  ],
  "completions": [],
  "deliveries": [],
  "badges": [],
  "dailyPractice": [{ "day": "2026-12-01", "gongyoAt": null, "goal": "範例目標" }]
}
```
