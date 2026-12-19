import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import {
  importContent,
  sampleContent,
  sampleContentRecut,
} from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { ReadingNotFoundError, completeReading } from "./complete";
import { completedParagraphSet, isCovered } from "./coverage";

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

async function openDelivery(memberId: string, readingId: string) {
  const reading = await client.reading.findUniqueOrThrow({
    where: { id: readingId },
  });
  await client.subscriber.upsert({
    where: { memberId },
    create: { memberId, lastVerifiedAt: now },
    update: {},
  });
  await client.delivery.create({
    data: {
      memberId,
      readingId,
      paragraphIds: reading.paragraphIds,
      sentAt: now,
      reminderBaseAt: now,
    },
  });
}

async function readCovered(memberId: string, readingId: string) {
  const reading = await client.reading.findUniqueOrThrow({
    where: { id: readingId },
  });
  const completions = await client.completion.findMany({
    where: { memberId },
  });
  return isCovered(reading.paragraphIds, completedParagraphSet(completions));
}

test("completing twice records one completion and closes the open delivery", async () => {
  await openDelivery("m1", "901@9-1-1");
  const first = await completeReading(client, "m1", "901@9-1-1", now);
  await completeReading(client, "m1", "901@9-1-1", now);
  expect(first).toEqual({ newBadges: [], badgeEventId: null });
  expect(await client.completion.count()).toBe(1);
  expect(
    await client.delivery.findFirstOrThrow({ where: { memberId: "m1" } }),
  ).toMatchObject({ outcome: "COMPLETED", closedAt: now });
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .readyAt,
  ).toEqual(now);
});

test("completing another reading leaves the open delivery open", async () => {
  await openDelivery("m1", "901@9-1-1");
  await completeReading(client, "m1", "902@9-2-1", now);
  expect(
    await client.delivery.findFirstOrThrow({ where: { memberId: "m1" } }),
  ).toMatchObject({ outcome: "OPEN", closedAt: null });
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .readyAt,
  ).toBeNull();
});

test("another member's open delivery is untouched", async () => {
  await openDelivery("m1", "901@9-1-1");
  await openDelivery("m2", "901@9-1-1");
  await completeReading(client, "m1", "901@9-1-1", now);
  expect(
    await client.delivery.findFirstOrThrow({ where: { memberId: "m2" } }),
  ).toMatchObject({ outcome: "OPEN" });
});

test("a member without a subscriber row still gets a completion", async () => {
  await completeReading(client, "ghost", "901@9-1-1", now);
  expect(await client.completion.count({ where: { memberId: "ghost" } })).toBe(
    1,
  );
});

test("an unknown reading is rejected", async () => {
  await expect(completeReading(client, "m1", "999@1-1-1", now)).rejects.toThrow(
    /not found/,
  );
  expect(await client.completion.count()).toBe(0);
});

test("a re-cut reading counts as read when old completions cover it", async () => {
  await completeReading(client, "m1", "902@9-2-1", now);
  await completeReading(client, "m1", "902@9-3-1", now);
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: true,
  });
  const recut = await client.reading.findUniqueOrThrow({
    where: { id: "902@9-2-1" },
  });
  expect(recut.paragraphIds).toHaveLength(4);
  expect(await readCovered("m1", "902@9-2-1")).toBe(true);
});

test("completing a reading whose range grew adds the new paragraphs", async () => {
  await completeReading(client, "m1", "902@9-2-1", now);
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: true,
  });
  expect(await readCovered("m1", "902@9-2-1")).toBe(false);
  await completeReading(client, "m1", "902@9-2-1", now);
  expect(await readCovered("m1", "902@9-2-1")).toBe(true);
  expect(await client.completion.count({ where: { memberId: "m1" } })).toBe(1);
});

async function retireNinthThird() {
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: true,
  });
  const retired = await client.reading.findUniqueOrThrow({
    where: { id: "902@9-3-1" },
  });
  expect(retired.retiredAt).not.toBeNull();
}

test("a retired reading without records cannot be completed", async () => {
  await retireNinthThird();
  await expect(
    completeReading(client, "m2", "902@9-3-1", now),
  ).rejects.toBeInstanceOf(ReadingNotFoundError);
  expect(await client.completion.count()).toBe(0);
});

test("a retired reading can be completed by a member who has records on it", async () => {
  await openDelivery("m2", "902@9-3-1");
  await retireNinthThird();
  await completeReading(client, "m2", "902@9-3-1", now);
  expect(await client.completion.count({ where: { memberId: "m2" } })).toBe(1);
});

test("a delivery already closed elsewhere is not overwritten", async () => {
  await openDelivery("m1", "901@9-1-1");
  const closedAt = new Date("2026-11-15T00:00:00Z");
  await client.delivery.updateMany({
    where: { memberId: "m1" },
    data: { outcome: "SWAPPED", closedAt },
  });
  await completeReading(client, "m1", "901@9-1-1", now);
  expect(
    await client.delivery.findFirstOrThrow({ where: { memberId: "m1" } }),
  ).toMatchObject({ outcome: "SWAPPED", closedAt });
});

test("a delivery swapped away while completing does not make the member ready", async () => {
  await openDelivery("m1", "901@9-1-1");
  const swapFirst = client.$extends({
    query: {
      delivery: {
        async updateMany({ args, query }) {
          await client.delivery.updateMany({
            where: { memberId: "m1", outcome: "OPEN" },
            data: { outcome: "SWAPPED", closedAt: now },
          });
          await client.delivery.create({
            data: {
              memberId: "m1",
              readingId: "902@9-3-1",
              paragraphIds: ["9-3-1", "9-3-2"],
              sentAt: now,
              reminderBaseAt: now,
            },
          });
          return query(args);
        },
      },
    },
  }) as unknown as PrismaClient;

  await completeReading(swapFirst, "m1", "901@9-1-1", now);
  expect(
    await client.delivery.findFirstOrThrow({
      where: { memberId: "m1", outcome: "OPEN" },
    }),
  ).toMatchObject({ readingId: "902@9-3-1" });
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .readyAt,
  ).toBeNull();
});

test("a delivery opened on a reading that was later re-cut closes once its paragraphs are read", async () => {
  await openDelivery("m1", "902@9-3-1");
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: true,
  });
  await completeReading(client, "m1", "902@9-2-1", now);
  expect(
    await client.delivery.findFirstOrThrow({ where: { memberId: "m1" } }),
  ).toMatchObject({ outcome: "COMPLETED", closedAt: now });
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .readyAt,
  ).toEqual(now);
});
