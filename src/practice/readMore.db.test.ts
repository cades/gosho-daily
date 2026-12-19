import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { completeReading } from "~/progress/complete";
import * as deliver from "~/schedule/deliver";

import { type PrismaClient, inSequence } from "~/gosho-db";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { readOneMore } from "./readMore";

vi.mock("~/schedule/deliver", async (importOriginal) => {
  const original = await importOriginal<typeof import("~/schedule/deliver")>();
  return {
    ...original,
    createDelivery: vi.fn(original.createDelivery),
    loadPickHistory: vi.fn(original.loadPickHistory),
  };
});

const now = new Date("2026-11-17T12:00:00+08:00");
const allReadingIds = ["901@9-1-1", "902@9-2-1", "902@9-3-1"];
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
  vi.mocked(deliver.loadPickHistory).mockClear();
  await truncateAll(client);
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
  await client.subscriber.create({
    data: {
      memberId: "m1",
      onboardedAt: now,
      lastVerifiedAt: now,
      readyAt: now,
    },
  });
});

const openOf = (memberId: string) =>
  client.delivery.findFirst({ where: { memberId, outcome: "OPEN" } });

async function openDeliveryFor(readingId: string) {
  return client.delivery.create({
    data: {
      memberId: "m1",
      readingId,
      routeId: "sample",
      paragraphIds: [],
      sentAt: now,
      reminderBaseAt: now,
    },
  });
}

it("opens the next reading without queuing a push", async () => {
  const result = await readOneMore(client, "m1", now);

  expect(result).toEqual({ ok: true, readingId: "901@9-1-1" });
  expect(await openOf("m1")).toMatchObject({ readingId: "901@9-1-1" });
  expect(await client.notificationEvent.count()).toBe(0);
  const subscriber = await client.subscriber.findUniqueOrThrow({
    where: { memberId: "m1" },
  });
  expect(subscriber.lastSentAt).toEqual(now);
  expect(subscriber.readyAt).toBeNull();
});

it("returns the open reading instead of creating another", async () => {
  await openDeliveryFor("902@9-2-1");

  const result = await readOneMore(client, "m1", now);

  expect(result).toEqual({ ok: true, readingId: "902@9-2-1" });
  expect(await client.delivery.count()).toBe(1);
});

it("returns the open reading when another request won the race", async () => {
  vi.mocked(deliver.loadPickHistory).mockImplementationOnce(
    async (tx, memberId) => {
      const history = await deliver.loadPickHistory(tx, memberId);
      await openDeliveryFor("902@9-3-1");
      return history;
    },
  );
  const insertSpy = vi.spyOn(deliver, "insertDelivery");

  const result = await readOneMore(client, "m1", now);

  expect(insertSpy).toHaveBeenCalledTimes(1);
  await expect(insertSpy.mock.results[0]!.value).rejects.toBeInstanceOf(
    deliver.OpenDeliveryExistsError,
  );
  expect(result).toEqual({ ok: true, readingId: "902@9-3-1" });
  expect(await client.delivery.count()).toBe(1);
});

it("does not open a reading for a member who has not finished welcome", async () => {
  await client.subscriber.update({
    where: { memberId: "m1" },
    data: { onboardedAt: null },
  });

  const result = await readOneMore(client, "m1", now);

  expect(result).toEqual({ ok: false, reason: "not-onboarded" });
  expect(await client.delivery.count({ where: { memberId: "m1" } })).toBe(0);
  const subscriber = await client.subscriber.findUniqueOrThrow({
    where: { memberId: "m1" },
  });
  expect(subscriber.lastSentAt).toBeNull();
});

it("reports nothing-left when there are no routes", async () => {
  await client.routeItem.deleteMany();
  await client.route.deleteMany();

  expect(await readOneMore(client, "m1", now)).toEqual({
    ok: false,
    reason: "nothing-left",
  });
  expect(await client.delivery.count()).toBe(0);
});

it("reports nothing-left when every reading is done", async () => {
  for (const readingId of allReadingIds)
    await completeReading(client, "m1", readingId, now);

  expect(await readOneMore(client, "m1", now)).toEqual({
    ok: false,
    reason: "nothing-left",
  });
});

it("still queues a push when the scheduler delivers", async () => {
  await inSequence(client, (tx) =>
    deliver.createDelivery(tx, {
      memberId: "m1",
      routeId: "sample",
      readingId: "901@9-1-1",
      routeChangedFrom: null,
      now,
    }),
  );

  expect(await client.notificationEvent.count()).toBe(1);
});
