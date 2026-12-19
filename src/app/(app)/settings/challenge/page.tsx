import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { loadRouteChoices } from "~/subscription/loadRouteChoices";

import { SettingsSubpage } from "~/components/SettingsSubpage";
import { ChallengeFields } from "~/components/challenge/ChallengeFields";
import { cardClass, primaryButtonClass } from "~/components/styles";

import { updateScheduleAction } from "../actions";

const messages: Record<string, string> = {
  invalid: "設定內容有誤，請再確認一次。",
  route: "這條學習路線已經不能選了，請重新選一次。",
};

const savedMessages: Record<string, string> = {
  "1": "已儲存。",
  switched: "已儲存，手上這一段換成新路線的下一段了。",
};

export default async function ChallengeSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { memberId } = await requireMember("/settings/challenge");
  const { error, saved } = await searchParams;
  const [subscriber, routes] = await Promise.all([
    db().subscriber.findUniqueOrThrow({ where: { memberId } }),
    loadRouteChoices(db(), memberId),
  ]);

  return (
    <SettingsSubpage title="學習挑戰">
      {error && messages[error] && (
        <p role="alert" className="text-sm text-warning">
          {messages[error]}
        </p>
      )}
      {saved && savedMessages[saved] && (
        <p role="status" className="text-sm text-muted-foreground">
          {savedMessages[saved]}
        </p>
      )}
      <form action={updateScheduleAction} className={`${cardClass} space-y-4`}>
        <ChallengeFields
          routes={routes}
          currentRouteId={subscriber.currentRouteId}
          intervalDays={subscriber.intervalDays}
          sendMinute={subscriber.sendMinute}
          mode="update"
        />
        <p className="text-xs text-muted-foreground">
          換路線時，手上這一段會換成新路線的下一段。
        </p>
        <button type="submit" className={primaryButtonClass}>
          儲存
        </button>
      </form>
    </SettingsSubpage>
  );
}
