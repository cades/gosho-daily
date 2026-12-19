import type { PrismaClient } from "~/gosho-db";

import { awardBadges } from "./evaluate";
import { loadBadgeContent } from "./facts";

export async function backfillBadges(
  client: PrismaClient,
  now: Date,
): Promise<{ members: number; backfilled: number }> {
  const content = await loadBadgeContent(client);
  const memberIds = await membersWithRecords(client);
  let backfilled = 0;
  for (const memberId of memberIds) {
    // Each award is its own write and repeating a backfill skips the badges
    // already held, so a run that stops halfway can simply be run again.
    const { backfilledIds } = await awardBadges(client, memberId, now, {
      backfill: true,
      content,
    });
    backfilled += backfilledIds.length;
  }
  return { members: memberIds.length, backfilled };
}

async function membersWithRecords(client: PrismaClient): Promise<string[]> {
  const select = { memberId: true } as const;
  const distinct = ["memberId" as const];
  const [completions, notes, practice] = await Promise.all([
    client.completion.findMany({ select, distinct }),
    client.note.findMany({ where: { deletedAt: null }, select, distinct }),
    client.dailyPractice.findMany({ select, distinct }),
  ]);
  return [
    ...new Set(
      [...completions, ...notes, ...practice].map((row) => row.memberId),
    ),
  ];
}
