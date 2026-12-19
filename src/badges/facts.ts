import { taipeiDate } from "~/time/taipei";

import type { PrismaClient } from "~/gosho-db";
import { type Book, loadReadingsByRoute } from "~/gosho-db/wholeTables";

export type BadgeContent = {
  gosho: { id: string; volume: number }[];
  readings: {
    id: string;
    goshoId: string;
    seq: number;
    paragraphIds: string[];
  }[];
  routes: {
    id: string;
    items: { paragraphIds: string[]; retired: boolean }[];
  }[];
};

export type MemberRecords = {
  completions: { paragraphIds: string[]; completedAt: Date }[];
  noteTimes: Date[];
  practice: { day: string; gongyoAt: Date | null; goal: string | null }[];
};

export type GoshoFacts = {
  volume: number;
  readingIds: string[];
  covered: number;
  completedAt: Date | null;
  nextReadingId: string | null;
};

export type RouteFacts = {
  total: number;
  covered: number;
  completedAt: Date | null;
};

export type DayFacts = {
  day: string;
  gongyo: boolean;
  goal: boolean;
  xueCount: number;
};

export type BadgeFacts = {
  completionTimes: Date[];
  noteTimes: Date[];
  gosho: Map<string, GoshoFacts>;
  routes: Map<string, RouteFacts>;
  days: DayFacts[];
};

export type BadgeReadClient = Pick<
  PrismaClient,
  "gosho" | "reading" | "route" | "routeItem" | "completion" | "note" | "dailyPractice"
>;

const chronological = (times: Date[]) =>
  [...times].sort((a, b) => a.getTime() - b.getTime());

function latest(times: (number | null)[]): Date | null {
  const known = times.filter((t) => t !== null);
  return known.length > 0 && known.length === times.length
    ? new Date(Math.max(...known))
    : null;
}

function firstReadTimes(
  completions: MemberRecords["completions"],
): Map<string, number> {
  const firstRead = new Map<string, number>();
  for (const { paragraphIds, completedAt } of completions) {
    const at = completedAt.getTime();
    for (const paragraphId of paragraphIds) {
      const earlier = firstRead.get(paragraphId);
      if (earlier === undefined || at < earlier) firstRead.set(paragraphId, at);
    }
  }
  return firstRead;
}

function buildGoshoFacts(
  content: BadgeContent,
  coveredAt: (paragraphIds: string[]) => number | null,
): Map<string, GoshoFacts> {
  const readingsByGosho = new Map<string, BadgeContent["readings"]>();
  for (const reading of content.readings) {
    const list = readingsByGosho.get(reading.goshoId) ?? [];
    list.push(reading);
    readingsByGosho.set(reading.goshoId, list);
  }

  const gosho = new Map<string, GoshoFacts>();
  for (const { id, volume } of content.gosho) {
    const readings = [...(readingsByGosho.get(id) ?? [])].sort(
      (a, b) => a.seq - b.seq,
    );
    if (readings.length === 0) continue;
    const times = readings.map((reading) => coveredAt(reading.paragraphIds));
    gosho.set(id, {
      volume,
      readingIds: readings.map((reading) => reading.id),
      covered: times.filter((t) => t !== null).length,
      completedAt: latest(times),
      nextReadingId: readings.find((_, i) => times[i] === null)?.id ?? null,
    });
  }
  return gosho;
}

function buildRouteFacts(
  content: BadgeContent,
  coveredAt: (paragraphIds: string[]) => number | null,
): Map<string, RouteFacts> {
  return new Map(
    content.routes.map((route) => {
      const times = route.items
        .filter((item) => !item.retired)
        .map((item) => coveredAt(item.paragraphIds));
      return [
        route.id,
        {
          total: times.length,
          covered: times.filter((t) => t !== null).length,
          completedAt: latest(times),
        },
      ];
    }),
  );
}

function buildDayFacts(records: MemberRecords): DayFacts[] {
  const readingsByDay = new Map<string, number>();
  for (const { completedAt } of records.completions) {
    const day = taipeiDate(completedAt);
    readingsByDay.set(day, (readingsByDay.get(day) ?? 0) + 1);
  }
  const practiceByDay = new Map(records.practice.map((p) => [p.day, p]));
  const days = new Set([...practiceByDay.keys(), ...readingsByDay.keys()]);
  return [...days].sort().map((day) => {
    const practice = practiceByDay.get(day);
    return {
      day,
      gongyo: practice?.gongyoAt != null,
      goal: practice?.goal != null,
      xueCount: readingsByDay.get(day) ?? 0,
    };
  });
}

export function buildBadgeFacts(
  content: BadgeContent,
  records: MemberRecords,
): BadgeFacts {
  const firstRead = firstReadTimes(records.completions);
  const coveredAt = (paragraphIds: string[]) =>
    paragraphIds.length > 0 && paragraphIds.every((id) => firstRead.has(id))
      ? Math.max(...paragraphIds.map((id) => firstRead.get(id)!))
      : null;
  return {
    completionTimes: chronological(
      records.completions.map((c) => c.completedAt),
    ),
    noteTimes: chronological(records.noteTimes),
    gosho: buildGoshoFacts(content, coveredAt),
    routes: buildRouteFacts(content, coveredAt),
    days: buildDayFacts(records),
  };
}

export function badgeContentOf(book: Book): BadgeContent {
  return {
    gosho: book.gosho.filter(({ retiredAt }) => retiredAt === null),
    readings: [...book.readingById.values()].filter(
      ({ retiredAt }) => retiredAt === null,
    ),
    routes: book.routes.filter(({ retired }) => !retired),
  };
}

export async function loadBadgeContent(
  client: BadgeReadClient,
): Promise<BadgeContent> {
  const [gosho, readings, routes, readingsByRoute] = await Promise.all([
    client.gosho.findMany({
      where: { retiredAt: null },
      select: { id: true, volume: true },
    }),
    client.reading.findMany({
      where: { retiredAt: null },
      select: { id: true, goshoId: true, seq: true, paragraphIds: true },
    }),
    client.route.findMany({ where: { retiredAt: null }, select: { id: true } }),
    loadReadingsByRoute(client),
  ]);
  return {
    gosho,
    readings,
    routes: routes.map(({ id }) => ({ id, items: readingsByRoute.get(id) ?? [] })),
  };
}

export async function loadMemberRecords(
  client: BadgeReadClient,
  memberId: string,
) {
  const [completions, notes, practice] = await Promise.all([
    client.completion.findMany({
      where: { memberId },
      orderBy: { completedAt: "asc" },
      select: { readingId: true, paragraphIds: true, completedAt: true },
    }),
    client.note.findMany({
      where: { memberId, deletedAt: null },
      select: { createdAt: true },
    }),
    client.dailyPractice.findMany({
      where: { memberId },
      select: { day: true, gongyoAt: true, goal: true },
    }),
  ]);
  return {
    completions,
    noteTimes: notes.map((note) => note.createdAt),
    practice,
  };
}

export async function loadBadgeFacts(
  client: BadgeReadClient,
  memberId: string,
  content?: BadgeContent,
): Promise<BadgeFacts> {
  const [badgeContent, records] = await Promise.all([
    content ?? loadBadgeContent(client),
    loadMemberRecords(client, memberId),
  ]);
  return buildBadgeFacts(badgeContent, records);
}
