import type { NotificationState } from "./settings";

function dayPeriod(hour: number): string {
  if (hour < 5) return "凌晨";
  if (hour < 12) return "早上";
  if (hour < 13) return "中午";
  if (hour < 18) return "下午";
  return "晚上";
}

export function sendTimeLabel(minute: number): string {
  const hour = Math.floor(minute / 60);
  const clockHour = hour % 12 === 0 ? 12 : hour % 12;
  const minutes = String(minute % 60).padStart(2, "0");
  return `${dayPeriod(hour)} ${clockHour}:${minutes}`;
}

export function holdHint(reason: NotificationState["reason"]): string | null {
  switch (reason) {
    case "not-onboarded":
      return "完成開始設定之後就會收到御書。";
    default:
      return null;
  }
}

export function disabledReasonLabel(reason: string | null): string | null {
  switch (reason) {
    case null:
      return null;
    case "BOUNCED":
      return "信寄不到這個信箱";
    case "COMPLAINED":
      return "這個信箱回報了垃圾信";
    case "BLOCKED":
      return "你封鎖了 bot，重新連結後才能收到";
    default:
      return "這個管道目前無法使用";
  }
}

export function notReceivingLine(
  reason: Exclude<NotificationState["reason"], null>,
): string {
  switch (reason) {
    case "not-onboarded":
      return "還沒完成開始設定";
    case "unsubscribed":
      return "你已取消訂閱";
    case "paused":
      return "推播已暫停";
    case "no-channels":
      return "還沒有打開任何通知";
  }
}

export function noChannelsHint(
  telegram: { disabledReason: string | null } | null,
  telegramConfigured: boolean,
): string {
  if (!telegramConfigured)
    return "這個網站還沒設定 Telegram。照安裝說明的第 5 步做完，就能在這裡連結。";
  if (!telegram) return "連結下面的 Telegram，就會收到御書。";
  if (telegram.disabledReason === "BLOCKED")
    return "重新連結下面的 Telegram，就會收到御書。";
  return "打開下面的 Telegram 通知，就會收到御書。";
}
