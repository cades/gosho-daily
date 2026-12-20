import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { loadPasskeys } from "~/auth/passkeys";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { FetchProgress } from "~/official/FetchProgress";
import { requestOrigin } from "~/origin";
import { challengeSummary, notificationSummary, signInSummary } from "~/settings/summary";
import { OFFERED_CHANNEL_TYPES, enabledOfferedChannel } from "~/subscription/channels";
import { notificationState } from "~/subscription/settings";

import { secondaryButtonClass } from "~/components/styles";

type Item = { href: string; title: string; summary: string };

function ItemGroup({ items }: { items: Item[] }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {items.map(({ href, title, summary }) => (
        <li key={href}>
          <Link
            href={href}
            prefetch
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-muted"
          >
            <span className="min-w-0">
              <span className="block font-serif text-lg font-bold text-foreground">{title}</span>
              <span className="block text-sm text-muted-foreground">{summary}</span>
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function SettingsPage() {
  const { memberId } = await requireMember("/settings");
  const { passkeySecret, telegram, line, email, dev } = getServerEnv();
  const origin = await requestOrigin();
  const [subscriber, state, passkeys, enabledChannels] = await Promise.all([
    db().subscriber.findUniqueOrThrow({ where: { memberId } }),
    notificationState(db(), memberId, new Date()),
    loadPasskeys({ client: db(), passkeySecret }, { memberId, origin }),
    db().contactChannel.findMany({
      where: { memberId, ...enabledOfferedChannel },
      select: { type: true },
    }),
  ]);
  const route =
    subscriber.currentRouteId === null
      ? null
      : await db().route.findUnique({
          where: { id: subscriber.currentRouteId },
          select: { title: true },
        });

  return (
    <div className="space-y-6 pb-8">
      <h1 className="font-serif text-2xl font-bold text-foreground">設定</h1>
      <FetchProgress />
      <ItemGroup
        items={[
          {
            href: "/settings/challenge",
            title: "學習挑戰",
            summary: challengeSummary({
              routeTitle: route?.title ?? null,
              intervalDays: subscriber.intervalDays,
              sendMinute: subscriber.sendMinute,
            }),
          },
          {
            href: "/settings/notifications",
            title: "通知",
            summary: notificationSummary({
              reason: state.reason,
              anyConfigured:
                telegram !== null || line !== null || email !== null || dev.outbox,
              enabled: OFFERED_CHANNEL_TYPES.filter((type) =>
                enabledChannels.some((channel) => channel.type === type),
              ),
            }),
          },
        ]}
      />
      <ItemGroup
        items={[
          { href: "/settings/sign-in", title: "登入方式", summary: signInSummary(passkeys) },
          { href: "/settings/data", title: "匯出與匯入", summary: "備份，或搬到另一個網站" },
        ]}
      />
      <form action="/api/sign-out" method="post">
        <button type="submit" className={secondaryButtonClass}>
          登出
        </button>
      </form>
    </div>
  );
}
