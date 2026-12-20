import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "vitest";
import type { DispatchSummary } from "~/notify/types";
import { readOneMore } from "~/practice/readMore";
import { completeReading } from "~/progress/complete";
import { pauseSubscription } from "~/subscription/settings";

import type { PrismaClient, Subscriber } from "~/gosho-db";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { OpenDeliveryExistsError, createDelivery } from "./deliver";
import { takeLease } from "./lease";
import { runTick } from "./tick";

let database: TestDatabase;
let client: PrismaClient;
let dispatched: string[][];

const t = (s: string) => new Date(s);

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  dispatched = [];
  await truncateAll(client);
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
});

async function recordDispatch(eventIds: string[]): Promise<DispatchSummary> {
  dispatched.push(eventIds);
  return { sent: 0, failed: 0, skipped: 0 };
}

function tick(at: string) {
  return runTick({ client, now: t(at), dispatch: recordDispatch });
}

async function subscribe(
  memberId: string,
  overrides: Partial<Omit<Subscriber, "memberId">> = {},
) {
  await client.subscriber.create({
    data: {
      memberId,
      onboardedAt: t("2026-11-15T20:00:00+08:00"),
      lastVerifiedAt: t("2026-11-16T00:00:00+08:00"),
      ...overrides,
    },
  });
  await client.contactChannel.create({
    data: {
      memberId,
      type: "TELEGRAM",
      address: `chat-${memberId}`,
      enabled: true,
    },
  });
}

function deliveryOf(memberId: string) {
  return client.delivery.findFirstOrThrow({
    where: { memberId, outcome: "OPEN" },
  });
}

async function newReadingPayload(deliveryId: string) {
  const event = await client.notificationEvent.findUniqueOrThrow({
    where: { dedupeKey: `new:${deliveryId}` },
  });
  return event.payload;
}

test("sends the first reading at the first slot", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  expect((await tick("2026-11-16T06:59:00+08:00")).newReadings).toBe(0);
  expect(await tick("2026-11-16T07:00:00+08:00")).toMatchObject({
    locked: true,
    newReadings: 1,
    reminders: 0,
    dispatch: { sent: 0, failed: 0, skipped: 0 },
  });

  const delivery = await client.delivery.findFirstOrThrow({
    where: { memberId: "m1" },
  });
  expect(delivery).toMatchObject({
    outcome: "OPEN",
    readingId: "901@9-1-1",
    routeId: "sample",
    paragraphIds: ["9-1-1", "9-1-2", "9-1-3"],
    sentAt: t("2026-11-16T07:00:00+08:00"),
    reminderBaseAt: t("2026-11-16T07:00:00+08:00"),
    remindersSent: 0,
  });

  const event = await client.notificationEvent.findFirstOrThrow();
  expect(event).toMatchObject({
    memberId: "m1",
    type: "NEW_READING",
    dedupeKey: `new:${delivery.id}`,
    createdAt: t("2026-11-16T07:00:00+08:00"),
    payload: {
      kind: "NEW_READING",
      deliveryId: delivery.id,
      routeChangedFrom: null,
    },
  });
  expect(dispatched).toEqual([[], [event.id]]);

  expect(
    await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }),
  ).toMatchObject({
    lastSentAt: t("2026-11-16T07:00:00+08:00"),
    readyAt: null,
    currentRouteId: "sample",
  });
});

test("two ticks at the same moment create one delivery and one event", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await Promise.all([
    tick("2026-11-16T07:00:00+08:00"),
    tick("2026-11-16T07:00:00+08:00"),
  ]);
  expect(await client.delivery.count()).toBe(1);
  expect(await client.notificationEvent.count()).toBe(1);
});

test("a lease left by a crashed tick runs out, so the next tick goes ahead", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await takeLease(client, "tick", t("2026-11-16T06:50:00+08:00"), 120_000);
  expect(await tick("2026-11-16T07:00:00+08:00")).toMatchObject({
    locked: true,
    newReadings: 1,
  });
  expect(await client.lease.count()).toBe(0);
});

test("a tick that cannot take the lock writes and dispatches nothing", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  const holder = await takeLease(
    client,
    "tick",
    t("2026-11-16T06:59:00+08:00"),
    120_000,
  );
  expect(holder).not.toBeNull();

  const summary = await tick("2026-11-16T07:00:00+08:00");
  await holder!.release();

  expect(summary).toMatchObject({
    locked: false,
    newReadings: 0,
    reminders: 0,
    dispatch: { sent: 0, failed: 0, skipped: 0 },
  });
  expect(dispatched).toEqual([]);
  expect(await client.delivery.count()).toBe(0);
});

test("reminders on day 3 and day 10 only", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await tick("2026-11-16T07:00:00+08:00");
  const delivery = await deliveryOf("m1");

  expect(await tick("2026-11-17T07:00:00+08:00")).toMatchObject({
    newReadings: 0,
    reminders: 0,
  });
  expect((await tick("2026-11-19T06:30:00+08:00")).reminders).toBe(0);
  expect(await tick("2026-11-19T07:00:00+08:00")).toMatchObject({
    newReadings: 0,
    reminders: 1,
  });
  expect((await tick("2026-11-19T07:00:00+08:00")).reminders).toBe(0);
  expect((await tick("2026-11-26T07:00:00+08:00")).reminders).toBe(1);
  expect((await tick("2026-12-06T07:00:00+08:00")).reminders).toBe(0);

  expect(await deliveryOf("m1")).toMatchObject({
    remindersSent: 2,
    lastReminderAt: t("2026-11-26T07:00:00+08:00"),
  });
  const reminders = await client.notificationEvent.findMany({
    where: { type: "REMINDER" },
    orderBy: { dedupeKey: "asc" },
  });
  expect(
    reminders.map((e) => ({ dedupeKey: e.dedupeKey, payload: e.payload })),
  ).toEqual([
    {
      dedupeKey: `reminder:${delivery.id}:1`,
      payload: { kind: "REMINDER", deliveryId: delivery.id, reminderNumber: 1 },
    },
    {
      dedupeKey: `reminder:${delivery.id}:2`,
      payload: { kind: "REMINDER", deliveryId: delivery.id, reminderNumber: 2 },
    },
  ]);
  expect(dispatched.flat()).toEqual(
    expect.arrayContaining(reminders.map((e) => e.id)),
  );
});

test("paused members, members without channels, and members who have not finished onboarding get nothing", async () => {
  const readyAt = t("2026-11-16T06:00:00+08:00");
  await subscribe("paused", { readyAt, status: "PAUSED" });
  await subscribe("unsubscribed", { readyAt, status: "UNSUBSCRIBED" });
  await subscribe("channel-off", { readyAt });
  await client.contactChannel.update({
    where: { memberId_type: { memberId: "channel-off", type: "TELEGRAM" } },
    data: { enabled: false },
  });
  await subscribe("not-onboarded", { readyAt, onboardedAt: null });

  expect(await tick("2026-11-16T07:00:00+08:00")).toMatchObject({
    newReadings: 0,
    reminders: 0,
  });
  expect(await client.delivery.count()).toBe(0);
  expect(await client.notificationEvent.count()).toBe(0);
});

test("a member who only turned email on gets readings", async () => {
  await subscribe("email-only", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await client.contactChannel.update({
    where: { memberId_type: { memberId: "email-only", type: "TELEGRAM" } },
    data: { type: "EMAIL", address: "email-only@example.com" },
  });

  expect(await tick("2026-11-16T07:00:00+08:00")).toMatchObject({
    newReadings: 1,
  });
  expect(await client.delivery.count()).toBe(1);
});

test("an address still waiting for its link gets nothing", async () => {
  await subscribe("unconfirmed", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await client.contactChannel.update({
    where: { memberId_type: { memberId: "unconfirmed", type: "TELEGRAM" } },
    data: {
      type: "EMAIL",
      address: "unconfirmed@example.com",
      enabled: false,
      disabledReason: "UNVERIFIED",
    },
  });

  expect(await tick("2026-11-16T07:00:00+08:00")).toMatchObject({
    newReadings: 0,
  });
  expect(await client.delivery.count()).toBe(0);
});

test("a paused member with an open delivery gets no reminders", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await tick("2026-11-16T07:00:00+08:00");
  await pauseSubscription(client, "m1");
  expect((await tick("2026-11-19T07:00:00+08:00")).reminders).toBe(0);
  expect(
    await client.notificationEvent.count({ where: { type: "REMINDER" } }),
  ).toBe(0);
});

test("a finished route moves on to the next one and says so", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });

  await tick("2026-11-16T07:00:00+08:00");
  const first = await deliveryOf("m1");
  expect(first).toMatchObject({ readingId: "901@9-1-1", routeId: "sample" });
  await completeReading(
    client,
    "m1",
    "901@9-1-1",
    t("2026-11-16T21:00:00+08:00"),
  );

  await tick("2026-11-17T07:00:00+08:00");
  const second = await deliveryOf("m1");
  expect(second).toMatchObject({ readingId: "902@9-2-1", routeId: "sample" });
  expect(await newReadingPayload(second.id)).toMatchObject({
    routeChangedFrom: null,
  });
  await completeReading(
    client,
    "m1",
    "902@9-2-1",
    t("2026-11-17T21:00:00+08:00"),
  );

  expect((await tick("2026-11-18T07:00:00+08:00")).newReadings).toBe(1);
  const third = await deliveryOf("m1");
  expect(third).toMatchObject({ readingId: "902@9-3-1", routeId: "sample-2" });
  expect(await newReadingPayload(third.id)).toMatchObject({
    routeChangedFrom: "sample",
  });
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .currentRouteId,
  ).toBe("sample-2");
});

test("everything read means nothing is sent", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  for (const readingId of ["901@9-1-1", "902@9-2-1", "902@9-3-1"])
    await completeReading(
      client,
      "m1",
      readingId,
      t("2026-11-16T05:00:00+08:00"),
    );
  expect((await tick("2026-11-16T07:00:00+08:00")).newReadings).toBe(0);
  expect(await client.delivery.count()).toBe(0);
});

test("retired readings and retired routes are never delivered", async () => {
  await client.reading.update({
    where: { id: "901@9-1-1" },
    data: { retiredAt: t("2026-11-15T00:00:00+08:00") },
  });
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await tick("2026-11-16T07:00:00+08:00");
  expect(await deliveryOf("m1")).toMatchObject({ readingId: "902@9-2-1" });

  await client.route.update({
    where: { id: "sample" },
    data: { retiredAt: t("2026-11-15T00:00:00+08:00") },
  });
  await subscribe("m2", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await tick("2026-11-16T07:30:00+08:00");
  expect(await deliveryOf("m2")).toMatchObject({
    readingId: "902@9-3-1",
    routeId: "sample-2",
  });
});

async function retireReading(readingId: string, at: string) {
  await client.reading.update({
    where: { id: readingId },
    data: { retiredAt: t(at) },
  });
}

test("an open reading that gets retired is not reminded and is replaced at the next send", async () => {
  await subscribe("m1", {
    readyAt: t("2026-11-16T06:00:00+08:00"),
    intervalDays: 7,
  });
  await tick("2026-11-16T07:00:00+08:00");
  const retired = await deliveryOf("m1");
  expect(retired.readingId).toBe("901@9-1-1");
  await retireReading("901@9-1-1", "2026-11-17T12:00:00+08:00");

  expect(await tick("2026-11-19T07:00:00+08:00")).toMatchObject({
    newReadings: 0,
    reminders: 0,
  });
  expect((await tick("2026-11-23T06:30:00+08:00")).newReadings).toBe(0);
  expect(await tick("2026-11-23T07:00:00+08:00")).toMatchObject({
    newReadings: 1,
    reminders: 0,
  });

  expect(
    await client.delivery.findUniqueOrThrow({ where: { id: retired.id } }),
  ).toMatchObject({
    outcome: "SWAPPED",
    closedAt: t("2026-11-23T07:00:00+08:00"),
  });
  expect(await deliveryOf("m1")).toMatchObject({ readingId: "902@9-2-1" });
  expect(
    await client.notificationEvent.count({ where: { type: "REMINDER" } }),
  ).toBe(0);
});

test("a retired open reading with nothing left to send leaves the member ready for new content", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await tick("2026-11-16T07:00:00+08:00");
  for (const readingId of ["902@9-2-1", "902@9-3-1"])
    await completeReading(
      client,
      "m1",
      readingId,
      t("2026-11-16T08:00:00+08:00"),
    );
  await retireReading("901@9-1-1", "2026-11-16T12:00:00+08:00");

  expect((await tick("2026-11-17T07:00:00+08:00")).newReadings).toBe(0);
  expect(
    await client.delivery.count({ where: { memberId: "m1", outcome: "OPEN" } }),
  ).toBe(0);
  expect(
    await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }),
  ).toMatchObject({ readyAt: t("2026-11-17T07:00:00+08:00") });
});

test("a reading left behind by a route switch comes back in route order", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  await client.delivery.create({
    data: {
      memberId: "m1",
      readingId: "901@9-1-1",
      paragraphIds: ["9-1-1", "9-1-2", "9-1-3"],
      sentAt: t("2026-11-15T07:00:00+08:00"),
      reminderBaseAt: t("2026-11-15T07:00:00+08:00"),
      outcome: "SWAPPED",
      closedAt: t("2026-11-15T08:00:00+08:00"),
    },
  });
  await tick("2026-11-16T07:00:00+08:00");
  expect(await deliveryOf("m1")).toMatchObject({ readingId: "901@9-1-1" });
});

test("a new reading no longer carries badges", async () => {
  for (const [id, position] of [
    ["first-reading", 1],
    ["first-gosho", 2],
  ] as const)
    await client.badgeDefinition.create({
      data: {
        id,
        title: id,
        description: id,
        icon: "book",
        position,
        criteria: { type: "readings", count: 1 },
      },
    });
  await client.badgeAward.createMany({
    data: [
      {
        memberId: "m1",
        badgeId: "first-reading",
        awardedAt: t("2026-11-15T21:00:00+08:00"),
      },
      {
        memberId: "m1",
        badgeId: "first-gosho",
        awardedAt: t("2026-11-14T21:00:00+08:00"),
        announcedAt: t("2026-11-15T07:00:00+08:00"),
      },
      {
        memberId: "m2",
        badgeId: "first-gosho",
        awardedAt: t("2026-11-15T21:00:00+08:00"),
      },
    ],
  });
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });

  await tick("2026-11-16T07:00:00+08:00");
  const { id: deliveryId } = await deliveryOf("m1");
  expect(await newReadingPayload(deliveryId)).toEqual({
    kind: "NEW_READING",
    deliveryId,
    routeChangedFrom: null,
  });
});

test("createDelivery refuses a second open delivery and leaves the first alone", async () => {
  await subscribe("m1", { readyAt: t("2026-11-16T06:00:00+08:00") });
  const now = t("2026-11-16T07:00:00+08:00");
  const input = {
    memberId: "m1",
    routeId: "sample",
    readingId: "901@9-1-1",
    routeChangedFrom: null,
    now,
  };
  await createDelivery(client, input);
  await expect(
    createDelivery(client, { ...input, readingId: "902@9-2-1" }),
  ).rejects.toBeInstanceOf(OpenDeliveryExistsError);
  expect(await client.delivery.count()).toBe(1);
  expect(await client.notificationEvent.count()).toBe(1);
});

describe("a reading opened with 再讀一段", () => {
  const openedAt = "2026-11-19T11:39:00+08:00";

  async function readOneMoreAt(memberId: string, at: string) {
    const result = await readOneMore(client, memberId, t(at));
    if (!result.ok) throw new Error(`read one more failed: ${result.reason}`);
    return deliveryOf(memberId);
  }

  test("is pushed at the next send time instead of silencing the day", async () => {
    await subscribe("m1", { readyAt: t("2026-11-19T10:29:00+08:00") });
    const opened = await readOneMoreAt("m1", openedAt);

    expect(await tick("2026-11-19T23:00:00+08:00")).toMatchObject({
      newReadings: 0,
      reminders: 0,
    });
    expect(await tick("2026-11-20T07:00:00+08:00")).toMatchObject({
      newReadings: 1,
      reminders: 0,
    });

    expect(await client.delivery.count()).toBe(1);
    expect(await newReadingPayload(opened.id)).toEqual({
      kind: "NEW_READING",
      deliveryId: opened.id,
      routeChangedFrom: null,
    });
    expect(await deliveryOf("m1")).toMatchObject({
      id: opened.id,
      reminderBaseAt: t("2026-11-20T07:00:00+08:00"),
    });
    expect(
      (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
        .lastSentAt,
    ).toEqual(t("2026-11-20T07:00:00+08:00"));
    expect(dispatched.flat()).toHaveLength(1);
  });

  test("is pushed once, then reminded from the day it was pushed", async () => {
    await subscribe("m1", { readyAt: t("2026-11-19T10:29:00+08:00") });
    await readOneMoreAt("m1", openedAt);
    await tick("2026-11-20T07:00:00+08:00");

    expect(await tick("2026-11-21T07:00:00+08:00")).toMatchObject({
      newReadings: 0,
      reminders: 0,
    });
    expect(await tick("2026-11-22T07:00:00+08:00")).toMatchObject({
      newReadings: 0,
      reminders: 0,
    });
    expect(await tick("2026-11-23T07:00:00+08:00")).toMatchObject({
      newReadings: 0,
      reminders: 1,
    });
  });

  test("is not pushed again once it has been reminded", async () => {
    await subscribe("m1", {
      readyAt: t("2026-11-17T21:00:00+08:00"),
      sendMinute: 360,
    });
    const opened = await readOneMoreAt("m1", "2026-11-17T22:00:00+08:00");
    await client.delivery.update({
      where: { id: opened.id },
      data: {
        remindersSent: 1,
        lastReminderAt: t("2026-11-20T06:00:00+08:00"),
      },
    });

    expect(await tick("2026-11-20T17:30:00+08:00")).toMatchObject({
      newReadings: 0,
      reminders: 0,
    });
    expect(
      await client.notificationEvent.count({ where: { type: "NEW_READING" } }),
    ).toBe(0);
    expect(await tick("2026-11-27T06:00:00+08:00")).toMatchObject({
      newReadings: 0,
      reminders: 1,
    });
  });

  test("waits for the member's own interval before it is pushed", async () => {
    await subscribe("m1", {
      readyAt: t("2026-11-19T10:29:00+08:00"),
      intervalDays: 7,
    });
    await readOneMoreAt("m1", openedAt);

    expect(await tick("2026-11-22T07:00:00+08:00")).toMatchObject({
      newReadings: 0,
      reminders: 0,
    });
    expect(await tick("2026-11-26T07:00:00+08:00")).toMatchObject({
      newReadings: 1,
    });
  });
});
