import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { importBadges, sampleBadges } from "~/gosho-db/badges";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { backfillBadges } from "./backfill";

let database: TestDatabase;
let client: PrismaClient;
const t1 = new Date("2026-11-10T01:00:00Z");
const t2 = new Date("2026-11-11T01:00:00Z");
const t2Later = new Date("2026-11-11T03:00:00Z");
const now = new Date("2026-11-18T08:00:00Z");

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

async function read(memberId: string, readingId: string, completedAt: Date) {
  const { paragraphIds } = await client.reading.findUniqueOrThrow({
    where: { id: readingId },
    select: { paragraphIds: true },
  });
  await client.completion.create({
    data: { memberId, readingId, paragraphIds, completedAt },
  });
}

const allAwards = () =>
  client.badgeAward.findMany({
    orderBy: [{ memberId: "asc" }, { badgeId: "asc" }],
  });
const awardOf = (memberId: string, badgeId: string) =>
  client.badgeAward.findUniqueOrThrow({
    where: { memberId_badgeId: { memberId, badgeId } },
  });

test("backfills every member with the real dates and no notifications", async () => {
  await read("m1", "901@9-1-1", t1);
  await read("m2", "902@9-2-1", t2);
  await read("m2", "902@9-3-1", t2Later);

  expect(await backfillBadges(client, now)).toEqual({
    members: 2,
    backfilled: 6,
  });
  expect((await awardOf("m1", "first-gosho")).awardedAt).toEqual(t1);
  expect((await awardOf("m2", "first-gosho")).awardedAt).toEqual(t2Later);
  const awards = await allAwards();
  expect(awards).toHaveLength(6);
  for (const award of awards)
    expect(award).toMatchObject({ backfilled: true, announcedAt: now });
  expect(await client.notificationEvent.count()).toBe(0);
});

test("running it again changes nothing", async () => {
  await read("m1", "901@9-1-1", t1);
  await read("m2", "902@9-2-1", t2);
  await backfillBadges(client, now);
  const first = await allAwards();

  const later = new Date("2026-11-19T08:00:00Z");
  expect(await backfillBadges(client, later)).toEqual({
    members: 2,
    backfilled: 0,
  });
  expect(await allAwards()).toEqual(first);
});

test("leaves the five existing awards as they are", async () => {
  await read("m1", "901@9-1-1", t1);
  const heldSince = new Date("2026-11-01T00:00:00Z");
  await client.badgeAward.create({
    data: {
      memberId: "m1",
      badgeId: "first-reading",
      awardedAt: heldSince,
      backfilled: false,
    },
  });

  await backfillBadges(client, now);
  expect(await awardOf("m1", "first-reading")).toMatchObject({
    awardedAt: heldSince,
    backfilled: false,
    announcedAt: null,
  });
});

test("finds members through live notes and daily practice too", async () => {
  for (let i = 0; i < 10; i += 1)
    await client.note.create({
      data: {
        memberId: "writer",
        readingId: "901@9-1-1",
        body: "筆記",
        createdAt: new Date(t1.getTime() + i * 60_000),
      },
    });
  await client.note.create({
    data: {
      memberId: "deleted-notes-only",
      readingId: "901@9-1-1",
      body: "筆記",
      deletedAt: t2,
    },
  });
  await client.dailyPractice.create({
    data: { memberId: "practice-only", day: "2026-11-10", gongyoAt: t1 },
  });

  expect(await backfillBadges(client, now)).toEqual({
    members: 2,
    backfilled: 1,
  });
  expect((await awardOf("writer", "ten-notes")).awardedAt).toEqual(
    new Date(t1.getTime() + 9 * 60_000),
  );
});
