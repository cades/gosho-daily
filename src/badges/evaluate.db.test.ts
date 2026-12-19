import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { completeReading } from "~/progress/complete";
import { createNote } from "~/progress/notes";

import type { PrismaClient } from "~/gosho-db";
import { importBadges, sampleBadges } from "~/gosho-db/badges";
import type { BadgeCriteria, BadgeFile } from "~/gosho-db/badges";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { criterionProgress } from "./criteria";
import { awardBadges } from "./evaluate";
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
  await importBadges(client, sampleBadges());
});

const ids = (badges: { id: string }[]) => badges.map((b) => b.id);
const progress = async (criteria: BadgeCriteria) =>
  criterionProgress(criteria, await loadBadgeFacts(client, "m1")).done;
const importList = (...badges: BadgeFile["badges"]) =>
  importBadges(client, { schemaVersion: 1, badges });
const awardOf = (badgeId: string) =>
  client.badgeAward.findUniqueOrThrow({
    where: { memberId_badgeId: { memberId: "m1", badgeId } },
  });
const firstReading = sampleBadges().badges[0]!;
const extraReading = {
  id: "extra-reading",
  title: "多讀一段",
  description: "一天讀完兩段",
  criteria: { type: "extraReadingDays", count: 1 },
} satisfies BadgeFile["badges"][number];

test("awards once and returns only new badges", async () => {
  const first = await completeReading(client, "m1", "901@9-1-1", now);
  expect(ids(first.newBadges)).toEqual(["first-reading", "first-gosho"]);
  expect(
    (await completeReading(client, "m1", "901@9-1-1", now)).newBadges,
  ).toEqual([]);
  expect(await client.badgeAward.count({ where: { memberId: "m1" } })).toBe(2);
});

test("returns the real awarded date, the live description and the face", async () => {
  await client.badgeDefinition.update({
    where: { id: "first-reading" },
    data: { description: "讀完 {total} 段" },
  });
  const { newBadges } = await completeReading(client, "m1", "901@9-1-1", now);
  expect(newBadges[0]).toMatchObject({
    id: "first-reading",
    description: "讀完 1 段",
    awardedAt: now,
    face: { shape: "circle", text: "第一步" },
  });
});

test("a gosho with one of two readings done is not complete", async () => {
  await completeReading(client, "m1", "902@9-2-1", now);
  expect(await progress({ type: "readings", count: 1 })).toBe(1);
  expect(await progress({ type: "gosho", count: 1 })).toBe(0);
  await completeReading(client, "m1", "902@9-3-1", now);
  expect(await progress({ type: "gosho", count: 1 })).toBe(1);
});

test("a route counts only when every reading in it is covered", async () => {
  await completeReading(client, "m1", "901@9-1-1", now);
  expect(await progress({ type: "routes", count: 1 })).toBe(0);
  const done = await completeReading(client, "m1", "902@9-2-1", now);
  expect(ids(done.newBadges)).toEqual(["first-route", "route-sample"]);
  expect(await progress({ type: "routes", count: 1 })).toBe(1);
});

test("a retired reading does not block its route or gosho", async () => {
  await completeReading(client, "m1", "902@9-2-1", now);
  await client.reading.update({
    where: { id: "902@9-3-1" },
    data: { retiredAt: now },
  });
  expect(await progress({ type: "gosho", count: 1 })).toBe(1);
});

test("deleted notes do not count and the tenth live note awards ten-notes", async () => {
  const input = { readingId: "901@9-1-1", paragraphId: null, body: "筆記" };
  const created = [];
  for (let i = 0; i < 10; i += 1)
    created.push(await createNote(client, "m1", input));
  expect(ids(created[9]!.newBadges)).toEqual(["ten-notes"]);
  expect(created.slice(0, 9).flatMap((c) => c.newBadges)).toEqual([]);

  await client.badgeAward.deleteMany();
  await client.note.update({
    where: { id: created[0]!.note.id },
    data: { deletedAt: now },
  });
  expect(await progress({ type: "notes", count: 10 })).toBe(9);
  expect(await awardBadges(client, "m1", now)).toEqual({
    newBadges: [],
    backfilledIds: [],
    badgeEventId: null,
  });
});

test("a retired badge definition is never awarded", async () => {
  await client.badgeDefinition.update({
    where: { id: "first-reading" },
    data: { retiredAt: now },
  });
  const { newBadges } = await completeReading(client, "m1", "901@9-1-1", now);
  expect(ids(newBadges)).toEqual(["first-gosho"]);
});

test("an unparseable definition is skipped with a warning", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  await client.badgeDefinition.update({
    where: { id: "first-reading" },
    data: { criteria: { type: "bogus" } },
  });
  const { newBadges } = await completeReading(client, "m1", "901@9-1-1", now);
  expect(ids(newBadges)).toEqual(["first-gosho"]);
  expect(warn).toHaveBeenCalledOnce();
  warn.mockRestore();
});

test("concurrent awards never throw and each badge is returned once", async () => {
  await completeReading(client, "m1", "901@9-1-1", now);
  await client.badgeAward.deleteMany();
  const results = await Promise.all([
    awardBadges(client, "m1", now),
    awardBadges(client, "m1", now),
  ]);
  expect(results.flatMap((result) => ids(result.newBadges)).sort()).toEqual([
    "first-gosho",
    "first-reading",
  ]);
  expect(await client.badgeAward.count()).toBe(2);
});

test("an achievement older than this action is stamped quietly with its real date", async () => {
  const t1 = new Date("2026-11-16T08:00:00Z");
  const t2 = new Date("2026-11-17T08:00:00Z");
  await importList(firstReading);
  const first = await completeReading(client, "m1", "901@9-1-1", t1);
  expect(ids(first.newBadges)).toEqual(["first-reading"]);

  await importList(
    firstReading,
    {
      id: "long-901",
      title: "測試篇一",
      description: "讀完〈測試篇一〉全部 {total} 段",
      criteria: { type: "goshoSet", goshoIds: ["901"] },
    },
    {
      id: "readings-2",
      title: "兩段",
      description: "讀完 2 段",
      criteria: { type: "readings", count: 2 },
    },
  );
  const second = await completeReading(client, "m1", "902@9-2-1", t2);
  expect(ids(second.newBadges)).toEqual(["readings-2"]);
  expect(second.newBadges[0]!.awardedAt).toEqual(t2);
  expect(await awardOf("readings-2")).toMatchObject({
    awardedAt: t2,
    backfilled: false,
    announcedAt: null,
  });
  expect(await awardOf("long-901")).toMatchObject({
    awardedAt: t1,
    announcedAt: t2,
    backfilled: true,
  });
  expect(
    (
      await client.notificationEvent.findUniqueOrThrow({
        where: { id: second.badgeEventId! },
      })
    ).payload,
  ).toEqual({ kind: "BADGE", badgeIds: ["readings-2"] });
});

test("a day badge from an earlier Taipei day is backfilled at that day's midnight", async () => {
  await completeReading(
    client,
    "m1",
    "901@9-1-1",
    new Date("2026-11-17T01:00:00Z"),
  );
  await completeReading(
    client,
    "m1",
    "902@9-2-1",
    new Date("2026-11-17T02:00:00Z"),
  );
  await importList(...sampleBadges().badges, extraReading);
  const { newBadges } = await completeReading(
    client,
    "m1",
    "902@9-3-1",
    new Date("2026-11-18T01:00:00Z"),
  );
  expect(ids(newBadges)).not.toContain("extra-reading");
  expect(await awardOf("extra-reading")).toMatchObject({
    awardedAt: new Date("2026-11-16T16:00:00.000Z"),
    backfilled: true,
  });
});

test("a day badge earned today is new", async () => {
  await importList(...sampleBadges().badges, extraReading);
  await completeReading(
    client,
    "m1",
    "901@9-1-1",
    new Date("2026-11-17T01:00:00Z"),
  );
  const secondAt = new Date("2026-11-17T02:00:00Z");
  const { newBadges } = await completeReading(
    client,
    "m1",
    "902@9-2-1",
    secondAt,
  );
  expect(newBadges.find((badge) => badge.id === "extra-reading")).toMatchObject(
    { awardedAt: secondAt },
  );
  expect(await awardOf("extra-reading")).toMatchObject({
    awardedAt: secondAt,
    backfilled: false,
  });
});

test("a badge already held keeps its date", async () => {
  await completeReading(client, "m1", "901@9-1-1", now);
  await client.badgeAward.deleteMany();
  const heldSince = new Date("2026-11-01T00:00:00Z");
  await client.badgeAward.create({
    data: { memberId: "m1", badgeId: "first-reading", awardedAt: heldSince },
  });
  const { backfilledIds } = await awardBadges(client, "m1", now, {
    backfill: true,
  });
  expect(backfilledIds).toEqual(["first-gosho"]);
  expect(await awardOf("first-reading")).toMatchObject({
    awardedAt: heldSince,
    backfilled: false,
  });
});

test("backfill mode stamps everything quietly", async () => {
  await completeReading(client, "m1", "901@9-1-1", now);
  await client.badgeAward.deleteMany();
  const result = await awardBadges(client, "m1", now, { backfill: true });
  expect(result).toEqual({
    newBadges: [],
    backfilledIds: ["first-reading", "first-gosho"],
    badgeEventId: null,
  });
  for (const badgeId of result.backfilledIds)
    expect(await awardOf(badgeId)).toMatchObject({
      awardedAt: now,
      announcedAt: now,
      backfilled: true,
    });
});

test("one action that earns several badges queues one event", async () => {
  const { badgeEventId } = await completeReading(
    client,
    "m1",
    "901@9-1-1",
    now,
  );
  const events = await client.notificationEvent.findMany();
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({
    id: badgeEventId,
    memberId: "m1",
    type: "BADGE",
    dedupeKey: "badge:m1:first-reading,first-gosho",
    createdAt: now,
    payload: { kind: "BADGE", badgeIds: ["first-reading", "first-gosho"] },
  });
});

test("backfilled badges queue no event", async () => {
  await completeReading(client, "m1", "901@9-1-1", now);
  await client.badgeAward.deleteMany();
  await client.notificationEvent.deleteMany();
  const { badgeEventId } = await awardBadges(client, "m1", now, {
    backfill: true,
  });
  expect(badgeEventId).toBeNull();
  expect(await client.notificationEvent.count()).toBe(0);
});
