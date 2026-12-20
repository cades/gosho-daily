import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { OWNER_ID } from "~/auth/owner";
import { importBadges } from "~/gosho-db/badges/import";
import { sampleBadges } from "~/gosho-db/badges/sample";
import { importContent } from "~/gosho-db/content/import";
import { sampleContentV3 } from "~/gosho-db/content/sample";
import { startTestDatabase, type TestDatabase } from "~/gosho-db/testing";

import { readFile } from "node:fs/promises";

import { exportJsonSchema, parseUserExport } from "./format";
import { applyRestore, planRestore } from "./restore";
import { buildUserExport, userExportToMarkdown } from "./userData";

const now = new Date("2026-12-19T12:00:00Z");
let db: TestDatabase;

beforeAll(async () => {
  db = await startTestDatabase();
  const { client } = db;
  await importContent(client, sampleContentV3(), { allowUnapproved: true });
  await importBadges(client, sampleBadges());
  const reading = (await client.reading.findMany({ take: 1 }))[0];
  const badge = (await client.badgeDefinition.findMany({ take: 1 }))[0];
  for (const memberId of [OWNER_ID, "someone-else"]) {
    await client.subscriber.create({ data: { memberId, lastVerifiedAt: now } });
    await client.note.create({
      data: {
        memberId,
        readingId: reading.id,
        body: `${memberId} 的筆記\n第二行`,
        createdAt: now,
      },
    });
    await client.completion.create({
      data: {
        memberId,
        readingId: reading.id,
        paragraphIds: reading.paragraphIds,
        completedAt: now,
      },
    });
    await client.badgeAward.create({
      data: { memberId, badgeId: badge.id, awardedAt: now },
    });
    await client.dailyPractice.create({ data: { memberId, day: "2026-12-18", goal: "測試目標" } });
  }
  await client.note.create({
    data: { memberId: OWNER_ID, readingId: reading.id, body: "刪掉的筆記", deletedAt: now },
  });
}, 60_000);

afterAll(async () => {
  await db?.stop();
});

describe("exporting the owner's data", () => {
  it("holds only the owner's rows, without deleted notes", async () => {
    const data = await buildUserExport(db.client, OWNER_ID, now);
    expect(data.notes.map((note) => note.body)).toEqual([`${OWNER_ID} 的筆記\n第二行`]);
    expect(data.completions).toHaveLength(1);
    expect(data.badges).toHaveLength(1);
    expect(data.dailyPractice).toEqual([{ day: "2026-12-18", gongyoAt: null, goal: "測試目標" }]);
    expect(JSON.stringify(data)).not.toContain("someone-else");
  });

  it("names the gosho but carries none of its text", async () => {
    const data = await buildUserExport(db.client, OWNER_ID, now);
    const json = JSON.stringify(data);
    const paragraphs = await db.client.paragraph.findMany();
    for (const paragraph of paragraphs) {
      if (paragraph.classical.length > 4) expect(json).not.toContain(paragraph.classical);
      if (paragraph.vernacular.length > 4) expect(json).not.toContain(paragraph.vernacular);
    }
    const gosho = await db.client.gosho.findUnique({ where: { id: data.notes[0].goshoId } });
    expect(data.notes[0].goshoTitle).toBe(gosho!.title);
  });

  it("reads as Markdown with notes under their gosho", async () => {
    const markdown = userExportToMarkdown(await buildUserExport(db.client, OWNER_ID, now));
    const { goshoTitle } = (await buildUserExport(db.client, OWNER_ID, now)).notes[0];
    expect(markdown).toContain(`### ${goshoTitle}`);
    expect(markdown).toContain(`- 2026-12-19：${OWNER_ID} 的筆記\n  第二行`);
    expect(markdown).toContain("## 每日實踐");
  });
});

describe("restoring a download", () => {
  async function restoreInto(target: Awaited<ReturnType<typeof startTestDatabase>>, json: unknown) {
    const plan = await planRestore(target.client, OWNER_ID, parseUserExport(json), now);
    await applyRestore(target.d1, plan);
    return plan.summary;
  }

  async function freshTarget() {
    const target = await startTestDatabase();
    await importContent(target.client, sampleContentV3(), { allowUnapproved: true });
    await importBadges(target.client, sampleBadges());
    return target;
  }

  it("the committed JSON Schema matches the format", async () => {
    const committed = await readFile(new URL("../../schemas/export.schema.json", import.meta.url), "utf8");
    expect(JSON.parse(committed)).toEqual(exportJsonSchema());
  });

  it("the download says where each reading is in the book", async () => {
    const data = await buildUserExport(db.client, OWNER_ID, now);
    expect(data.version).toBe(2);
    expect(data.notes[0].location).toMatchObject({ volume: expect.any(Number), firstPage: expect.any(Number) });
    expect(() => parseUserExport(JSON.parse(JSON.stringify(data)))).not.toThrow();
  });

  it("puts the owner's data back into another database, and twice changes nothing", async () => {
    const data = JSON.parse(JSON.stringify(await buildUserExport(db.client, OWNER_ID, now)));
    const target = await freshTarget();
    try {
      const summary = await restoreInto(target, data);
      expect(summary).toMatchObject({ notes: 1, completions: 1, badges: 1, dailyPractice: 1, matchedByPage: 0, skipped: [] });
      const again = await buildUserExport(target.client, OWNER_ID, now);
      expect(again.notes.map((n) => n.body)).toEqual(data.notes.map((n: { body: string }) => n.body));
      expect(again.completions).toEqual(data.completions);
      await restoreInto(target, data);
      expect(await target.client.note.count()).toBe(1);
      expect(await target.client.completion.count()).toBe(1);
    } finally {
      await target.stop();
    }
  }, 60_000);

  it("matches rows by page when this database has other reading ids", async () => {
    const data = JSON.parse(JSON.stringify(await buildUserExport(db.client, OWNER_ID, now)));
    const realReading = data.notes[0].readingId;
    for (const row of [...data.notes, ...data.completions, ...data.deliveries]) row.readingId = "from-another-app";
    data.notes[0].paragraphId = "another-apps-paragraph";
    const target = await freshTarget();
    try {
      const summary = await restoreInto(target, data);
      expect(summary.matchedByPage).toBe(2);
      expect(summary.skipped).toEqual([]);
      const note = await target.client.note.findFirstOrThrow({ where: { memberId: OWNER_ID } });
      expect(note.readingId).toBe(realReading);
      expect(note.paragraphId).toBeNull();
      expect(await target.client.completion.count({ where: { memberId: OWNER_ID } })).toBeGreaterThan(0);
    } finally {
      await target.stop();
    }
  }, 60_000);

  it("skips rows it cannot place, and refuses a file that is not a download", async () => {
    const data = JSON.parse(JSON.stringify(await buildUserExport(db.client, OWNER_ID, now)));
    for (const row of [...data.notes, ...data.completions]) {
      row.readingId = "from-another-app";
      row.location = null;
    }
    const target = await freshTarget();
    try {
      const summary = await restoreInto(target, data);
      expect(summary.notes).toBe(0);
      expect(summary.skipped).toHaveLength(2);
      expect(() => parseUserExport({ format: "something-else" })).toThrow();
    } finally {
      await target.stop();
    }
  }, 60_000);
});
