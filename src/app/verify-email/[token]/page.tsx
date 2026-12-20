import type { Metadata } from "next";
import { db } from "~/db";
import { pendingAddress } from "~/subscription/email";

import { CenteredPage } from "~/components/CenteredPage";

import { ConfirmLinkForm } from "~/app/a/[token]/ConfirmLinkForm";

import { confirmEmailFromLink } from "./actions";

export const metadata: Metadata = {
  title: "御書每日研讀",
  robots: { index: false, follow: false },
};

// A button, not the visit, confirms the address: mail scanners open links
// on their own.
export default async function VerifyEmailPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const address = await pendingAddress(db(), token, new Date());
  if (!address)
    return (
      <CenteredPage>
        <p className="text-foreground">
          這個連結已經失效。到通知設定頁按「重寄確認信」再試一次。
        </p>
      </CenteredPage>
    );

  return (
    <CenteredPage>
      <ConfirmLinkForm
        token={token}
        action={confirmEmailFromLink}
        question="用這個信箱收御書嗎？"
        detail={address}
        confirm="確認"
        done="好了，之後御書會寄到這個信箱"
        settingsHref="/settings/notifications"
      />
    </CenteredPage>
  );
}
