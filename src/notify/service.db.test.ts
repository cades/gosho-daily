import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { verifyAction } from "~/actions/links";
import { completeReading } from "~/progress/complete";
import { createDelivery } from "~/schedule/deliver";

import {
  type ChannelType,
  type NotificationEvent,
  type PrismaClient,
  type Subscriber,
  inSequence,
} from "~/gosho-db";
import { importBadges, sampleBadges } from "~/gosho-db/badges";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { buildMessageContext } from "./context";
import {
  ABANDONED_REASON,
  MAX_ATTEMPTS,
  SENDING_TIMEOUT_MS,
  dispatchEvents,
  retryBacklog,
} from "./service";
import { ctx } from "./testing";
import type { Channel, MessageContext, SendResult } from "./types";

let database: TestDatabase;
let client: PrismaClient;

const t = (s: string) => new Date(s);
const NOW = t("2026-11-16T12:00:00+08:00");
const HOUR = 3_600_000;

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

function fakeChannel(type: ChannelType, result: SendResult | SendResult[]) {
  const calls: { address: string; message: MessageContext }[] = [];
  const results = Array.isArray(result) ? [...result] : null;
  const channel: Channel & { calls: typeof calls } = {
    type,
    calls,
    async send(address, message) {
      calls.push({ address, message });
      return results
        ? (results.shift() ?? results.at(-1)!)
        : (result as SendResult);
    },
  };
  return channel;
}

const sent: SendResult = { ok: true, providerMessageId: "msg-1" };
const transient: SendResult = {
  ok: false,
  permanent: false,
  reason: "timeout",
};

const APP_ORIGIN = "https://gosho.example";
const ACTION_SECRET = "a".repeat(40);
const CONTEXT_DEPS = {
  appOrigin: APP_ORIGIN,
  actionSecret: ACTION_SECRET,
  now: NOW,
};

const deps = (channels: Partial<Record<ChannelType, Channel>>) => ({
  client,
  now: NOW,
  channels,
  buildContext: async () => ctx(),
});

const liveDeps = (channels: Partial<Record<ChannelType, Channel>>) => ({
  ...deps(channels),
  buildContext: (event: NotificationEvent) =>
    buildMessageContext(client, event, CONTEXT_DEPS),
});

async function member(memberId: string, types: ChannelType[] = ["TELEGRAM"]) {
  for (const type of types)
    await client.contactChannel.create({
      data: { memberId, type, address: `${type}-${memberId}`, enabled: true },
    });
}

async function subscribe(
  memberId: string,
  since = NOW,
  overrides: Partial<Pick<Subscriber, "status">> = {},
) {
  await client.subscriber.upsert({
    where: { memberId },
    create: {
      memberId,
      onboardedAt: since,
      lastVerifiedAt: since,
      ...overrides,
    },
    update: {},
  });
}

async function newReadingEvent(
  memberId = "m1",
  createdAt = NOW,
  routeChangedFrom: string | null = null,
) {
  await subscribe(memberId, createdAt);
  return inSequence(client, async (tx) => {
    await tx.delivery.deleteMany({ where: { memberId } });
    const { eventId } = await createDelivery(tx, {
      memberId,
      routeId: "sample",
      readingId: "901@9-1-1",
      routeChangedFrom,
      now: createdAt,
    });
    return eventId;
  });
}

async function badgeEvent(memberId: string, badgeIds: string[]) {
  const event = await client.notificationEvent.create({
    data: {
      memberId,
      type: "BADGE",
      dedupeKey: `badge:${memberId}:${badgeIds.join(",")}`,
      payload: { kind: "BADGE", badgeIds },
      createdAt: NOW,
    },
    select: { id: true },
  });
  return event.id;
}

const deliveries = () =>
  client.notificationDelivery.findMany({ orderBy: { channelType: "asc" } });

test("one event goes to every enabled channel once", async () => {
  await member("m1", ["TELEGRAM", "EMAIL"]);
  const telegram = fakeChannel("TELEGRAM", sent);
  const email = fakeChannel("EMAIL", sent);
  const eventId = await newReadingEvent();
  const channels = { TELEGRAM: telegram, EMAIL: email };

  const first = await dispatchEvents(deps(channels), [eventId]);
  const second = await dispatchEvents(deps(channels), [eventId]);

  expect(first).toEqual({ sent: 2, failed: 0, skipped: 0 });
  expect(second).toEqual({ sent: 0, failed: 0, skipped: 2 });
  expect(telegram.calls).toHaveLength(1);
  expect(email.calls).toHaveLength(1);
  expect(telegram.calls[0]!.address).toBe("TELEGRAM-m1");
  expect(
    await client.notificationDelivery.count({ where: { status: "SENT" } }),
  ).toBe(2);
});

test("no event ids is a no-op", async () => {
  expect(await dispatchEvents(deps({}), [])).toEqual({
    sent: 0,
    failed: 0,
    skipped: 0,
  });
});

test("disabled channels are not sent to", async () => {
  await member("m1");
  await client.contactChannel.updateMany({ data: { enabled: false } });
  const telegram = fakeChannel("TELEGRAM", sent);
  await dispatchEvents(deps({ TELEGRAM: telegram }), [await newReadingEvent()]);
  expect(telegram.calls).toHaveLength(0);
  expect(await deliveries()).toHaveLength(0);
});

test("channels missing from the registry are skipped without a record", async () => {
  await member("m1", ["TELEGRAM", "EMAIL"]);
  const telegram = fakeChannel("TELEGRAM", sent);
  await dispatchEvents(deps({ TELEGRAM: telegram }), [await newReadingEvent()]);
  const rows = await deliveries();
  expect(rows.map((row) => row.channelType)).toEqual(["TELEGRAM"]);
});

test("a permanent failure disables the channel and is never retried", async () => {
  await member("m1");
  const telegram = fakeChannel("TELEGRAM", {
    ok: false,
    permanent: true,
    reason: "bot was blocked",
    disableChannel: "BLOCKED",
  });
  const eventId = await newReadingEvent();
  expect(await dispatchEvents(deps({ TELEGRAM: telegram }), [eventId])).toEqual(
    {
      sent: 0,
      failed: 1,
      skipped: 0,
    },
  );
  const channel = await client.contactChannel.findFirstOrThrow();
  expect(channel).toMatchObject({ enabled: false, disabledReason: "BLOCKED" });
  expect(await deliveries()).toMatchObject([
    { status: "FAILED", permanent: true, error: "bot was blocked" },
  ]);

  await client.contactChannel.updateMany({ data: { enabled: true } });
  await retryBacklog(deps({ TELEGRAM: telegram }));
  expect(telegram.calls).toHaveLength(1);
});

test("retryable failures are retried up to three attempts", async () => {
  await member("m1");
  const telegram = fakeChannel("TELEGRAM", transient);
  const eventId = await newReadingEvent();
  const d = deps({ TELEGRAM: telegram });

  await dispatchEvents(d, [eventId]);
  expect((await deliveries())[0]).toMatchObject({
    status: "FAILED",
    attempts: 1,
    permanent: false,
  });
  expect(await retryBacklog(d)).toEqual({
    sent: 0,
    failed: 1,
    skipped: 0,
  });
  expect(await retryBacklog(d)).toEqual({
    sent: 0,
    failed: 1,
    skipped: 0,
  });
  expect((await deliveries())[0]).toMatchObject({
    status: "FAILED",
    attempts: 3,
  });
  expect(await retryBacklog(d)).toEqual({
    sent: 0,
    failed: 0,
    skipped: 0,
  });
  expect(telegram.calls).toHaveLength(3);
});

test("a retry that succeeds marks the delivery sent", async () => {
  await member("m1");
  const telegram = fakeChannel("TELEGRAM", [transient, sent]);
  const eventId = await newReadingEvent();
  const d = deps({ TELEGRAM: telegram });
  await dispatchEvents(d, [eventId]);
  expect(await retryBacklog(d)).toEqual({
    sent: 1,
    failed: 0,
    skipped: 0,
  });
  expect((await deliveries())[0]).toMatchObject({
    status: "SENT",
    attempts: 2,
    providerMessageId: "msg-1",
  });
});

test("a retry skips channels that are disabled or left the registry", async () => {
  await member("m1");
  const telegram = fakeChannel("TELEGRAM", transient);
  const eventId = await newReadingEvent();
  await dispatchEvents(deps({ TELEGRAM: telegram }), [eventId]);

  await retryBacklog(deps({}));
  await client.contactChannel.updateMany({ data: { enabled: false } });
  await retryBacklog(deps({ TELEGRAM: telegram }));
  expect(telegram.calls).toHaveLength(1);
});

test("concurrent retries resend a failed delivery once", async () => {
  await member("m1");
  const failing = fakeChannel("TELEGRAM", transient);
  const eventId = await newReadingEvent();
  await dispatchEvents(deps({ TELEGRAM: failing }), [eventId]);

  const telegram = fakeChannel("TELEGRAM", sent);
  await Promise.all([
    retryBacklog(deps({ TELEGRAM: telegram })),
    retryBacklog(deps({ TELEGRAM: telegram })),
  ]);
  expect(telegram.calls).toHaveLength(1);
});

const PAST_TIMEOUT = new Date(NOW.getTime() - SENDING_TIMEOUT_MS - 1);

async function leftSending(
  eventId: string,
  overrides: { attempts?: number; updatedAt?: Date } = {},
) {
  await client.notificationDelivery.create({
    data: {
      eventId,
      channelType: "TELEGRAM",
      channelAddress: "TELEGRAM-m1",
      status: "SENDING",
      updatedAt: PAST_TIMEOUT,
      ...overrides,
    },
  });
}

const blocked: SendResult = {
  ok: false,
  permanent: true,
  reason: "bot was blocked",
  disableChannel: "BLOCKED",
};

test("a send left in SENDING past the timeout is retried", async () => {
  await member("m1");
  await leftSending(await newReadingEvent());
  const telegram = fakeChannel("TELEGRAM", sent);

  expect(await retryBacklog(deps({ TELEGRAM: telegram }))).toEqual({
    sent: 1,
    failed: 0,
    skipped: 0,
  });
  expect(telegram.calls).toHaveLength(1);
  expect((await deliveries())[0]).toMatchObject({
    status: "SENT",
    attempts: 2,
  });
});

test("a send still within the timeout is left to its sender", async () => {
  await member("m1");
  await leftSending(await newReadingEvent(), {
    updatedAt: new Date(PAST_TIMEOUT.getTime() + 60_000),
  });
  const telegram = fakeChannel("TELEGRAM", sent);

  await retryBacklog(deps({ TELEGRAM: telegram }));
  expect(telegram.calls).toHaveLength(0);
  expect((await deliveries())[0]).toMatchObject({ status: "SENDING" });
});

test("a send left in SENDING on its last attempt fails without a retry", async () => {
  await member("m1");
  await leftSending(await newReadingEvent(), { attempts: MAX_ATTEMPTS });
  const telegram = fakeChannel("TELEGRAM", sent);
  const d = deps({ TELEGRAM: telegram });

  expect(await retryBacklog(d)).toEqual({ sent: 0, failed: 1, skipped: 0 });
  expect(await retryBacklog(d)).toEqual({ sent: 0, failed: 0, skipped: 0 });
  expect(telegram.calls).toHaveLength(0);
  expect(await deliveries()).toMatchObject([
    {
      status: "FAILED",
      attempts: MAX_ATTEMPTS,
      permanent: false,
      error: ABANDONED_REASON,
    },
  ]);
});

test("a last attempt still within the timeout is left to its sender", async () => {
  await member("m1");
  await leftSending(await newReadingEvent(), {
    attempts: MAX_ATTEMPTS,
    updatedAt: new Date(PAST_TIMEOUT.getTime() + 60_000),
  });

  await retryBacklog(deps({ TELEGRAM: fakeChannel("TELEGRAM", sent) }));
  expect((await deliveries())[0]).toMatchObject({ status: "SENDING" });
});

test("concurrent retries resend a send left in SENDING once", async () => {
  await member("m1");
  await leftSending(await newReadingEvent());
  const telegram = fakeChannel("TELEGRAM", sent);

  await Promise.all([
    retryBacklog(deps({ TELEGRAM: telegram })),
    retryBacklog(deps({ TELEGRAM: telegram })),
  ]);
  expect(telegram.calls).toHaveLength(1);
});

test("a send that outlives the timeout does not overwrite the retry", async () => {
  await member("m1");
  const eventId = await newReadingEvent();
  let started!: () => void;
  let finish!: (result: SendResult) => void;
  const sending = new Promise<void>((resolve) => (started = resolve));
  const slow: Channel = {
    type: "TELEGRAM",
    send: () => {
      started();
      return new Promise((resolve) => (finish = resolve));
    },
  };

  const slowDispatch = dispatchEvents(deps({ TELEGRAM: slow }), [eventId]);
  await sending;
  await client.notificationDelivery.updateMany({
    data: { updatedAt: PAST_TIMEOUT },
  });
  await retryBacklog(deps({ TELEGRAM: fakeChannel("TELEGRAM", sent) }));
  finish(blocked);

  expect(await slowDispatch).toEqual({ sent: 0, failed: 0, skipped: 1 });
  expect((await deliveries())[0]).toMatchObject({
    status: "SENT",
    attempts: 2,
    providerMessageId: "msg-1",
  });
  expect(await client.contactChannel.findFirstOrThrow()).toMatchObject({
    enabled: true,
  });
});

async function relinkTelegram(memberId: string, address: string) {
  await client.contactChannel.update({
    where: { memberId_type: { memberId, type: "TELEGRAM" } },
    data: { address },
  });
}

test("a block reported for the old chat leaves a relinked channel on", async () => {
  await member("m1");
  const eventId = await newReadingEvent();
  const relinkedMidSend: Channel = {
    type: "TELEGRAM",
    send: async () => {
      await relinkTelegram("m1", "TELEGRAM-m1-new");
      return blocked;
    },
  };

  await dispatchEvents(deps({ TELEGRAM: relinkedMidSend }), [eventId]);
  expect(await client.contactChannel.findFirstOrThrow()).toMatchObject({
    address: "TELEGRAM-m1-new",
    enabled: true,
    disabledReason: null,
  });
  expect((await deliveries())[0]).toMatchObject({
    status: "FAILED",
    permanent: true,
    channelAddress: "TELEGRAM-m1",
  });
});

test("a retry goes to the channel's current address and records it", async () => {
  await member("m1");
  const eventId = await newReadingEvent();
  await dispatchEvents(deps({ TELEGRAM: fakeChannel("TELEGRAM", transient) }), [
    eventId,
  ]);
  await relinkTelegram("m1", "TELEGRAM-m1-new");
  const telegram = fakeChannel("TELEGRAM", blocked);

  await retryBacklog(deps({ TELEGRAM: telegram }));
  expect(telegram.calls.map((call) => call.address)).toEqual([
    "TELEGRAM-m1-new",
  ]);
  expect((await deliveries())[0]).toMatchObject({
    channelAddress: "TELEGRAM-m1-new",
  });
  expect(await client.contactChannel.findFirstOrThrow()).toMatchObject({
    enabled: false,
    disabledReason: "BLOCKED",
  });
});

test("an event that never got dispatched is sent by the backlog run", async () => {
  await member("m1");
  const telegram = fakeChannel("TELEGRAM", sent);
  await newReadingEvent();
  expect(await retryBacklog(deps({ TELEGRAM: telegram }))).toEqual({
    sent: 1,
    failed: 0,
    skipped: 0,
  });
  expect(await retryBacklog(deps({ TELEGRAM: telegram }))).toEqual({
    sent: 0,
    failed: 0,
    skipped: 0,
  });
  expect(telegram.calls).toHaveLength(1);
});

test("the backlog only looks 24 hours back", async () => {
  await member("m1");
  await member("m2");
  const telegram = fakeChannel("TELEGRAM", sent);
  await newReadingEvent("m1", new Date(NOW.getTime() - 24 * HOUR));
  await newReadingEvent("m2", new Date(NOW.getTime() - 24 * HOUR - 1));
  await retryBacklog(deps({ TELEGRAM: telegram }));
  expect(telegram.calls.map((call) => call.address)).toEqual(["TELEGRAM-m1"]);
});

const ineligibleMembers: [string, () => Promise<unknown>][] = [
  [
    "paused",
    () =>
      client.subscriber.update({
        where: { memberId: "m1" },
        data: { status: "PAUSED" },
      }),
  ],
  [
    "unsubscribed",
    () =>
      client.subscriber.update({
        where: { memberId: "m1" },
        data: { status: "UNSUBSCRIBED" },
      }),
  ],
  [
    "not onboarded",
    () =>
      client.subscriber.update({
        where: { memberId: "m1" },
        data: { onboardedAt: null },
      }),
  ],
];

test.each(ineligibleMembers)(
  "nothing is sent to a member who is %s",
  async (_name, makeIneligible) => {
    await member("m1");
    const telegram = fakeChannel("TELEGRAM", sent);
    const eventId = await newReadingEvent();
    await makeIneligible();

    expect(
      await dispatchEvents(deps({ TELEGRAM: telegram }), [eventId]),
    ).toEqual({ sent: 0, failed: 0, skipped: 1 });
    expect(await retryBacklog(deps({ TELEGRAM: telegram }))).toEqual({
      sent: 0,
      failed: 0,
      skipped: 0,
    });
    expect(telegram.calls).toHaveLength(0);
    expect(await deliveries()).toHaveLength(0);
  },
);

test.each(ineligibleMembers)(
  "a failed send is not retried once the member is %s",
  async (_name, makeIneligible) => {
    await member("m1");
    const eventId = await newReadingEvent();
    await dispatchEvents(
      deps({ TELEGRAM: fakeChannel("TELEGRAM", transient) }),
      [eventId],
    );
    await makeIneligible();

    const telegram = fakeChannel("TELEGRAM", sent);
    await retryBacklog(deps({ TELEGRAM: telegram }));
    expect(telegram.calls).toHaveLength(0);
  },
);

test.each(["COMPLETED", "SWAPPED"] as const)(
  "a reminder for a %s delivery is not sent",
  async (outcome) => {
    await member("m1");
    await newReadingEvent();
    const delivery = await client.delivery.findFirstOrThrow({
      where: { memberId: "m1" },
    });
    const reminder = await client.notificationEvent.create({
      data: {
        memberId: "m1",
        type: "REMINDER",
        dedupeKey: `reminder:${delivery.id}:1`,
        createdAt: NOW,
        payload: {
          kind: "REMINDER",
          deliveryId: delivery.id,
          reminderNumber: 1,
        },
      },
    });
    await client.delivery.update({
      where: { id: delivery.id },
      data: { outcome, closedAt: NOW },
    });
    const telegram = fakeChannel("TELEGRAM", sent);

    expect(
      await dispatchEvents(deps({ TELEGRAM: telegram }), [reminder.id]),
    ).toEqual({ sent: 0, failed: 0, skipped: 1 });
    await retryBacklog(deps({ TELEGRAM: telegram }));
    expect(telegram.calls).toHaveLength(0);
  },
);

test("sends for a reading retired since are not retried", async () => {
  await member("m1");
  const newReading = await newReadingEvent();
  await dispatchEvents(deps({ TELEGRAM: fakeChannel("TELEGRAM", transient) }), [
    newReading,
  ]);
  const delivery = await client.delivery.findFirstOrThrow({
    where: { memberId: "m1" },
  });
  const reminder = await client.notificationEvent.create({
    data: {
      memberId: "m1",
      type: "REMINDER",
      dedupeKey: `reminder:${delivery.id}:1`,
      createdAt: NOW,
      payload: { kind: "REMINDER", deliveryId: delivery.id, reminderNumber: 1 },
    },
  });
  await leftSending(reminder.id);
  await client.reading.update({
    where: { id: delivery.readingId },
    data: { retiredAt: NOW },
  });
  const telegram = fakeChannel("TELEGRAM", sent);

  expect(await retryBacklog(deps({ TELEGRAM: telegram }))).toEqual({
    sent: 0,
    failed: 0,
    skipped: 0,
  });
  expect(telegram.calls).toHaveLength(0);
});

test("an event skipped for a paused member goes out after they resume", async () => {
  await member("m1");
  const telegram = fakeChannel("TELEGRAM", sent);
  await newReadingEvent();
  await client.subscriber.update({
    where: { memberId: "m1" },
    data: { status: "PAUSED" },
  });
  await retryBacklog(deps({ TELEGRAM: telegram }));
  await client.subscriber.update({
    where: { memberId: "m1" },
    data: { status: "ACTIVE" },
  });
  await retryBacklog(deps({ TELEGRAM: telegram }));
  expect(telegram.calls).toHaveLength(1);
});

test("a badge event reaches an active member who has no open reading", async () => {
  await member("m1");
  await subscribe("m1");
  await importBadges(client, sampleBadges());
  const telegram = fakeChannel("TELEGRAM", sent);
  const eventId = await badgeEvent("m1", ["first-reading"]);

  expect(
    await dispatchEvents(liveDeps({ TELEGRAM: telegram }), [eventId]),
  ).toEqual({ sent: 1, failed: 0, skipped: 0 });
  expect(await client.delivery.count()).toBe(0);
  expect(telegram.calls[0]!.message.kind).toBe("BADGE");
});

test("a badge event is skipped for a paused member and for someone without a subscriber", async () => {
  await member("m1");
  await member("m2");
  await subscribe("m1", NOW, { status: "PAUSED" });
  const telegram = fakeChannel("TELEGRAM", sent);
  const eventIds = [
    await badgeEvent("m1", ["first-reading"]),
    await badgeEvent("m2", ["first-reading"]),
  ];

  expect(await dispatchEvents(deps({ TELEGRAM: telegram }), eventIds)).toEqual({
    sent: 0,
    failed: 0,
    skipped: 2,
  });
  expect(telegram.calls).toHaveLength(0);
});

test("badges are marked announced once the badge message is sent", async () => {
  await member("m1");
  await subscribe("m1");
  await importBadges(client, sampleBadges());
  const { badgeEventId } = await completeReading(
    client,
    "m1",
    "901@9-1-1",
    NOW,
  );
  const announced = async () =>
    (await client.badgeAward.findMany({ where: { memberId: "m1" } })).map(
      (award) => award.announcedAt,
    );

  await dispatchEvents(deps({ TELEGRAM: fakeChannel("TELEGRAM", transient) }), [
    badgeEventId!,
  ]);
  expect(await announced()).toEqual([null, null]);

  const telegram = fakeChannel("TELEGRAM", sent);
  expect(await retryBacklog(liveDeps({ TELEGRAM: telegram }))).toEqual({
    sent: 1,
    failed: 0,
    skipped: 0,
  });
  expect(telegram.calls[0]!.message.kind).toBe("BADGE");
  expect(await announced()).not.toContain(null);
});

test("a channel that throws is recorded as a retryable failure", async () => {
  await member("m1");
  const channel: Channel = {
    type: "TELEGRAM",
    send: async () => {
      throw new Error("socket hang up");
    },
  };
  const summary = await dispatchEvents(deps({ TELEGRAM: channel }), [
    await newReadingEvent(),
  ]);
  expect(summary.failed).toBe(1);
  expect((await deliveries())[0]).toMatchObject({
    status: "FAILED",
    permanent: false,
    error: "socket hang up",
  });
});

test("buildMessageContext covers the letter facts and route change", async () => {
  await member("m1");
  const eventId = await newReadingEvent("m1", NOW, "sample-2");
  const event = await client.notificationEvent.findUniqueOrThrow({
    where: { id: eventId },
  });
  const context = await buildMessageContext(client, event, CONTEXT_DEPS);

  expect(context).toMatchObject({
    kind: "NEW_READING",
    gosho: {
      title: "測試篇一",
      recipient: "測試對象",
      writtenText: "測試年一月",
      age: "測試歲",
    },
    reading: { seq: 1, total: 1, minutes: { vernacular: 2, both: 2 } },
    routeChange: { from: "測試路線二", to: "測試路線" },
    links: {
      read: "https://gosho.example/r/901/9-1-1",
      readInTelegram: "https://gosho.example/telegram?to=%2Fr%2F901%2F9-1-1",
    },
  });
});

test("buildMessageContext estimates minutes from the delivered paragraphs the way the reading page does and omits extras on reminders", async () => {
  await member("m2");
  await client.paragraph.update({
    where: { id: "9-3-1" },
    data: { classical: "原".repeat(200), vernacular: "字".repeat(1700) },
  });
  await client.paragraph.update({
    where: { id: "9-3-2" },
    data: { classical: "文".repeat(100), vernacular: "字".repeat(1600) },
  });
  await client.subscriber.create({
    data: { memberId: "m2", onboardedAt: NOW, lastVerifiedAt: NOW },
  });
  const delivery = await inSequence(client, async (tx) =>
    createDelivery(tx, {
      memberId: "m2",
      routeId: "sample-2",
      readingId: "902@9-3-1",
      routeChangedFrom: "sample",
      now: NOW,
    }),
  );
  const reminder = await client.notificationEvent.create({
    data: {
      memberId: "m2",
      type: "REMINDER",
      dedupeKey: "r1",
      payload: {
        kind: "REMINDER",
        deliveryId: delivery.deliveryId,
        reminderNumber: 2,
      },
    },
  });
  const context = await buildMessageContext(client, reminder, CONTEXT_DEPS);
  expect(context).toMatchObject({
    kind: "REMINDER",
    reminderNumber: 2,
    gosho: { title: "測試篇二", recipient: "", age: "" },
    reading: { seq: 2, total: 2, minutes: { vernacular: 18, both: 19 } },
    routeChange: null,
  });
});

test("buildMessageContext describes badges with live numbers", async () => {
  await importBadges(client, sampleBadges());
  const event = await client.notificationEvent.findUniqueOrThrow({
    where: { id: await badgeEvent("m1", ["long-902", "first-reading"]) },
  });
  expect(await buildMessageContext(client, event, CONTEXT_DEPS)).toEqual({
    kind: "BADGE",
    badges: [
      { title: "第一步", description: "讀完第一段" },
      { title: "測試篇二", description: "讀完〈測試篇二〉全部 2 段" },
    ],
    links: {
      badges: "https://gosho.example/badges",
      badgesInTelegram: "https://gosho.example/telegram?to=%2Fbadges",
    },
    emailLinks: expect.objectContaining({
      settings: "https://gosho.example/settings/notifications",
    }),
  });
});

test("buildMessageContext signs a link that stops email for the member", async () => {
  await member("m1");
  const event = await client.notificationEvent.findUniqueOrThrow({
    where: { id: await newReadingEvent("m1") },
  });
  const { emailLinks } = await buildMessageContext(client, event, CONTEXT_DEPS);

  expect(emailLinks.settings).toBe("https://gosho.example/settings/notifications");
  expect(emailLinks.stopEmailOneClick).toBe(
    `${emailLinks.stopEmail}/one-click`,
  );
  const token = emailLinks.stopEmail.replace("https://gosho.example/a/", "");
  expect(await verifyAction(token, ACTION_SECRET, NOW)).toEqual({
    memberId: "m1",
    action: "stop-email",
  });
});
