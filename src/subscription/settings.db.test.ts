import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "vitest";
import { recordLogin } from "~/auth/recordLogin";

import type { PrismaClient } from "~/gosho-db";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import {
  InvalidRouteError,
  acceptRoute,
  completeOnboarding,
  notificationState,
  pauseSubscription,
  resumeSubscription,
  scheduleInputSchema,
  setChannelEnabled,
  updateSchedule,
} from "./settings";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-11-16T08:00:00Z");
const later = new Date("2026-11-20T08:00:00Z");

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
  await recordLogin(client, "m1", now);
});

const input = { intervalDays: 1, sendMinute: 420, routeId: "sample" };

async function linkTelegram(memberId = "m1") {
  await client.contactChannel.create({
    data: { memberId, type: "TELEGRAM", address: "42", enabled: true },
  });
}

async function subscriber() {
  return client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } });
}

async function markUnsubscribed() {
  await client.subscriber.update({
    where: { memberId: "m1" },
    data: { status: "UNSUBSCRIBED" },
  });
}

async function openDelivery() {
  const reading = await client.reading.findFirstOrThrow();
  return client.delivery.create({
    data: {
      memberId: "m1",
      readingId: reading.id,
      paragraphIds: reading.paragraphIds,
      sentAt: now,
      reminderBaseAt: now,
    },
  });
}

test("finishing onboarding makes the member ready now", async () => {
  await completeOnboarding(client, "m1", input, now);
  expect(await subscriber()).toMatchObject({
    status: "ACTIVE",
    onboardedAt: now,
    readyAt: now,
    currentRouteId: "sample",
    intervalDays: 1,
    sendMinute: 420,
  });
});

test("onboarding an already-onboarded member changes nothing", async () => {
  await completeOnboarding(client, "m1", input, now);
  await pauseSubscription(client, "m1");
  await completeOnboarding(
    client,
    "m1",
    { intervalDays: 7, sendMinute: 480, routeId: null },
    later,
  );
  expect(await subscriber()).toMatchObject({
    status: "PAUSED",
    readyAt: now,
    onboardedAt: now,
    intervalDays: 1,
    currentRouteId: "sample",
  });
});

test("onboarding without a route is allowed", async () => {
  await completeOnboarding(client, "m1", { ...input, routeId: null }, now);
  expect((await subscriber()).currentRouteId).toBeNull();
});

test("onboarding rejects an unknown or retired route and writes nothing", async () => {
  await expect(
    completeOnboarding(client, "m1", { ...input, routeId: "nope" }, now),
  ).rejects.toBeInstanceOf(InvalidRouteError);
  await client.route.update({
    where: { id: "sample" },
    data: { retiredAt: now },
  });
  await expect(
    completeOnboarding(client, "m1", input, now),
  ).rejects.toBeInstanceOf(InvalidRouteError);
  expect((await subscriber()).onboardedAt).toBeNull();
});

test("send minutes must fall on a 30-minute step", () => {
  expect(() =>
    scheduleInputSchema.parse({
      intervalDays: 1,
      sendMinute: 425,
      routeId: null,
    }),
  ).toThrow();
  expect(() =>
    scheduleInputSchema.parse({
      intervalDays: 31,
      sendMinute: 420,
      routeId: null,
    }),
  ).toThrow();
  expect(() =>
    scheduleInputSchema.parse({
      intervalDays: 0,
      sendMinute: 420,
      routeId: null,
    }),
  ).toThrow();
  expect(() =>
    scheduleInputSchema.parse({
      intervalDays: 1,
      sendMinute: 1440,
      routeId: null,
    }),
  ).toThrow();
  expect(
    scheduleInputSchema.parse({
      intervalDays: 30,
      sendMinute: 1410,
      routeId: null,
    }),
  ).toBeTruthy();
});

async function deliver(readingId: string, routeId = "sample") {
  const reading = await client.reading.findUniqueOrThrow({
    where: { id: readingId },
  });
  return client.delivery.create({
    data: {
      memberId: "m1",
      readingId,
      routeId,
      paragraphIds: reading.paragraphIds,
      sentAt: now,
      reminderBaseAt: now,
    },
  });
}

async function openReadingId() {
  return (
    await client.delivery.findFirstOrThrow({
      where: { memberId: "m1", outcome: "OPEN" },
    })
  ).readingId;
}

test("switching routes swaps the open reading for the new route's next one", async () => {
  await completeOnboarding(client, "m1", input, now);
  const open = await deliver("901@9-1-1");
  const result = await updateSchedule(
    client,
    "m1",
    { intervalDays: 7, sendMinute: 480, routeId: "sample-2" },
    later,
  );
  expect(await subscriber()).toMatchObject({
    currentRouteId: "sample-2",
    intervalDays: 7,
    sendMinute: 480,
  });
  expect(
    await client.delivery.findUniqueOrThrow({ where: { id: open.id } }),
  ).toMatchObject({ outcome: "SWAPPED", closedAt: later });
  expect(
    await client.delivery.findFirstOrThrow({
      where: { memberId: "m1", outcome: "OPEN" },
    }),
  ).toMatchObject({ readingId: "902@9-3-1", routeId: "sample-2" });
  expect(result.newReadingEventId).not.toBeNull();
  const event = await client.notificationEvent.findUniqueOrThrow({
    where: { id: result.newReadingEventId! },
  });
  expect(event).toMatchObject({ type: "NEW_READING" });
  expect(event.payload).toMatchObject({ routeChangedFrom: null });
});

test("switching back brings the left-behind reading back", async () => {
  await completeOnboarding(client, "m1", input, now);
  await deliver("901@9-1-1");
  await updateSchedule(client, "m1", { ...input, routeId: "sample-2" }, now);
  await updateSchedule(client, "m1", input, later);
  expect(await openReadingId()).toBe("901@9-1-1");
});

test("saving without changing the route keeps the open reading", async () => {
  await completeOnboarding(client, "m1", input, now);
  const open = await deliver("901@9-1-1");
  const result = await updateSchedule(
    client,
    "m1",
    { ...input, intervalDays: 7 },
    later,
  );
  expect(result).toEqual({ newReadingEventId: null });
  expect(
    await client.delivery.findUniqueOrThrow({ where: { id: open.id } }),
  ).toMatchObject({ outcome: "OPEN", reminderBaseAt: now });
});

test("switching routes with no open reading only saves the choice", async () => {
  await completeOnboarding(client, "m1", input, now);
  const result = await updateSchedule(
    client,
    "m1",
    { ...input, routeId: "sample-2" },
    later,
  );
  expect(result).toEqual({ newReadingEventId: null });
  expect((await subscriber()).currentRouteId).toBe("sample-2");
  expect(await client.delivery.count()).toBe(0);
});

test("switching to a finished route keeps the open reading", async () => {
  await completeOnboarding(client, "m1", input, now);
  const done = await client.reading.findUniqueOrThrow({
    where: { id: "902@9-3-1" },
  });
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: done.id,
      paragraphIds: done.paragraphIds,
    },
  });
  await deliver("901@9-1-1");
  const result = await updateSchedule(
    client,
    "m1",
    { ...input, routeId: "sample-2" },
    later,
  );
  expect(result).toEqual({ newReadingEventId: null });
  expect(await openReadingId()).toBe("901@9-1-1");
});

test("an open reading that is also next on the new route stays", async () => {
  await completeOnboarding(client, "m1", input, now);
  const open = await deliver("902@9-3-1");
  const result = await updateSchedule(
    client,
    "m1",
    { ...input, routeId: "sample-2" },
    later,
  );
  expect(result).toEqual({ newReadingEventId: null });
  expect(
    await client.delivery.findUniqueOrThrow({ where: { id: open.id } }),
  ).toMatchObject({ outcome: "OPEN" });
});

test("updating the schedule rejects a retired route", async () => {
  await client.route.update({
    where: { id: "sample-2" },
    data: { retiredAt: now },
  });
  await expect(
    updateSchedule(client, "m1", { ...input, routeId: "sample-2" }, now),
  ).rejects.toBeInstanceOf(InvalidRouteError);
});

test("accepting a suggested route makes it current without sending anything", async () => {
  await completeOnboarding(client, "m1", input, now);
  const result = await acceptRoute(client, "m1", "sample-2", later);
  expect(result).toEqual({ newReadingEventId: null });
  expect((await subscriber()).currentRouteId).toBe("sample-2");
  expect(await client.delivery.count()).toBe(0);
  expect(await client.notificationEvent.count()).toBe(0);
});

test("accepting a suggested route moves an open reading like the settings switch", async () => {
  await completeOnboarding(client, "m1", input, now);
  const open = await deliver("901@9-1-1");
  const result = await acceptRoute(client, "m1", "sample-2", later);
  expect(
    await client.delivery.findUniqueOrThrow({ where: { id: open.id } }),
  ).toMatchObject({ outcome: "SWAPPED" });
  expect(await openReadingId()).toBe("902@9-3-1");
  expect(result.newReadingEventId).not.toBeNull();
});

test("accepting rejects an unknown or retired route and keeps the current one", async () => {
  await completeOnboarding(client, "m1", input, now);
  await client.route.update({
    where: { id: "sample-2" },
    data: { retiredAt: now },
  });
  await expect(
    acceptRoute(client, "m1", "sample-2", later),
  ).rejects.toBeInstanceOf(InvalidRouteError);
  await expect(
    acceptRoute(client, "m1", "no-such-route", later),
  ).rejects.toBeInstanceOf(InvalidRouteError);
  expect((await subscriber()).currentRouteId).toBe("sample");
});

test("resuming with an open reading restarts the reminder clock", async () => {
  await completeOnboarding(client, "m1", input, now);
  const open = await openDelivery();
  await pauseSubscription(client, "m1");
  expect((await subscriber()).status).toBe("PAUSED");
  await resumeSubscription(client, "m1", later);
  expect((await subscriber()).status).toBe("ACTIVE");
  expect(
    (await client.delivery.findUniqueOrThrow({ where: { id: open.id } }))
      .reminderBaseAt,
  ).toEqual(later);
});

test("resuming without an open reading makes the member ready now", async () => {
  await completeOnboarding(client, "m1", input, now);
  await markUnsubscribed();
  await resumeSubscription(client, "m1", later);
  expect(await subscriber()).toMatchObject({
    status: "ACTIVE",
    readyAt: later,
  });
});

test("resuming an active member leaves the timers alone", async () => {
  await completeOnboarding(client, "m1", input, now);
  const open = await openDelivery();
  expect(await resumeSubscription(client, "m1", later)).toBe(false);
  expect(
    (await client.delivery.findUniqueOrThrow({ where: { id: open.id } }))
      .reminderBaseAt,
  ).toEqual(now);
});

test("two resumes at once restart the timers once", async () => {
  await completeOnboarding(client, "m1", input, now);
  await pauseSubscription(client, "m1");
  const results = await Promise.all([
    resumeSubscription(client, "m1", later),
    resumeSubscription(client, "m1", later),
  ]);
  expect(results.sort()).toEqual([false, true]);
  expect((await subscriber()).status).toBe("ACTIVE");
});

async function addEmail(enabled: boolean) {
  await client.contactChannel.create({
    data: { memberId: "m1", type: "EMAIL", address: "m1@example.com", enabled },
  });
}

test("an email-only member is receiving", async () => {
  await completeOnboarding(client, "m1", input, now);
  await addEmail(true);
  expect(await notificationState(client, "m1", now)).toEqual({
    receiving: true,
    reason: null,
  });
});

test("an address waiting for its link is not receiving", async () => {
  await completeOnboarding(client, "m1", input, now);
  await client.contactChannel.create({
    data: {
      memberId: "m1",
      type: "EMAIL",
      address: "m1@example.com",
      enabled: false,
      disabledReason: "UNVERIFIED",
    },
  });
  expect(await notificationState(client, "m1", now)).toEqual({
    receiving: false,
    reason: "no-channels",
  });
});

test("a linked Telegram channel means receiving", async () => {
  await completeOnboarding(client, "m1", input, now);
  await linkTelegram();
  expect(await notificationState(client, "m1", now)).toEqual({
    receiving: true,
    reason: null,
  });
});

test("turning off the only channel means no notifications", async () => {
  await completeOnboarding(client, "m1", input, now);
  await linkTelegram();
  await setChannelEnabled(client, "m1", "TELEGRAM", false, now);
  expect(await notificationState(client, "m1", now)).toEqual({
    receiving: false,
    reason: "no-channels",
  });
});

test("unsubscribed beats paused beats no channels", async () => {
  await linkTelegram();
  await setChannelEnabled(client, "m1", "TELEGRAM", false, now);
  await pauseSubscription(client, "m1");
  expect((await notificationState(client, "m1", now)).reason).toBe("paused");
  await markUnsubscribed();
  expect((await notificationState(client, "m1", now)).reason).toBe(
    "unsubscribed",
  );
});

test("a member who has not finished onboarding is not receiving", async () => {
  await linkTelegram();
  expect(await notificationState(client, "m1", now)).toEqual({
    receiving: false,
    reason: "not-onboarded",
  });
});

test("the owner keeps receiving without signing in again", async () => {
  await completeOnboarding(client, "m1", input, now);
  await linkTelegram();
  const muchLater = new Date(now.getTime() + 400 * 24 * 60 * 60 * 1000);
  expect(await notificationState(client, "m1", muchLater)).toEqual({
    receiving: true,
    reason: null,
  });
});

test("turning a blocked channel back on clears the reason", async () => {
  await linkTelegram();
  await client.contactChannel.update({
    where: { memberId_type: { memberId: "m1", type: "TELEGRAM" } },
    data: { enabled: false, disabledReason: "BLOCKED" },
  });
  await setChannelEnabled(client, "m1", "TELEGRAM", true, now);
  expect(
    await client.contactChannel.findUniqueOrThrow({
      where: { memberId_type: { memberId: "m1", type: "TELEGRAM" } },
    }),
  ).toMatchObject({ enabled: true, disabledReason: null });
});

test("going from no offered channel to one restarts the timers", async () => {
  await completeOnboarding(client, "m1", input, now);
  const open = await openDelivery();
  await linkTelegram();
  await setChannelEnabled(client, "m1", "TELEGRAM", false, now);
  await setChannelEnabled(client, "m1", "TELEGRAM", true, later);
  expect(
    (await client.delivery.findUniqueOrThrow({ where: { id: open.id } }))
      .reminderBaseAt,
  ).toEqual(later);
});

test("turning email on as the first channel restarts timers", async () => {
  await completeOnboarding(client, "m1", input, now);
  await addEmail(false);
  await setChannelEnabled(client, "m1", "EMAIL", true, later);
  expect((await subscriber()).readyAt).toEqual(later);
});

test("enabling a second channel does not restart timers", async () => {
  await completeOnboarding(client, "m1", input, now);
  await linkTelegram();
  await setChannelEnabled(client, "m1", "TELEGRAM", true, later);
  expect((await subscriber()).readyAt).toEqual(now);
});

test("finishing onboarding with email ticked leaves an unconfirmed address off", async () => {
  await client.contactChannel.create({
    data: {
      memberId: "m1",
      type: "EMAIL",
      address: "m1@example.com",
      enabled: false,
      disabledReason: "UNVERIFIED",
    },
  });
  await completeOnboarding(client, "m1", input, now, { email: true });
  expect(
    await client.contactChannel.findUnique({
      where: { memberId_type: { memberId: "m1", type: "EMAIL" } },
    }),
  ).toMatchObject({ enabled: false, disabledReason: "UNVERIFIED" });
});
