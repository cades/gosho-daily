import { toggleEmailAction } from "~/app/(app)/settings/actions";
import { disabledReasonLabel } from "~/subscription/copy";

import { secondaryButtonClass } from "~/components/styles";

const buttonClass = `${secondaryButtonClass} !px-4 !py-1.5`;

type Props = {
  channel: {
    address: string;
    enabled: boolean;
    disabledReason: string | null;
  } | null;
};

export function EmailChannelRow({ channel }: Props) {
  const reason = disabledReasonLabel(channel?.disabledReason ?? null);

  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <span className="min-w-0 text-sm text-foreground">
        Email
        {channel && (
          <span className="ml-3 break-all text-muted-foreground">
            {channel.address}
          </span>
        )}
        {reason && <span className="block text-xs text-warning">{reason}</span>}
      </span>
      {channel && (
        <form action={toggleEmailAction} className="shrink-0">
          <input
            type="hidden"
            name="enabled"
            value={channel.enabled ? "0" : "1"}
          />
          <button type="submit" className={buttonClass}>
            {channel.enabled ? "關閉" : "開啟"}
          </button>
        </form>
      )}
    </li>
  );
}
