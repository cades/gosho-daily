import { completedParagraphSet } from "~/progress/coverage";

import type { PrismaClient } from "~/gosho-db";
import { loadReadingsByRoute } from "~/gosho-db/wholeTables";

import { toRouteChoices } from "./routeChoices";
import type { RouteChoice } from "./routeChoices";

export async function loadRouteChoices(
  client: Pick<PrismaClient, "route" | "routeItem" | "reading" | "completion">,
  memberId: string,
): Promise<RouteChoice[]> {
  const [routes, readingsByRoute, completions] = await Promise.all([
    client.route.findMany({
      where: { retiredAt: null },
      orderBy: { position: "asc" },
      select: { id: true, title: true, description: true },
    }),
    loadReadingsByRoute(client),
    client.completion.findMany({
      where: { memberId },
      select: { paragraphIds: true },
    }),
  ]);
  return toRouteChoices(
    routes.map((route) => ({
      ...route,
      items: readingsByRoute.get(route.id) ?? [],
    })),
    completedParagraphSet(completions),
  );
}
