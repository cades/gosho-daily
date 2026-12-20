import { redirect } from "next/navigation";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { DEFAULT_SEND_MINUTE } from "~/schedule/rules";
import { loadRouteChoices } from "~/subscription/loadRouteChoices";

import { CenteredPage } from "~/components/CenteredPage";
import { ChallengeFields } from "~/components/challenge/ChallengeFields";
import { primaryButtonClass } from "~/components/styles";
import { FetchProgress } from "~/official/FetchProgress";

import { completeOnboardingAction } from "./actions";

const errors: Record<string, string> = {
  invalid: "設定內容有誤，請再確認一次。",
  route: "這條學習路線已經不能選了，請重新選一次。",
};

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { memberId } = await requireMember("/welcome");
  const subscriber = await db().subscriber.findUniqueOrThrow({
    where: { memberId },
    select: { onboardedAt: true },
  });
  if (subscriber.onboardedAt) redirect("/settings");
  const { error } = await searchParams;
  const [routes, email] = await Promise.all([
    loadRouteChoices(db(), memberId),
    db().contactChannel.findUnique({
      where: { memberId_type: { memberId, type: "EMAIL" } },
      select: { address: true },
    }),
  ]);

  return (
    <CenteredPage title="歡迎來到御書每日研讀" wide card={false}>
      <p className="text-center text-sm text-muted-foreground">
        挑一條學習路線來挑戰。照你選的頻率送到 Telegram，讀完才送下一段。
      </p>
      {error && errors[error] && (
        <p role="alert" className="mt-4 text-center text-sm text-warning">
          {errors[error]}
        </p>
      )}
      <div className="mt-6">
        <FetchProgress />
      </div>
      <form action={completeOnboardingAction} className="mt-6 space-y-6">
        <div className="rounded-xl border border-border bg-card p-5">
          <ChallengeFields
            routes={routes}
            currentRouteId={null}
            intervalDays={1}
            sendMinute={DEFAULT_SEND_MINUTE}
            mode="start"
          />
        </div>
        {email && (
          <label className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm text-foreground">
            <input
              type="checkbox"
              name="email"
              value="1"
              className="mt-1 accent-accent"
            />
            <span className="min-w-0">
              用 Email 寄給我
              <span className="block break-all text-muted-foreground">
                {email.address}
              </span>
            </span>
          </label>
        )}
        <p className="text-sm text-muted-foreground">
          想用 {getServerEnv().line ? "Telegram 或 LINE" : "Telegram"}
          收的話，完成設定後到通知設定頁連結。都不選也可以直接在網站上閱讀。
        </p>
        <button type="submit" className={primaryButtonClass}>
          開始挑戰
        </button>
      </form>
    </CenteredPage>
  );
}
