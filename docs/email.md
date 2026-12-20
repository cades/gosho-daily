# 用 Email 收御書（選用）

想每天在信箱收到御書，要有一個寄信服務幫你寄。這裡用 [Resend](https://resend.com)，免費方案一天最多 100 封，自己用很夠。跟 Telegram 可以只選一個，也可以兩個都開。

1. 到 [Resend](https://resend.com/signup) 註冊，記得你註冊用的 email。
2. 登入後到 **API Keys** → **Create API Key**，名字隨便取，權限選 **Sending access**，按 **Add**。它會給你一串 `re_` 開頭的 key，只會顯示這一次，先存在密碼管理器裡。這串 key 等於寄信的密碼，不要給別人。
3. 回到 Cloudflare 後台你的 Worker → **Settings** → **Variables and Secrets** → **Add**：Type 選 **Secret**，名稱 `RESEND_API_KEY`，值貼上那串 key。
4. 按 **Deploy**（或 Save）。
5. 回到你的網址，打開「設定」→「通知」，在 Email 那一列填**你註冊 Resend 的那個 email**，按「寄確認信」。
6. 到信箱打開「確認用這個信箱收御書」，按「確認這個信箱」，再按頁面上的「確認」。之後就會照你選的時間收到信。

**只能寄到你註冊 Resend 的信箱**：沒有自己的網域時，信是從 Resend 的測試寄件地址（`onboarding@resend.dev`）寄出，Resend 只讓它寄到你的帳號信箱。這個 app 只給你自己用，所以剛好夠。

**想寄到別的信箱，或用自己的寄件地址**：要有自己的網域。在 Resend 的 **Domains** 加入網域，照畫面到你的網域商加 DNS 紀錄，等它顯示 Verified。再到 Worker 的 **Variables and Secrets** 加一個 **Text** 變數 `EMAIL_FROM`，值像 `御書每日研讀 <gosho@你的網域>`，按 **Deploy**。

每封信最下面都有「取消 Email 通知」，按了就不會再寄，其他通知和進度都不受影響。想暫時不收，也可以在「設定」→「通知」按「關閉」。

## 卡住了？

| 狀況 | 怎麼辦 |
|---|---|
| 通知設定頁寫「Email 尚未設定」 | `RESEND_API_KEY` 還沒加，或加完沒按 Deploy。照上面第 3、4 步 |
| 按「寄確認信」說只能寄到註冊 Resend 的信箱 | 改填你註冊 Resend 用的 email，或照上面「想寄到別的信箱」那段改用自己的網域 |
| 按「寄確認信」說寄不出去 | 確認 `RESEND_API_KEY` 是完整的 `re_` 開頭那串，前後沒有空白。到 Resend 後台的 **Emails** 或 **Logs** 看有沒有錯誤 |
| 確認信或御書的信收不到 | 先看垃圾信匣。用測試寄件地址的信比較容易被當成垃圾信，把 `onboarding@resend.dev` 加進聯絡人 |

回到[安裝說明](install.md)。
