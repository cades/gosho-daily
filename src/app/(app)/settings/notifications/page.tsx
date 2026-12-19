import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { noChannelsHint, notReceivingLine } from "~/subscription/copy";
import { notificationState } from "~/subscription/settings";

import { EmailChannelRow, parseEmailNotice } from "~/components/EmailChannelRow";
import { LineChannelRow } from "~/components/LineChannelRow";
import { RefreshOnReturn } from "~/components/RefreshOnReturn";
import { SettingsSubpage } from "~/components/SettingsSubpage";
import { TelegramChannelRow } from "~/components/TelegramChannelRow";
import { cardClass, cardTitleClass, secondaryButtonClass } from "~/components/styles";

import { HoldHint } from "../HoldHint";
import { pauseAction, resumeAction } from "../actions";

export default async function NotificationSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; line?: string }>;
}) {
  const { memberId } = await requireMember("/settings/notifications");
  const env = getServerEnv();
  const telegramConfigured = env.telegram !== null;
  const emailConfigured = env.email !== null || env.dev.outbox;
  const lineConfigured = env.line !== null;
  const [subscriber, telegram, email, line, state, params] = await Promise.all([
    db().subscriber.findUniqueOrThrow({ where: { memberId } }),
    db().contactChannel.findUnique({
      where: { memberId_type: { memberId, type: "TELEGRAM" } },
    }),
    db().contactChannel.findUnique({
      where: { memberId_type: { memberId, type: "EMAIL" } },
    }),
    lineConfigured
      ? db().contactChannel.findUnique({
          where: { memberId_type: { memberId, type: "LINE" } },
        })
      : null,
    notificationState(db(), memberId, new Date()),
    searchParams,
  ]);

  return (
    <SettingsSubpage title="通知設定">
      <RefreshOnReturn />
      {!state.receiving && (
        <p className="rounded-lg bg-muted p-3 text-sm text-foreground">
          目前不會收到任何通知，進度都還在。
          {state.reason === "no-channels" &&
            noChannelsHint(
              telegram,
              telegramConfigured,
              email,
              emailConfigured,
              line,
              lineConfigured,
            )}
        </p>
      )}
      <HoldHint reason={state.reason} />

      <section className={cardClass}>
        <h2 className={cardTitleClass}>通知管道</h2>
        <ul className="mt-2 divide-y divide-border">
          <TelegramChannelRow configured={telegramConfigured} channel={telegram} />
          {lineConfigured && (
            <LineChannelRow channel={line} unreachable={params.line === "unreachable"} />
          )}
          <EmailChannelRow
            configured={emailConfigured}
            usingTestSender={env.email?.usingTestSender ?? false}
            notice={parseEmailNotice(params.email)}
            channel={email}
          />
        </ul>
      </section>

      <section className={`${cardClass} flex flex-wrap gap-3`}>
        <h2 className={`${cardTitleClass} w-full`}>暫停與恢復</h2>
        {subscriber.status === "ACTIVE" ? (
          <form action={pauseAction}>
            <button type="submit" className={secondaryButtonClass}>
              暫停推播
            </button>
          </form>
        ) : (
          <>
            <p className="w-full text-sm text-muted-foreground">
              {notReceivingLine(subscriber.status === "PAUSED" ? "paused" : "unsubscribed")}。
            </p>
            <form action={resumeAction}>
              <button type="submit" className={secondaryButtonClass}>
                {subscriber.status === "PAUSED" ? "恢復推播" : "重新訂閱"}
              </button>
            </form>
          </>
        )}
      </section>
    </SettingsSubpage>
  );
}
