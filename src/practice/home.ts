import { buildBadgeEntries, nearlyThere } from "~/badges/book";
import {
  badgeContentOf,
  buildBadgeFacts,
  loadMemberRecords,
} from "~/badges/facts";
import { loadStamps } from "~/badges/loadBook";
import { completedParagraphSet } from "~/progress/coverage";
import { hasEnabledOfferedChannel } from "~/subscription/channels";
import { notificationStateOf } from "~/subscription/settings";
import { taipeiDate, taipeiDayRange } from "~/time/taipei";

import type { PrismaClient } from "~/gosho-db";
import { loadBook } from "~/gosho-db/wholeTables";

import { monthSummary, todayOf } from "./daily";
import { loadReadingMinutes } from "./minutes";
import { routeChallengeOf } from "./routeChallenge";

const NEARLY_STAMPED_SHOWN = 2;

/**
 * Everything the home page shows, or null before onboarding. The database can
 * be an ocean away from the Worker, so this reads what it needs in one round
 * of queries and works out the rest in memory. Only the open reading's length
 * needs a second round.
 */
export async function loadHome(
  client: PrismaClient,
  memberId: string,
  now: Date,
) {
  const [subscriber, book, records, stamps, hasChannel, delivery] =
    await Promise.all([
      client.subscriber.findUniqueOrThrow({ where: { memberId } }),
      loadBook(client),
      loadMemberRecords(client, memberId),
      loadStamps(client, memberId),
      hasEnabledOfferedChannel(client, memberId),
      client.delivery.findFirst({
        where: { memberId, outcome: "OPEN" },
        orderBy: { sentAt: "desc" },
        select: { readingId: true },
      }),
    ]);
  if (!subscriber.onboardedAt) return null;

  const titleOf = (readingId: string) => book.readingById.get(readingId)!.title;
  const day = taipeiDate(now);
  const { start, end } = taipeiDayRange(day);
  const readToday = records.completions
    .filter(({ completedAt }) => completedAt >= start && completedAt < end)
    .map(({ readingId }) => ({ readingId, title: titleOf(readingId) }));
  const badgeEntries = buildBadgeEntries(
    stamps.definitions,
    stamps.awards,
    buildBadgeFacts(badgeContentOf(book), records),
  );

  return {
    today: todayOf(
      day,
      records.practice.find((practice) => practice.day === day),
      readToday,
    ),
    month: monthSummary(records, now),
    open: delivery && {
      readingId: delivery.readingId,
      title: titleOf(delivery.readingId),
      minutes: (
        await loadReadingMinutes(
          client,
          book.readingById.get(delivery.readingId)!,
        )
      ).both,
    },
    hasRoutes: book.routes.some(
      (route) => !route.retired && route.items.some((item) => !item.retired),
    ),
    notification: notificationStateOf(subscriber, hasChannel, now),
    challenge: routeChallengeOf(
      book,
      subscriber,
      completedParagraphSet(records.completions),
      { hasOpenReading: delivery !== null },
    ),
    nearlyStamped: nearlyThere(badgeEntries, NEARLY_STAMPED_SHOWN),
  };
}
