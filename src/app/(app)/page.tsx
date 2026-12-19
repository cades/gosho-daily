import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { loadHome } from "~/practice/home";
import {
  cheerLine,
  monthSummaryLine,
  ringFill,
  xueBadge,
} from "~/practice/rings";
import { notReceivingLine } from "~/subscription/copy";
import { taipeiDayLabel } from "~/time/taipei";

import { GoalRow } from "~/components/practice/GoalRow";
import { GongyoRow } from "~/components/practice/GongyoRow";
import { NearlyThereCard } from "~/components/practice/NearlyThereCard";
import { PracticeRings } from "~/components/practice/PracticeRings";
import { RingsLegend } from "~/components/practice/RingsLegend";
import { RouteChallengeCard } from "~/components/practice/RouteChallengeCard";
import { StudyRow } from "~/components/practice/StudyRow";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ more?: string; focus?: string }>;
}) {
  const { more, focus } = await searchParams;
  const { memberId } = await requireMember("/");
  const home = await loadHome(db(), memberId, new Date());
  if (!home) redirect("/welcome");

  const { today, month, open, notification, challenge, nearlyStamped } = home;
  const cheer = cheerLine(today.rings);
  const monthLine = monthSummaryLine(month);

  return (
    <main className="space-y-6 pb-6">
      <h1 className="sr-only">今天</h1>
      <p className="text-muted-foreground">{taipeiDayLabel(today.day)}</p>
      <section
        aria-label="今天的信・行・學"
        className="flex items-center gap-6"
      >
        <PracticeRings
          fill={ringFill(today.rings)}
          xueBadge={xueBadge(today.rings.xueCount)}
          size={128}
        />
        <RingsLegend rings={today.rings} />
      </section>
      {cheer && (
        <p className="text-center font-serif text-lg font-bold text-foreground">
          {cheer}
        </p>
      )}
      <div>
        <section className="divide-y divide-border rounded-xl border border-border bg-card px-4">
          <GongyoRow day={today.day} done={today.rings.xin} />
          <GoalRow
            day={today.day}
            goal={today.goal}
            autoFocus={focus === "goal"}
          />
          <StudyRow
            open={open}
            readToday={today.readToday}
            hasRoutes={home.hasRoutes}
            nothingLeft={more === "nothing-left"}
          />
        </section>
        {!notification.receiving && (
          <p className="mt-2 text-xs text-muted-foreground">
            {notReceivingLine(notification.reason)}，進度都還在。{" "}
            <Link
              href="/settings/notifications"
              className="underline underline-offset-4 hover:text-foreground"
            >
              前往通知設定
            </Link>
          </p>
        )}
      </div>
      {challenge && <RouteChallengeCard challenge={challenge} />}
      {nearlyStamped.length > 0 && <NearlyThereCard entries={nearlyStamped} />}
      {monthLine && (
        <p className="text-sm text-muted-foreground">{monthLine}</p>
      )}
    </main>
  );
}
