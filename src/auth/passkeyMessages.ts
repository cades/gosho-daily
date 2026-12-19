const byErrorName: Record<string, string> = {
  NotAllowedError: "沒有完成。可能是按了取消或等太久，再按一次試試。",
  InvalidStateError: "這台裝置已經有這個網站的 passkey 了，登出後就能用它登入。",
  SecurityError: "這個網址不能用 passkey。網址要用 https 開頭的網域，不能是 IP。",
};

export const PASSKEY_FAILED = "這次沒有成功，再按一次試試。";
export const PASSKEY_UNSUPPORTED = "這個瀏覽器不支援 passkey，請換一個瀏覽器，或用鑰匙登入。";
export const PASSKEY_UNKNOWN =
  "這個 passkey 不能在這裡登入。請用鑰匙登入，再到設定頁重新新增。";

/** What to tell the owner when the browser's passkey prompt fails. */
export function passkeyErrorMessage(error: unknown): string {
  return (error instanceof Error && byErrorName[error.name]) || PASSKEY_FAILED;
}
