import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import { type PrismaClient, createGoshoClient } from "~/gosho-db";
import { importContent, sampleContent } from "~/gosho-db/content";
import { type RoundTripCounter, countRoundTrips } from "~/gosho-db/roundTrips";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { loadHome } from "./home";

const now = new Date("2026-11-17T12:00:00+08:00");

let database: TestDatabase;
let client: PrismaClient;
let counter: RoundTripCounter;
let countedClient: PrismaClient;

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
  counter = countRoundTrips(database.d1);
  countedClient = createGoshoClient(counter.d1);
});
afterAll(async () => {
  await countedClient.$disconnect();
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await importContent(client, sampleContent(), { allowUnapproved: true, force: false });
});

async function subscribe(onboardedAt: Date | null = now) {
  await client.subscriber.create({
    data: {
      memberId: "m1",
      onboardedAt,
      lastVerifiedAt: now,
      intervalDays: 1,
      currentRouteId: "sample",
    },
  });
}

it("shows the day, the month, the open reading and the challenge", async () => {
  await subscribe();
  await client.dailyPractice.create({
    data: { memberId: "m1", day: "2026-11-17", gongyoAt: now, goal: null },
  });
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: "901@9-1-1",
      paragraphIds: ["9-1-1", "9-1-2", "9-1-3"],
      completedAt: now,
    },
  });
  await client.delivery.create({
    data: {
      memberId: "m1",
      readingId: "902@9-2-1",
      routeId: "sample",
      paragraphIds: ["9-2-1", "9-2-2"],
      sentAt: now,
      reminderBaseAt: now,
    },
  });

  expect(await loadHome(client, "m1", now)).toMatchObject({
    today: {
      day: "2026-11-17",
      rings: { xin: true, xing: false, xueCount: 1 },
      readToday: [{ readingId: "901@9-1-1", title: "測試篇一" }],
    },
    month: { gongyoDays: 1, goals: 0, readings: 1 },
    open: { readingId: "902@9-2-1", title: "測試篇二" },
    hasRoutes: true,
    notification: { receiving: false, reason: "no-channels" },
    challenge: { routeId: "sample", done: 1, total: 2, nextTitle: null },
  });
});

it("has nothing to show before onboarding", async () => {
  await subscribe(null);
  expect(await loadHome(client, "m1", now)).toBeNull();
});

it("waits for the database at most three times", async () => {
  await subscribe();
  await client.delivery.create({
    data: {
      memberId: "m1",
      readingId: "901@9-1-1",
      routeId: "sample",
      paragraphIds: ["9-1-1", "9-1-2", "9-1-3"],
      sentAt: now,
      reminderBaseAt: now,
    },
  });

  // Prisma's slow first start could split a round of queries into two trips.
  await loadHome(countedClient, "m1", now);
  const { result, trips } = await counter.measure(() =>
    loadHome(countedClient, "m1", now),
  );

  expect(result?.open?.readingId).toBe("901@9-1-1");
  expect(trips).toBeLessThanOrEqual(3);
});
