import type { Prisma, PrismaClient, Reading } from "./index";

// D1 allows 100 parameters in one query. Prisma loads a relation of many rows
// with one parameter per parent, and cannot split that query once it is
// ordered, so it fails for the whole book. These read the tables in full and
// group them here instead.

export type LiveReading = Pick<Reading, "id" | "paragraphIds">;

export async function loadLiveReadingsByGosho(
  client: Pick<PrismaClient, "reading">,
): Promise<Map<string, LiveReading[]>> {
  const readings = await client.reading.findMany({
    where: { retiredAt: null },
    orderBy: [{ seq: "asc" }, { id: "asc" }],
    select: { id: true, goshoId: true, paragraphIds: true },
  });
  const byGosho = new Map<string, LiveReading[]>();
  for (const { goshoId, ...reading } of readings)
    byGosho.set(goshoId, [...(byGosho.get(goshoId) ?? []), reading]);
  return byGosho;
}

export type RouteReading = { readingId: string; paragraphIds: string[]; retired: boolean };

export async function loadReadingsByRoute(
  client: Pick<PrismaClient, "routeItem" | "reading">,
): Promise<Map<string, RouteReading[]>> {
  const [items, readings] = await Promise.all([
    loadRouteItems(client),
    client.reading.findMany({
      select: { id: true, paragraphIds: true, retiredAt: true },
    }),
  ]);
  return groupReadingsByRoute(items, readings);
}

type RouteItemRow = { routeId: string; readingId: string };

function loadRouteItems(
  client: Pick<PrismaClient, "routeItem">,
): Promise<RouteItemRow[]> {
  return client.routeItem.findMany({
    orderBy: [{ routeId: "asc" }, { position: "asc" }],
    select: { routeId: true, readingId: true },
  });
}

function groupReadingsByRoute(
  items: RouteItemRow[],
  readings: Pick<Reading, "id" | "paragraphIds" | "retiredAt">[],
): Map<string, RouteReading[]> {
  const readingById = new Map(readings.map((reading) => [reading.id, reading]));
  const byRoute = new Map<string, RouteReading[]>();
  for (const { routeId, readingId } of items) {
    const { paragraphIds, retiredAt } = readingById.get(readingId)!;
    byRoute.set(routeId, [
      ...(byRoute.get(routeId) ?? []),
      { readingId, paragraphIds, retired: retiredAt !== null },
    ]);
  }
  return byRoute;
}

export type Book = Awaited<ReturnType<typeof loadBook>>;

/** Every gosho, reading and route, without their text, in one round of queries. */
export async function loadBook(
  client: Pick<PrismaClient, "gosho" | "reading" | "route" | "routeItem">,
) {
  const [gosho, readings, routes, items] = await Promise.all([
    client.gosho.findMany({
      select: { id: true, volume: true, title: true, retiredAt: true },
    }),
    client.reading.findMany({
      select: {
        id: true,
        goshoId: true,
        seq: true,
        title: true,
        paragraphIds: true,
        figureChars: true,
        retiredAt: true,
      },
    }),
    client.route.findMany({
      orderBy: { position: "asc" },
      select: {
        id: true,
        title: true,
        description: true,
        position: true,
        retiredAt: true,
      },
    }),
    loadRouteItems(client),
  ]);
  const goshoTitles = new Map(gosho.map(({ id, title }) => [id, title]));
  const readingById = new Map(
    readings.map((reading) => [
      reading.id,
      { ...reading, title: reading.title ?? goshoTitles.get(reading.goshoId)! },
    ]),
  );
  const itemsByRoute = groupReadingsByRoute(items, readings);
  return {
    gosho,
    readingById,
    routes: routes.map(({ retiredAt, ...route }) => ({
      ...route,
      retired: retiredAt !== null,
      items: itemsByRoute.get(route.id) ?? [],
    })),
  };
}

/** Dictionary rows for any number of headwords. Sorted here so Prisma can split the list. */
export async function loadDictionaryRows(
  client: Pick<PrismaClient, "dictionaryEntry">,
  headwords: Iterable<string>,
) {
  const where = { headword: { in: [...headwords] } } satisfies Prisma.DictionaryEntryWhereInput;
  const rows = await client.dictionaryEntry.findMany({ where });
  return rows.sort((a, b) => a.id - b.id);
}
