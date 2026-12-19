import { type PrismaClient, inSequence } from "../index";
import type { BadgeFile } from "./format";

export type BadgeImportSummary = { upserted: number; retired: number };

export class BadgeReferenceError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`badges.json points at missing content:\n${issues.join("\n")}`);
    this.name = "BadgeReferenceError";
    this.issues = issues;
  }
}

async function danglingReferences(
  tx: PrismaClient,
  file: BadgeFile,
): Promise<string[]> {
  const [gosho, routes] = await Promise.all([
    tx.gosho.findMany({
      where: { retiredAt: null },
      select: { id: true, volume: true },
    }),
    tx.route.findMany({ where: { retiredAt: null }, select: { id: true } }),
  ]);
  const goshoIds = new Set(gosho.map((g) => g.id));
  const volumes = new Set(gosho.map((g) => g.volume));
  const routeIds = new Set(routes.map((r) => r.id));
  return file.badges.flatMap(({ id, criteria }) => {
    switch (criteria.type) {
      case "goshoSet":
        return criteria.goshoIds
          .filter((goshoId) => !goshoIds.has(goshoId))
          .map((goshoId) => `${id}: gosho "${goshoId}" is not in the database`);
      case "route":
        return routeIds.has(criteria.routeId)
          ? []
          : [`${id}: route "${criteria.routeId}" is not in the database`];
      case "routeSet":
        return criteria.routeIds
          .filter((routeId) => !routeIds.has(routeId))
          .map((routeId) => `${id}: route "${routeId}" is not in the database`);
      case "volume":
        return volumes.has(criteria.volume)
          ? []
          : [`${id}: volume ${criteria.volume} has no gosho in the database`];
      default:
        return [];
    }
  });
}

export async function importBadges(
  client: PrismaClient,
  file: BadgeFile,
  now: Date = new Date(),
): Promise<BadgeImportSummary> {
  // Upserts, then retiring what the file no longer lists: safe to repeat.
  return inSequence(client, async (tx) => {
    const issues = await danglingReferences(tx, file);
    if (issues.length > 0) throw new BadgeReferenceError(issues);
    for (const [position, badge] of file.badges.entries()) {
      const data = {
        title: badge.title,
        description: badge.description,
        icon: badge.icon ?? "",
        position,
        criteria: badge.criteria,
        retiredAt: null,
      };
      await tx.badgeDefinition.upsert({
        where: { id: badge.id },
        create: { id: badge.id, ...data },
        update: data,
      });
    }
    const retired = await tx.badgeDefinition.updateMany({
      where: {
        id: { notIn: file.badges.map((badge) => badge.id) },
        retiredAt: null,
      },
      data: { retiredAt: now },
    });
    return { upserted: file.badges.length, retired: retired.count };
  });
}
