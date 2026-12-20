import {
  addEmailAction,
  removeEmailAction,
  resendEmailVerificationAction,
  toggleEmailAction,
} from "~/app/(app)/settings/actions";
import { disabledReasonLabel } from "~/subscription/copy";

import { fieldClass, secondaryButtonClass } from "~/components/styles";

const buttonClass = `${secondaryButtonClass} !px-4 !py-1.5`;

export type EmailNotice = "sent" | "invalid" | "taken" | "test-sender" | "failed";

const notices: Record<EmailNotice, { text: string; warning: boolean }> = {
  sent: { text: "確認信寄出了，按信裡的連結就完成。", warning: false },
  invalid: { text: "這個 Email 的格式不對，再檢查一次。", warning: true },
  taken: { text: "這個 Email 已經用在別的帳號。", warning: true },
  "test-sender": {
    text: "寄不出去。用 Resend 的測試寄件地址時，只能寄到你註冊 Resend 的那個信箱，請改填那個信箱。",
    warning: true,
  },
  failed: {
    text: "寄不出去。確認 RESEND_API_KEY 有設對，或稍後再試。",
    warning: true,
  },
};

export function parseEmailNotice(value: unknown): EmailNotice | null {
  return typeof value === "string" && value in notices
    ? (value as EmailNotice)
    : null;
}

type Props = {
  configured: boolean;
  usingTestSender: boolean;
  notice: EmailNotice | null;
  channel: {
    address: string;
    enabled: boolean;
    disabledReason: string | null;
  } | null;
};

function AddForm({ usingTestSender }: { usingTestSender: boolean }) {
  return (
    <form action={addEmailAction} className="flex w-full flex-wrap gap-2">
      <input
        type="email"
        name="address"
        required
        autoComplete="email"
        placeholder="you@example.com"
        aria-label="Email"
        className={`${fieldClass} min-w-0 flex-1`}
      />
      <button type="submit" className={buttonClass}>
        寄確認信
      </button>
      {usingTestSender && (
        <span className="w-full text-xs text-muted-foreground">
          目前用 Resend 的測試寄件地址，只能填你註冊 Resend 的那個信箱。
        </span>
      )}
    </form>
  );
}

export function EmailChannelRow({
  configured,
  usingTestSender,
  notice,
  channel,
}: Props) {
  const unverified = channel?.disabledReason === "UNVERIFIED";
  const reason = disabledReasonLabel(channel?.disabledReason ?? null);
  const shown = notice ? notices[notice] : null;

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <span className="min-w-0 text-sm text-foreground">
        Email
        {channel && (
          <span className="ml-3 break-all text-muted-foreground">
            {channel.address}
          </span>
        )}
        {reason && <span className="block text-xs text-warning">{reason}</span>}
      </span>
      {!configured ? (
        <span className="text-sm text-muted-foreground">
          Email 尚未設定，照安裝說明的「用 Email 收」設定
        </span>
      ) : !channel ? (
        <AddForm usingTestSender={usingTestSender} />
      ) : (
        <span className="flex items-center gap-2">
          {unverified ? (
            <form action={resendEmailVerificationAction}>
              <button type="submit" className={buttonClass}>
                重寄確認信
              </button>
            </form>
          ) : (
            <form action={toggleEmailAction}>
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
          <form action={removeEmailAction}>
            <button type="submit" className={buttonClass}>
              移除
            </button>
          </form>
        </span>
      )}
      {shown && (
        <p
          role={shown.warning ? "alert" : "status"}
          className={`w-full text-xs ${shown.warning ? "text-warning" : "text-muted-foreground"}`}
        >
          {shown.text}
        </p>
      )}
    </li>
  );
}
