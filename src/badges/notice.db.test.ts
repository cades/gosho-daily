import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { importBadges, sampleBadges } from "~/gosho-db/badges";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { loadBackfillNotice, markBackfillNoticeSeen } from "./notice";

let database: TestDatabase;
let client: PrismaClient;
const awardedAt = new Date("2026-11-10T01:00:00Z");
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

async function award(memberId: string, badgeId: string, backfilled: boolean) {
  await client.badgeAward.create({
    data: { memberId, badgeId, awardedAt, backfilled },
  });
}

it("counts unseen backfilled stamps and stops once seen", async () => {
  await award("m1", "first-reading", true);
  await award("m1", "first-gosho", true);
  await award("m1", "long-902", true);
  await award("m1", "first-route", false);

  expect(await loadBackfillNotice(client, "m1")).toBe(3);

  await markBackfillNoticeSeen(client, "m1", now);
  expect(await loadBackfillNotice(client, "m1")).toBe(0);

  await award("m1", "volume-9", true);
  expect(await loadBackfillNotice(client, "m1")).toBe(1);
});

it("only marks this member's stamps", async () => {
  await award("m1", "first-reading", true);
  await award("m2", "first-reading", true);
  await award("m2", "first-gosho", true);

  await markBackfillNoticeSeen(client, "m1", now);

  expect(await loadBackfillNotice(client, "m1")).toBe(0);
  expect(await loadBackfillNotice(client, "m2")).toBe(2);
  const seenAt = await client.badgeAward.findUniqueOrThrow({
    where: { memberId_badgeId: { memberId: "m1", badgeId: "first-reading" } },
    select: { backfillSeenAt: true },
  });
  expect(seenAt.backfillSeenAt).toEqual(now);
});
