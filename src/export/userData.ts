import type { PrismaClient } from "~/gosho-db";

/**
 * Everything the owner made in the app, for download: settings, notes,
 * readings finished and sent, badges and daily practice. It names the
 * gosho and readings a note belongs to but carries none of the 御書 text,
 * so the file stays the owner's own and can be shared with their own tools.
 */

import { EXPORT_FORMAT, EXPORT_VERSION } from "./format";

const iso = (date: Date | null) => (date ? date.toISOString() : null);

export async function buildUserExport(client: PrismaClient, memberId: string, now: Date) {
  const [subscriber, notes, completions, deliveries, awards, practice, paragraphs] = await Promise.all([
    client.subscriber.findUnique({ where: { memberId } }),
    client.note.findMany({
      where: { memberId, deletedAt: null },
      orderBy: { createdAt: "asc" },
      include: { reading: { include: { gosho: true } } },
    }),
    client.completion.findMany({
      where: { memberId },
      orderBy: { completedAt: "asc" },
      include: { reading: { include: { gosho: true } } },
    }),
    client.delivery.findMany({
      where: { memberId },
      orderBy: { sentAt: "asc" },
      include: { reading: { include: { gosho: true } } },
    }),
    client.badgeAward.findMany({
      where: { memberId },
      orderBy: { awardedAt: "asc" },
      include: { badge: true },
    }),
    client.dailyPractice.findMany({ where: { memberId }, orderBy: { day: "asc" } }),
    // Read whole: a list of ids would pass D1's limit of 100 parameters.
    client.paragraph.findMany({ select: { id: true, volume: true, page: true } }),
  ]);
  const pageOf = new Map(paragraphs.map((p) => [p.id, p]));
  const locationOf = (paragraphIds: string[]) => {
    const pages = paragraphIds.flatMap((id) => pageOf.get(id) ?? []);
    if (pages.length === 0) return null;
    return {
      volume: pages[0]!.volume,
      firstPage: Math.min(...pages.map((p) => p.page)),
      lastPage: Math.max(...pages.map((p) => p.page)),
    };
  };

  const readingRef = (reading: (typeof notes)[number]["reading"]) => ({
    readingId: reading.id,
    readingTitle: reading.title,
    goshoId: reading.goshoId,
    goshoTitle: reading.gosho.title,
    location: locationOf(reading.paragraphIds),
  });

  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: now.toISOString(),
    settings: subscriber && {
      status: subscriber.status,
      intervalDays: subscriber.intervalDays,
      sendMinute: subscriber.sendMinute,
      currentRouteId: subscriber.currentRouteId,
      onboardedAt: iso(subscriber.onboardedAt),
    },
    notes: notes.map((note) => ({
      id: note.id,
      ...readingRef(note.reading),
      paragraphId: note.paragraphId,
      paragraphPage: note.paragraphId ? (pageOf.get(note.paragraphId)?.page ?? null) : null,
      body: note.body,
      createdAt: iso(note.createdAt),
      updatedAt: iso(note.updatedAt),
    })),
    completions: completions.map((completion) => ({
      ...readingRef(completion.reading),
      paragraphIds: completion.paragraphIds,
      completedAt: iso(completion.completedAt),
    })),
    deliveries: deliveries.map((delivery) => ({
      id: delivery.id,
      ...readingRef(delivery.reading),
      routeId: delivery.routeId,
      sentAt: iso(delivery.sentAt),
      outcome: delivery.outcome,
      closedAt: iso(delivery.closedAt),
    })),
    badges: awards.map((award) => ({
      badgeId: award.badgeId,
      title: award.badge.title,
      description: award.badge.description,
      awardedAt: iso(award.awardedAt),
    })),
    dailyPractice: practice.map((day) => ({
      day: day.day,
      gongyoAt: iso(day.gongyoAt),
      goal: day.goal,
    })),
  };
}

export type UserExport = Awaited<ReturnType<typeof buildUserExport>>;
export { EXPORT_FORMAT };

/** Dates in UTC: the export does not know the owner's time zone. */
const day = (value: string | null) => (value ? value.slice(0, 10) : "");

/** A plain read: notes grouped by gosho and reading, then the record. */
export function userExportToMarkdown(data: UserExport): string {
  const lines = [`# 御書研讀筆記`, "", `匯出時間：${data.exportedAt}`, ""];

  lines.push("## 筆記", "");
  if (data.notes.length === 0) lines.push("（還沒有筆記）", "");
  const byGosho = new Map<string, UserExport["notes"]>();
  for (const note of data.notes) {
    const list = byGosho.get(note.goshoId) ?? [];
    list.push(note);
    byGosho.set(note.goshoId, list);
  }
  for (const notes of byGosho.values()) {
    lines.push(`### ${notes[0].goshoTitle}`, "");
    let reading: string | null = null;
    for (const note of notes) {
      if (note.readingId !== reading) {
        reading = note.readingId;
        lines.push(`#### ${note.readingTitle ?? note.readingId}`, "");
      }
      lines.push(`- ${day(note.createdAt)}：${note.body.replace(/\n/g, "\n  ")}`);
    }
    lines.push("");
  }

  lines.push("## 讀完的段落", "");
  if (data.completions.length === 0) lines.push("（還沒有）");
  for (const done of data.completions)
    lines.push(`- ${day(done.completedAt)} ${done.goshoTitle}${done.readingTitle ? `：${done.readingTitle}` : ""}`);
  lines.push("");

  lines.push("## 徽章", "");
  if (data.badges.length === 0) lines.push("（還沒有）");
  for (const badge of data.badges) lines.push(`- ${day(badge.awardedAt)} ${badge.title}`);
  lines.push("");

  lines.push("## 每日實踐", "");
  if (data.dailyPractice.length === 0) lines.push("（還沒有）");
  for (const practice of data.dailyPractice)
    lines.push(
      `- ${practice.day}${practice.gongyoAt ? " 勤行 ✓" : ""}${practice.goal ? `　目標：${practice.goal}` : ""}`,
    );
  lines.push("");
  return lines.join("\n");
}
