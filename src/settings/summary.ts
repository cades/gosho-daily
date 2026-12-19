import type { PasskeyListItem } from "~/auth/passkeys";
import { frequencyLabel } from "~/schedule/rules";
import { notReceivingLine, sendTimeLabel } from "~/subscription/copy";
import type { NotificationState } from "~/subscription/settings";

/** The line under each item on the settings page, saying how it is set now. */

export function challengeSummary({
  routeTitle,
  intervalDays,
  sendMinute,
}: {
  routeTitle: string | null;
  intervalDays: number;
  sendMinute: number;
}): string {
  return [routeTitle, frequencyLabel(intervalDays), sendTimeLabel(sendMinute)]
    .filter(Boolean)
    .join("・");
}

export function notificationSummary({
  reason,
  telegramConfigured,
}: {
  reason: NotificationState["reason"];
  telegramConfigured: boolean;
}): string {
  if (reason === null) return "Telegram 已開啟";
  if (reason === "no-channels" && !telegramConfigured) return "還沒設定 Telegram";
  return notReceivingLine(reason);
}

export function signInSummary(passkeys: Pick<PasskeyListItem, "problem">[]): string {
  if (passkeys.length === 0) return "還沒有 passkey";
  const usable = passkeys.filter(({ problem }) => !problem).length;
  return usable > 0 ? `${usable} 個 passkey` : "passkey 已失效，要重新新增";
}
