import type { PrismaClient } from "~/gosho-db";

import { type BadgeEntry, buildBadgeEntries } from "./book";
import { loadBadgeFacts } from "./facts";

export async function loadBadgeEntries(
  client: PrismaClient,
  memberId: string,
): Promise<BadgeEntry[]> {
  const [{ definitions, awards }, facts] = await Promise.all([
    loadStamps(client, memberId),
    loadBadgeFacts(client, memberId),
  ]);
  return buildBadgeEntries(definitions, awards, facts);
}

export async function loadStamps(client: PrismaClient, memberId: string) {
  const [definitions, awards] = await Promise.all([
    client.badgeDefinition.findMany({
      where: { retiredAt: null },
      orderBy: { position: "asc" },
    }),
    client.badgeAward.findMany({
      where: { memberId },
      select: { badgeId: true, awardedAt: true },
    }),
  ]);
  return { definitions, awards };
}
