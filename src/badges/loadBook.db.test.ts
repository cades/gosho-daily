import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { importBadges, sampleBadges } from "~/gosho-db/badges";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { loadBadgeEntries } from "./loadBook";

let database: TestDatabase;
let client: PrismaClient;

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

it("loads every live badge in page order with this member's dates", async () => {
  await client.badgeDefinition.update({
    where: { id: "ten-notes" },
    data: { retiredAt: new Date("2026-11-16T00:00:00Z") },
  });
  await client.badgeAward.createMany({
    data: [
      {
        memberId: "m1",
        badgeId: "first-reading",
        awardedAt: new Date("2026-12-15T04:00:00Z"),
      },
      {
        memberId: "m2",
        badgeId: "first-route",
        awardedAt: new Date("2026-12-15T04:00:00Z"),
      },
    ],
  });

  const entries = await loadBadgeEntries(client, "m1");

  expect(entries.map((e) => e.id)).toEqual(
    sampleBadges()
      .badges.map((b) => b.id)
      .filter((id) => id !== "ten-notes"),
  );
  const earned = Object.fromEntries(
    entries.map((e) => [e.id, e.earnedOn] as const),
  );
  expect(earned["first-reading"]).toBe("2026.12.15");
  expect(earned["first-route"]).toBeNull();
  expect(entries.find((e) => e.id === "long-902")?.nextReadingId).toBe(
    "902@9-2-1",
  );
});
