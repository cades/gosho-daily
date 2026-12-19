import {
  connectLineAction,
  toggleLineAction,
  unlinkLineAction,
} from "~/app/(app)/settings/actions";
import { disabledReasonLabel } from "~/subscription/copy";

import { secondaryButtonClass } from "~/components/styles";

const buttonClass = `${secondaryButtonClass} !px-4 !py-1.5`;

type Props = {
  channel: {
    displayName: string | null;
    enabled: boolean;
    disabledReason: string | null;
  } | null;
  /** Set when LINE could not be reached to start linking. */
  unreachable: boolean;
};

function lineReasonLabel(reason: string | null): string | null {
  if (reason === "BLOCKED") return "你封鎖了官方帳號，在 LINE 解除封鎖後就會繼續收到";
  return disabledReasonLabel(reason);
}

/** Shown only when the site has its own LINE Official Account set up. */
export function LineChannelRow({ channel, unreachable }: Props) {
  const reason = lineReasonLabel(channel?.disabledReason ?? null);
  const blocked = channel?.disabledReason === "BLOCKED";

  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <span className="text-sm text-foreground">
        LINE
        {channel && (
          <span className="ml-3 text-muted-foreground">
            {channel.displayName ?? "已連結"}
          </span>
        )}
        {reason && <span className="block text-xs text-warning">{reason}</span>}
        {unreachable && (
          <span className="block text-xs text-warning">
            連不上 LINE，請確認 channel access token 設對了再試一次
          </span>
        )}
      </span>
      {!channel ? (
        <form action={connectLineAction}>
          <button type="submit" className={buttonClass}>
            連結 LINE
          </button>
        </form>
      ) : (
        <span className="flex items-center gap-2">
          {!blocked && (
            <form action={toggleLineAction}>
              <input type="hidden" name="enabled" value={channel.enabled ? "0" : "1"} />
              <button type="submit" className={buttonClass}>
                {channel.enabled ? "關閉" : "開啟"}
              </button>
            </form>
          )}
          <form action={unlinkLineAction}>
            <button type="submit" className={buttonClass}>
              解除連結
            </button>
          </form>
        </span>
      )}
    </li>
  );
}
