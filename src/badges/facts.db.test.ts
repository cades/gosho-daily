import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { completeReading } from "~/progress/complete";
import { createNote, deleteNote } from "~/progress/notes";
import { taipeiDate } from "~/time/taipei";

import type { PrismaClient } from "~/gosho-db";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { loadBadgeFacts } from "./facts";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-11-16T08:00:00Z");

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
});

test("loads active content and only this member's live records", async () => {
  await completeReading(client, "m1", "901@9-1-1", now);
  const note = { readingId: "901@9-1-1", paragraphId: null, body: "筆記" };
  const kept = await createNote(client, "m1", note);
  const removed = await createNote(client, "m1", note);
  await deleteNote(client, "m1", removed.note.id);
  await createNote(client, "m2", note);
  await client.dailyPractice.create({
    data: { memberId: "m1", day: taipeiDate(now), gongyoAt: now },
  });

  const facts = await loadBadgeFacts(client, "m1");
  expect(facts.completionTimes).toEqual([now]);
  expect(facts.noteTimes).toEqual([kept.note.createdAt]);
  expect(facts.days).toEqual([
    { day: taipeiDate(now), gongyo: true, goal: false, xueCount: 1 },
  ]);
  expect(facts.gosho.get("902")!.readingIds).toEqual([
    "902@9-2-1",
    "902@9-3-1",
  ]);
  expect(facts.routes.get("sample")).toEqual({
    total: 2,
    covered: 1,
    completedAt: null,
  });

  await client.reading.update({
    where: { id: "902@9-3-1" },
    data: { retiredAt: now },
  });
  expect(
    (await loadBadgeFacts(client, "m1")).gosho.get("902")!.readingIds,
  ).toEqual(["902@9-2-1"]);
});
