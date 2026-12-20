import type { PasskeyListItem } from "~/auth/passkeys";
import type { ChannelType } from "~/gosho-db";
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

const CHANNEL_LABELS: Record<ChannelType, string> = {
  TELEGRAM: "Telegram",
  LINE: "LINE",
  EMAIL: "Email",
};

export function notificationSummary({
  reason,
  anyConfigured,
  enabled,
}: {
  reason: NotificationState["reason"];
  /** Whether the site has at least one way to send set up. */
  anyConfigured: boolean;
  /** The channels that are on, in the order to name them. */
  enabled: readonly ChannelType[];
}): string {
  if (reason === null)
    return enabled.length > 0
      ? `${enabled.map((type) => CHANNEL_LABELS[type]).join("、")} 已開啟`
      : "通知已開啟";
  if (reason === "no-channels" && !anyConfigured) return "還沒設定通知管道";
  return notReceivingLine(reason);
}

export function signInSummary(passkeys: Pick<PasskeyListItem, "problem">[]): string {
  if (passkeys.length === 0) return "還沒有 passkey";
  const usable = passkeys.filter(({ problem }) => !problem).length;
  return usable > 0 ? `${usable} 個 passkey` : "passkey 已失效，要重新新增";
}
