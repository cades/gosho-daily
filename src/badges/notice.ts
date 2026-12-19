import type { PrismaClient } from "~/gosho-db";

const unseenBackfill = (memberId: string) => ({
  memberId,
  backfilled: true,
  backfillSeenAt: null,
});

export function loadBackfillNotice(
  client: PrismaClient,
  memberId: string,
): Promise<number> {
  return client.badgeAward.count({ where: unseenBackfill(memberId) });
}

export async function markBackfillNoticeSeen(
  client: PrismaClient,
  memberId: string,
  now: Date,
): Promise<void> {
  await client.badgeAward.updateMany({
    where: unseenBackfill(memberId),
    data: { backfillSeenAt: now },
  });
}
