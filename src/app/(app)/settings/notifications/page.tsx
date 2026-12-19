import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { noChannelsHint, notReceivingLine } from "~/subscription/copy";
import { notificationState } from "~/subscription/settings";

import { RefreshOnReturn } from "~/components/RefreshOnReturn";
import { SettingsSubpage } from "~/components/SettingsSubpage";
import { TelegramChannelRow } from "~/components/TelegramChannelRow";
import { cardClass, cardTitleClass, secondaryButtonClass } from "~/components/styles";

import { HoldHint } from "../HoldHint";
import { pauseAction, resumeAction } from "../actions";

export default async function NotificationSettingsPage() {
  const { memberId } = await requireMember("/settings/notifications");
  const telegramConfigured = getServerEnv().telegram !== null;
  const [subscriber, telegram, state] = await Promise.all([
    db().subscriber.findUniqueOrThrow({ where: { memberId } }),
    db().contactChannel.findUnique({
      where: { memberId_type: { memberId, type: "TELEGRAM" } },
    }),
    notificationState(db(), memberId, new Date()),
  ]);

  return (
    <SettingsSubpage title="通知設定">
      <RefreshOnReturn />
      {!state.receiving && (
        <p className="rounded-lg bg-muted p-3 text-sm text-foreground">
          目前不會收到任何通知，進度都還在。
          {state.reason === "no-channels" && noChannelsHint(telegram, telegramConfigured)}
        </p>
      )}
      <HoldHint reason={state.reason} />

      <section className={cardClass}>
        <h2 className={cardTitleClass}>通知管道</h2>
        <ul className="mt-2">
          <TelegramChannelRow configured={telegramConfigured} channel={telegram} />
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
