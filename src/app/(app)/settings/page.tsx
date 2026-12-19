import { loadPasskeys } from "~/auth/passkeys";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { requestOrigin } from "~/origin";
import { noChannelsHint, notReceivingLine } from "~/subscription/copy";
import { loadRouteChoices } from "~/subscription/loadRouteChoices";
import { notificationState } from "~/subscription/settings";

import { AddPasskey } from "~/components/AddPasskey";
import { EmailChannelRow } from "~/components/EmailChannelRow";
import { ImportForm } from "~/components/ImportForm";
import { PasskeyList } from "~/components/PasskeyList";
import { TelegramChannelRow } from "~/components/TelegramChannelRow";
import { ChallengeFields } from "~/components/challenge/ChallengeFields";
import { primaryButtonClass, secondaryButtonClass } from "~/components/styles";

import { HoldHint } from "./HoldHint";
import {
  pauseAction,
  removePasskeyAction,
  resumeAction,
  updateScheduleAction,
} from "./actions";
import { FetchProgress } from "~/official/FetchProgress";

const messages: Record<string, string> = {
  invalid: "設定內容有誤，請再確認一次。",
  route: "這條學習路線已經不能選了，請重新選一次。",
};

const savedMessages: Record<string, string> = {
  "1": "已儲存。",
  switched: "已儲存，手上這一段換成新路線的下一段了。",
};

const cardClass = "rounded-xl border border-border bg-card p-5";
const cardTitleClass = "font-serif text-lg font-bold text-foreground";
const buttonClass = secondaryButtonClass;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { memberId } = await requireMember("/settings");
  const { error, saved } = await searchParams;
  const { passkeySecret, telegram: telegramSettings } = getServerEnv();
  const origin = await requestOrigin();
  const [subscriber, routes, email, telegram, state, passkeys] = await Promise.all([
    db().subscriber.findUniqueOrThrow({ where: { memberId } }),
    loadRouteChoices(db(), memberId),
    db().contactChannel.findUnique({
      where: { memberId_type: { memberId, type: "EMAIL" } },
    }),
    db().contactChannel.findUnique({
      where: { memberId_type: { memberId, type: "TELEGRAM" } },
    }),
    notificationState(db(), memberId, new Date()),
    loadPasskeys({ client: db(), passkeySecret }, { memberId, origin }),
  ]);
  const telegramConfigured = telegramSettings !== null;

  return (
    <div className="space-y-6 pb-8">
      <h1 className="font-serif text-2xl font-bold text-foreground">
        通知設定
      </h1>
      <FetchProgress />
      {!state.receiving && (
        <p className="rounded-lg bg-muted p-3 text-sm text-foreground">
          目前不會收到任何通知，進度都還在。
          {state.reason === "no-channels" && noChannelsHint(telegram)}
        </p>
      )}
      <HoldHint reason={state.reason} />
      {error && messages[error] && (
        <p role="alert" className="text-sm text-warning">
          {messages[error]}
        </p>
      )}
      {saved && savedMessages[saved] && (
        <p className="text-sm text-muted-foreground">{savedMessages[saved]}</p>
      )}

      <section className={cardClass}>
        <h2 className={cardTitleClass}>學習挑戰</h2>
        <form action={updateScheduleAction} className="mt-4 space-y-4">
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
      </section>

      <section className={cardClass}>
        <h2 className={cardTitleClass}>通知管道</h2>
        <ul className="mt-2 divide-y divide-border">
          <TelegramChannelRow
            configured={telegramConfigured}
            channel={telegram}
          />
          <EmailChannelRow channel={email} />
          <li className="flex items-center justify-between gap-4 py-3 opacity-60">
            <span className="text-sm text-foreground">LINE</span>
            <span className="text-sm text-muted-foreground">即將推出</span>
          </li>
        </ul>
      </section>

      <section className={`${cardClass} flex flex-wrap gap-3`}>
        <h2 className={`${cardTitleClass} w-full`}>暫停與恢復</h2>
        {subscriber.status === "ACTIVE" ? (
          <form action={pauseAction}>
            <button type="submit" className={buttonClass}>
              暫停推播
            </button>
          </form>
        ) : (
          <>
            <p className="w-full text-sm text-muted-foreground">
              {notReceivingLine(
                subscriber.status === "PAUSED" ? "paused" : "unsubscribed",
              )}
              。
            </p>
            <form action={resumeAction}>
              <button type="submit" className={buttonClass}>
                {subscriber.status === "PAUSED" ? "恢復推播" : "重新訂閱"}
              </button>
            </form>
          </>
        )}
      </section>
      <section className={cardClass}>
        <h2 className={cardTitleClass}>匯出我的資料</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          下載你的筆記、讀完的紀錄、徽章和每日實踐。不含御書原文。JSON 適合交給 AI agent
          分析，Markdown 適合自己讀。
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href="/api/export?format=json" className={buttonClass} download>
            下載 JSON
          </a>
          <a href="/api/export?format=md" className={buttonClass} download>
            下載 Markdown
          </a>
        </div>
      </section>
      <section className={cardClass}>
        <h2 className={cardTitleClass}>從檔案匯入</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          把「匯出我的資料」下載的 JSON 檔放回來，或從另一個 gosho-daily、創價班共戰平台搬過來。匯入前會先告訴你有幾筆。
        </p>
        <ImportForm />
      </section>
      <section className={cardClass}>
        <h2 className={cardTitleClass}>用 passkey 登入</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          新增之後，用 Face ID、指紋或裝置密碼就能登入，不用再貼鑰匙。鑰匙還是要留著，換手機或 passkey 不見時要用。
        </p>
        <PasskeyList passkeys={passkeys} removeAction={removePasskeyAction} />
        <AddPasskey />
      </section>
      <section className={cardClass}>
        <h2 className={cardTitleClass}>帳號</h2>
        <form action="/api/sign-out" method="post" className="mt-4">
          <button type="submit" className={buttonClass}>
            登出
          </button>
        </form>
      </section>
    </div>
  );
}
