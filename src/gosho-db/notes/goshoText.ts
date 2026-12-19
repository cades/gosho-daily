import { officialPageUrl } from "~/official/sgilibrary";

import type { PrismaClient } from "../index";

/**
 * One gosho as an AI agent needs it to write notes: its paragraphs with
 * their ids, its readings, and the official page each paragraph is on.
 * This is the text the app fetched into the owner's own database; it is for
 * the owner's own use and never goes into the repository.
 */
export async function goshoText(client: PrismaClient, goshoId: string) {
  const gosho = await client.gosho.findUnique({ where: { id: goshoId } });
  if (!gosho) return null;
  const [paragraphs, readings] = await Promise.all([
    client.paragraph.findMany({ where: { goshoId }, orderBy: { order: "asc" } }),
    client.reading.findMany({ where: { goshoId, retiredAt: null }, orderBy: { seq: "asc" } }),
  ]);
  return {
    id: gosho.id,
    title: gosho.title,
    volume: gosho.volume,
    firstPage: gosho.firstPage,
    lastPage: gosho.lastPage,
    writtenText: gosho.writtenText,
    recipient: gosho.recipient,
    officialUrl: officialPageUrl(gosho.volume, gosho.firstPage),
    readings: readings.map((reading) => ({
      id: reading.id,
      seq: reading.seq,
      title: reading.title,
      paragraphIds: reading.paragraphIds,
    })),
    paragraphs: paragraphs.map((paragraph) => ({
      id: paragraph.id,
      page: paragraph.page,
      officialUrl: officialPageUrl(paragraph.volume, paragraph.page),
      classical: paragraph.classical,
      vernacular: paragraph.vernacular,
    })),
  };
}

export async function goshoList(client: PrismaClient) {
  const rows = await client.gosho.findMany({
    where: { retiredAt: null },
    orderBy: [{ volume: "asc" }, { firstPage: "asc" }],
    select: { id: true, title: true, volume: true, firstPage: true, notesBy: true, summary: true },
  });
  return rows.map(({ summary, ...row }) => ({ ...row, hasNotes: summary.trim().length > 0 }));
}
