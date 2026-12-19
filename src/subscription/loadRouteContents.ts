import { completedParagraphSet } from "~/progress/coverage";

import type { PrismaClient } from "~/gosho-db";

import { groupRouteContents } from "./routeContents";
import type { RouteContents } from "./routeContents";

export async function loadRouteContents(
  client: Pick<PrismaClient, "route" | "completion" | "delivery">,
  memberId: string,
  routeId: string,
): Promise<RouteContents | null> {
  const [route, completions, inHand] = await Promise.all([
    client.route.findFirst({
      where: { id: routeId, retiredAt: null },
      select: {
        title: true,
        items: {
          orderBy: { position: "asc" },
          select: {
            reading: {
              select: {
                id: true,
                goshoId: true,
                seq: true,
                title: true,
                paragraphIds: true,
                retiredAt: true,
                gosho: { select: { title: true } },
              },
            },
          },
        },
      },
    }),
    client.completion.findMany({
      where: { memberId },
      select: { paragraphIds: true },
    }),
    client.delivery.findMany({
      where: { memberId, outcome: "OPEN" },
      select: { readingId: true },
    }),
  ]);
  if (!route) return null;

  const groups = groupRouteContents(
    route.items.map(({ reading }) => ({
      readingId: reading.id,
      goshoId: reading.goshoId,
      goshoTitle: reading.gosho.title,
      seq: reading.seq,
      title: reading.title,
      paragraphIds: reading.paragraphIds,
      retired: reading.retiredAt !== null,
    })),
    completedParagraphSet(completions),
    new Set(inHand.map(({ readingId }) => readingId)),
  );
  return {
    title: route.title,
    total: groups.reduce((sum, group) => sum + group.steps.length, 0),
    groups,
  };
}
