import type { PrismaClient } from "~/gosho-db";

import type { UserExportFile } from "./format";

/**
 * Imports a download (from this app, another gosho-daily, or any app that
 * writes the same format) for one member.
 *
 * A row keeps its reading when this database has that reading id. When it
 * does not (a new deployment fetched the book itself, so its ids differ),
 * the row's `location` finds the readings on the same pages. Rows that
 * still find nothing are skipped and listed.
 *
 * Rows with the same key are replaced; nothing else is removed. All writes
 * go out in a few D1 batches, so a large file stays within the free plan's
 * limit on queries per request.
 */

type Statement = { sql: string; params: unknown[] };

export interface RestorePlan {
  statements: Statement[];
  summary: RestoreSummary;
}

export interface RestoreSummary {
  settings: boolean;
  notes: number;
  completions: number;
  deliveries: number;
  badges: number;
  dailyPractice: number;
  /** Rows matched by page because their reading id is not in this database. */
  matchedByPage: number;
  skipped: string[];
}

const at = (value: string | Date) => new Date(value).toISOString().replace("Z", "+00:00");

type Location = { volume: number; firstPage: number; lastPage: number } | null | undefined;

export async function planRestore(
  client: PrismaClient,
  memberId: string,
  data: UserExportFile,
  now: Date,
): Promise<RestorePlan> {
  // Whole tables: lists of ids would pass D1's limit of 100 parameters.
  const [readings, paragraphs, badges, routes] = await Promise.all([
    client.reading.findMany({
      where: { retiredAt: null },
      select: { id: true, paragraphIds: true },
    }),
    client.paragraph.findMany({ select: { id: true, volume: true, page: true } }),
    client.badgeDefinition.findMany({ select: { id: true } }),
    client.route.findMany({ select: { id: true } }),
  ]);

  const paragraphsOf = new Map(readings.map((r) => [r.id, r.paragraphIds as string[]]));
  const pageOf = new Map(paragraphs.map((p) => [p.id, p]));
  const readingsOnPage = new Map<string, Set<string>>();
  for (const reading of readings)
    for (const id of reading.paragraphIds as string[]) {
      const paragraph = pageOf.get(id);
      if (!paragraph) continue;
      const key = `${paragraph.volume}:${paragraph.page}`;
      const set = readingsOnPage.get(key) ?? new Set<string>();
      set.add(reading.id);
      readingsOnPage.set(key, set);
    }
  const readingsAt = (location: Location, onlyPage?: number | null): string[] => {
    if (!location) return [];
    const first = onlyPage ?? location.firstPage;
    const last = onlyPage ?? location.lastPage;
    const found = new Set<string>();
    for (let page = first; page <= last; page++)
      for (const id of readingsOnPage.get(`${location.volume}:${page}`) ?? []) found.add(id);
    return [...found];
  };

  const summary: RestoreSummary = {
    settings: false,
    notes: 0,
    completions: 0,
    deliveries: 0,
    badges: 0,
    dailyPractice: 0,
    matchedByPage: 0,
    skipped: [],
  };
  const statements: Statement[] = [];
  const stamp = at(now);

  if (data.settings) {
    const s = data.settings;
    const route = s.currentRouteId && routes.some((r) => r.id === s.currentRouteId) ? s.currentRouteId : null;
    statements.push({
      sql: `INSERT INTO "Subscriber" ("memberId", "status", "intervalDays", "sendMinute", "currentRouteId", "onboardedAt", "lastVerifiedAt", "createdAt", "updatedAt")
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT ("memberId") DO UPDATE SET "status" = excluded."status", "intervalDays" = excluded."intervalDays",
              "sendMinute" = excluded."sendMinute", "currentRouteId" = COALESCE(excluded."currentRouteId", "Subscriber"."currentRouteId"),
              "onboardedAt" = COALESCE("Subscriber"."onboardedAt", excluded."onboardedAt"), "updatedAt" = excluded."updatedAt"`,
      params: [memberId, s.status, s.intervalDays, s.sendMinute, route, s.onboardedAt && at(s.onboardedAt), stamp, stamp, stamp],
    });
    summary.settings = true;
  }

  for (const note of data.notes) {
    let readingId: string | undefined = paragraphsOf.has(note.readingId) ? note.readingId : undefined;
    let paragraphId = readingId ? note.paragraphId : null;
    if (!readingId) {
      readingId = readingsAt(note.location, note.paragraphPage)[0] ?? readingsAt(note.location)[0];
      if (readingId) summary.matchedByPage += 1;
    }
    if (!readingId) {
      summary.skipped.push(`筆記（${note.goshoTitle}）：找不到同一頁的段落`);
      continue;
    }
    if (paragraphId && !paragraphsOf.get(readingId)?.includes(paragraphId)) paragraphId = null;
    statements.push({
      sql: `INSERT INTO "Note" ("id", "memberId", "readingId", "paragraphId", "body", "createdAt", "updatedAt", "deletedAt")
            VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
            ON CONFLICT ("id") DO UPDATE SET "readingId" = excluded."readingId", "paragraphId" = excluded."paragraphId",
              "body" = excluded."body", "updatedAt" = excluded."updatedAt", "deletedAt" = NULL`,
      params: [note.id, memberId, readingId, paragraphId, note.body, at(note.createdAt), at(note.updatedAt)],
    });
    summary.notes += 1;
  }

  const completed = new Map<string, string>();
  for (const done of data.completions) {
    const direct = paragraphsOf.has(done.readingId);
    const ids = direct ? [done.readingId] : readingsAt(done.location);
    if (ids.length === 0) {
      summary.skipped.push(`讀完紀錄（${done.goshoTitle}）：找不到同一頁的段落`);
      continue;
    }
    if (!direct) summary.matchedByPage += 1;
    for (const id of ids) {
      const earlier = completed.get(id);
      if (!earlier || done.completedAt < earlier) completed.set(id, done.completedAt);
    }
    summary.completions += 1;
  }
  for (const [readingId, completedAt] of completed)
    statements.push({
      sql: `INSERT INTO "Completion" ("memberId", "readingId", "paragraphIds", "completedAt") VALUES (?, ?, ?, ?)
            ON CONFLICT ("memberId", "readingId") DO UPDATE SET "paragraphIds" = excluded."paragraphIds",
              "completedAt" = MIN("Completion"."completedAt", excluded."completedAt")`,
      params: [memberId, readingId, JSON.stringify(paragraphsOf.get(readingId) ?? []), at(completedAt)],
    });

  // Sent history only: an open delivery stays with the app that sent it.
  for (const delivery of data.deliveries) {
    if (delivery.outcome === "OPEN") continue;
    if (!paragraphsOf.has(delivery.readingId)) continue;
    statements.push({
      sql: `INSERT INTO "Delivery" ("id", "memberId", "readingId", "routeId", "paragraphIds", "sentAt", "reminderBaseAt", "outcome", "closedAt")
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT ("id") DO NOTHING`,
      params: [
        delivery.id,
        memberId,
        delivery.readingId,
        delivery.routeId && routes.some((r) => r.id === delivery.routeId) ? delivery.routeId : null,
        JSON.stringify(paragraphsOf.get(delivery.readingId) ?? []),
        at(delivery.sentAt),
        at(delivery.sentAt),
        delivery.outcome,
        delivery.closedAt && at(delivery.closedAt),
      ],
    });
    summary.deliveries += 1;
  }

  // Badges this database defines; the rest are earned again from the record.
  const badgeIds = new Set(badges.map((b) => b.id));
  for (const badge of data.badges) {
    if (!badgeIds.has(badge.badgeId)) continue;
    statements.push({
      sql: `INSERT INTO "BadgeAward" ("memberId", "badgeId", "awardedAt", "announcedAt", "backfilled")
            VALUES (?, ?, ?, ?, 0) ON CONFLICT ("memberId", "badgeId") DO NOTHING`,
      params: [memberId, badge.badgeId, at(badge.awardedAt), stamp],
    });
    summary.badges += 1;
  }

  for (const practice of data.dailyPractice) {
    statements.push({
      sql: `INSERT INTO "DailyPractice" ("memberId", "day", "gongyoAt", "goal", "updatedAt") VALUES (?, ?, ?, ?, ?)
            ON CONFLICT ("memberId", "day") DO UPDATE SET "gongyoAt" = excluded."gongyoAt", "goal" = excluded."goal",
              "updatedAt" = excluded."updatedAt"`,
      params: [memberId, practice.day, practice.gongyoAt && at(practice.gongyoAt), practice.goal, stamp],
    });
    summary.dailyPractice += 1;
  }

  return { statements, summary };
}

const BATCH_SIZE = 200;

/** Runs the plan in D1 batches; each batch is one transaction. */
export async function applyRestore(d1: D1Database, plan: RestorePlan): Promise<void> {
  for (let i = 0; i < plan.statements.length; i += BATCH_SIZE) {
    const chunk = plan.statements.slice(i, i + BATCH_SIZE);
    await d1.batch(chunk.map(({ sql, params }) => d1.prepare(sql).bind(...params)));
  }
}
