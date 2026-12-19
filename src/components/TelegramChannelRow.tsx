import {
  connectTelegramAction,
  toggleTelegramAction,
  unlinkTelegramAction,
} from "~/app/(app)/settings/actions";
import { disabledReasonLabel } from "~/subscription/copy";

import { secondaryButtonClass } from "~/components/styles";

const buttonClass = `${secondaryButtonClass} !px-4 !py-1.5`;

type Props = {
  configured: boolean;
  channel: {
    displayName: string | null;
    enabled: boolean;
    disabledReason: string | null;
  } | null;
};

function ConnectButton() {
  return (
    <form action={connectTelegramAction}>
      <button type="submit" className={buttonClass}>
        連結 Telegram
      </button>
    </form>
  );
}

export function TelegramChannelRow({ configured, channel }: Props) {
  const reason = disabledReasonLabel(channel?.disabledReason ?? null);
  const blocked = channel?.disabledReason === "BLOCKED";

  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <span className="text-sm text-foreground">
        Telegram
        {channel && (
          <span className="ml-3 text-muted-foreground">
            {channel.displayName ?? "已連結"}
          </span>
        )}
        {reason && <span className="block text-xs text-warning">{reason}</span>}
      </span>
      {!configured ? (
        <span className="text-sm text-muted-foreground">Telegram 尚未設定</span>
      ) : !channel || blocked ? (
        <ConnectButton />
      ) : (
        <span className="flex items-center gap-2">
          <form action={toggleTelegramAction}>
            <input
              type="hidden"
              name="enabled"
              value={channel.enabled ? "0" : "1"}
            />
            <button type="submit" className={buttonClass}>
              {channel.enabled ? "關閉" : "開啟"}
            </button>
          </form>
          <form action={unlinkTelegramAction}>
            <button type="submit" className={buttonClass}>
              解除連結
            </button>
          </form>
        </span>
      )}
    </li>
  );
}
