import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { pauseLinkStatus, verifyAction } from "~/actions/links";
import { emailReceiving } from "~/actions/stopEmail";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { TELEGRAM_WEB_APP_SCRIPT, telegramEntryHref } from "~/telegram/entry";

import { CenteredPage } from "~/components/CenteredPage";
import { primaryButtonClass } from "~/components/styles";

import { ConfirmLinkForm } from "./ConfirmLinkForm";
import { pauseFromLink, stopEmailFromLink } from "./actions";

export const metadata: Metadata = {
  title: "御書每日研讀",
  robots: { index: false, follow: false },
};

const settingsHref = telegramEntryHref("/settings/notifications");
const webSettingsHref = "/settings/notifications";

function SettingsLink({ href = settingsHref }: { href?: string }) {
  return (
    <Link
      href={href}
      className="mt-6 inline-block text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground"
    >
      到通知設定頁
    </Link>
  );
}

export default async function ActionPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const claims = await verifyAction(token, getServerEnv().actionSecret);
  if (!claims)
    return (
      <CenteredPage>
        <p className="text-foreground">這個連結已經失效</p>
      </CenteredPage>
    );

  if (claims.action === "swap")
    return (
      <CenteredPage>
        <Script src={TELEGRAM_WEB_APP_SCRIPT} />
        <p className="text-foreground">想換主題的話，可以到設定頁換路線。</p>
        <Link href={settingsHref} className={`mt-6 ${primaryButtonClass}`}>
          到設定頁換路線
        </Link>
      </CenteredPage>
    );

  if (claims.action === "stop-email") {
    if (!(await emailReceiving(db(), claims.memberId)))
      return (
        <CenteredPage>
          <p className="text-foreground">Email 通知已經關閉了</p>
          <SettingsLink href={webSettingsHref} />
        </CenteredPage>
      );
    return (
      <CenteredPage>
        <ConfirmLinkForm
          token={token}
          action={stopEmailFromLink}
          question="確定不再用 Email 收御書嗎？"
          detail="其他通知方式和閱讀進度都不受影響。"
          confirm="取消 Email 通知"
          done="已經取消 Email 通知，不會再寄信給你"
          settingsHref={webSettingsHref}
        />
      </CenteredPage>
    );
  }

  const status = await pauseLinkStatus(db(), claims.memberId);
  if (status !== "can-pause")
    return (
      <CenteredPage>
        <Script src={TELEGRAM_WEB_APP_SCRIPT} />
        <p className="text-foreground">
          {status === "unsubscribed"
            ? "已經取消訂閱了，不會再收到通知"
            : "已經暫停了"}
        </p>
        <SettingsLink />
      </CenteredPage>
    );

  return (
    <CenteredPage>
      <Script src={TELEGRAM_WEB_APP_SCRIPT} />
      <ConfirmLinkForm
        token={token}
        action={pauseFromLink}
        question="確定要暫停嗎？進度會保留"
        confirm="暫停"
        done="已經暫停了，進度會保留"
        settingsHref={settingsHref}
      />
    </CenteredPage>
  );
}
