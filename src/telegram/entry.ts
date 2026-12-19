export const TELEGRAM_WEB_APP_SCRIPT =
  "https://telegram.org/js/telegram-web-app.js";

export function telegramEntryHref(to: string): string {
  return `/telegram?to=${encodeURIComponent(to)}`;
}
