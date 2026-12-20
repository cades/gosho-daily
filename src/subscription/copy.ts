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
    case "UNVERIFIED":
      return "還沒確認，按確認信裡的連結就會開始寄";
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

type ChannelHintState = { disabledReason: string | null } | null;

export function noChannelsHint(
  telegram: ChannelHintState,
  telegramConfigured: boolean,
  email: ChannelHintState = null,
  emailConfigured = false,
  line: ChannelHintState = null,
  lineConfigured = false,
): string {
  if (emailConfigured && email?.disabledReason === "UNVERIFIED")
    return "按確認信裡的連結，就會開始用 Email 收到御書。";
  if (telegramConfigured && telegram?.disabledReason === "BLOCKED")
    return "重新連結下面的 Telegram，就會收到御書。";
  if (lineConfigured && line?.disabledReason === "BLOCKED")
    return "在 LINE 解除封鎖你的官方帳號，就會收到御書。";
  if (telegramConfigured && telegram)
    return "打開下面的 Telegram 通知，就會收到御書。";
  if (lineConfigured && line) return "打開下面的 LINE 通知，就會收到御書。";
  if (emailConfigured && email) return "打開下面的 Email 通知，就會收到御書。";
  const chats = [
    ...(telegramConfigured ? ["Telegram"] : []),
    ...(lineConfigured ? ["LINE"] : []),
  ];
  const ways = [
    ...(chats.length > 0 ? [`連結下面的 ${chats.join(" 或 ")}`] : []),
    ...(emailConfigured ? [chats.length > 0 ? "或填你的 Email" : "在下面填你的 Email"] : []),
  ];
  if (ways.length > 0) return `${ways.join("，")}，就會收到御書。`;
  return "這個網站還沒設定通知管道。照安裝說明的第 5 步接 Telegram，或照「用 LINE 收」「用 Email 收」那兩段接 LINE、Email，就能在這裡打開。";
}
