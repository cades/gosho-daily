import type { PrismaClient } from "~/gosho-db";

import { type BadgeEntry, buildBadgeEntries } from "./book";
import { loadBadgeFacts } from "./facts";

export async function loadBadgeEntries(
  client: PrismaClient,
  memberId: string,
): Promise<BadgeEntry[]> {
  const [definitions, awards, facts] = await Promise.all([
    client.badgeDefinition.findMany({
      where: { retiredAt: null },
      orderBy: { position: "asc" },
    }),
    client.badgeAward.findMany({
      where: { memberId },
      select: { badgeId: true, awardedAt: true },
    }),
    loadBadgeFacts(client, memberId),
  ]);
  return buildBadgeEntries(definitions, awards, facts);
}
