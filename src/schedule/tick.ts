import { randomUUID } from "node:crypto";
import type { DispatchSummary, NotificationPayload } from "~/notify/types";
import {
  enabledOfferedChannel,
  hasEnabledOfferedChannel,
} from "~/subscription/channels";
import { subscriberHold } from "~/subscription/receiving";

import {
  type Delivery,
  type Prisma,
  type PrismaClient,
  type Subscriber,
  createOrSkip,
} from "~/gosho-db";

import {
  OpenDeliveryExistsError,
  createDelivery,
  loadPickHistory,
  loadRoutesForPick,
  newReadingDedupeKey,
} from "./deliver";
import { takeLease } from "./lease";
import { type RouteForPick, pickNextReading } from "./pickNext";
import { nextReminderAt, nextSendAt } from "./rules";

const TICK_LEASE = "tick";
// Longer than a tick ever takes; a lease left by a crashed tick runs out.
const TICK_LEASE_MS = 120_000;
const NOTHING_DISPATCHED: DispatchSummary = { sent: 0, failed: 0, skipped: 0 };

export type TickSummary = {
  locked: boolean;
  newReadings: number;
  reminders: number;
  dispatch: DispatchSummary;
};

type Tx = PrismaClient;

type OpenDelivery = Delivery & { reading: { retiredAt: Date | null } };

const withReadingRetiredAt = {
  reading: { select: { retiredAt: true } },
} satisfies Prisma.DeliveryInclude;

type OpenDeliveryWithPush = OpenDelivery & { pushed: boolean };

type DueWork =
  | { kind: "new-reading"; replacing: OpenDelivery | null }
  | { kind: "push-open"; delivery: OpenDelivery }
  | { kind: "reminder"; delivery: Delivery; reminderNumber: 1 | 2 };

type Written = { kind: DueWork["kind"]; eventId: string };

function sendIsDue(subscriber: Subscriber, readyAt: Date, now: Date): boolean {
  return nextSendAt({ ...subscriber, readyAt }).getTime() <= now.getTime();
}

function dueWork(
  subscriber: Subscriber,
  open: OpenDeliveryWithPush | null,
  now: Date,
): DueWork | null {
  if (open?.reading.retiredAt)
    return sendIsDue(subscriber, open.reading.retiredAt, now)
      ? { kind: "new-reading", replacing: open }
      : null;
  if (open && !open.pushed)
    return sendIsDue(subscriber, open.sentAt, now)
      ? { kind: "push-open", delivery: open }
      : null;
  if (open) {
    const reminderAt = nextReminderAt({
      sendMinute: subscriber.sendMinute,
      reminderBaseAt: open.reminderBaseAt,
      remindersSent: open.remindersSent,
      lastReminderAt: open.lastReminderAt,
    });
    if (!reminderAt || reminderAt.getTime() > now.getTime()) return null;
    return {
      kind: "reminder",
      delivery: open,
      reminderNumber: open.remindersSent === 0 ? 1 : 2,
    };
  }
  if (!subscriber.readyAt) return null;
  return sendIsDue(subscriber, subscriber.readyAt, now)
    ? { kind: "new-reading", replacing: null }
    : null;
}

async function pushedDeliveryIds(
  client: Pick<PrismaClient, "notificationEvent">,
  deliveryIds: string[],
): Promise<Set<string>> {
  const keys = new Map(deliveryIds.map((id) => [newReadingDedupeKey(id), id]));
  const events = await client.notificationEvent.findMany({
    where: { dedupeKey: { in: [...keys.keys()] } },
    select: { dedupeKey: true },
  });
  return new Set(events.map((event) => keys.get(event.dedupeKey)!));
}

async function withPush(
  client: Pick<PrismaClient, "notificationEvent">,
  deliveries: OpenDelivery[],
): Promise<OpenDeliveryWithPush[]> {
  const pushed = await pushedDeliveryIds(
    client,
    deliveries.map((delivery) => delivery.id),
  );
  return deliveries.map((delivery) => ({
    ...delivery,
    pushed: pushed.has(delivery.id) || delivery.remindersSent > 0,
  }));
}

async function findDueMembers(
  client: PrismaClient,
  now: Date,
): Promise<{ memberIds: string[] }> {
  const channelOwners = await client.contactChannel.findMany({
    where: enabledOfferedChannel,
    distinct: ["memberId"],
    select: { memberId: true },
  });
  const subscribers = await client.subscriber.findMany({
    where: { memberId: { in: channelOwners.map((owner) => owner.memberId) } },
  });
  const receiving = subscribers.filter(
    (subscriber) => subscriberHold(subscriber, now) === null,
  );
  const openDeliveries = await client.delivery.findMany({
    where: {
      outcome: "OPEN",
      memberId: { in: receiving.map((subscriber) => subscriber.memberId) },
    },
    include: withReadingRetiredAt,
  });
  const openByMember = new Map(
    (await withPush(client, openDeliveries)).map((d) => [d.memberId, d]),
  );
  return {
    memberIds: receiving
      .filter((subscriber) =>
        dueWork(subscriber, openByMember.get(subscriber.memberId) ?? null, now),
      )
      .map((subscriber) => subscriber.memberId),
  };
}

async function sendReminder(
  tx: Tx,
  memberId: string,
  work: Extract<DueWork, { kind: "reminder" }>,
  now: Date,
): Promise<string | null> {
  const { delivery, reminderNumber } = work;
  const claimed = await tx.delivery.updateMany({
    where: {
      id: delivery.id,
      outcome: "OPEN",
      remindersSent: delivery.remindersSent,
    },
    data: { remindersSent: reminderNumber, lastReminderAt: now },
  });
  if (claimed.count === 0) return null;

  const eventId = randomUUID();
  const payload: NotificationPayload = {
    kind: "REMINDER",
    deliveryId: delivery.id,
    reminderNumber,
  };
  // The claim above already counted this reminder. If this write fails the
  // reminder is skipped, never sent twice.
  const created = await createOrSkip(() =>
    tx.notificationEvent.create({
      data: {
        id: eventId,
        memberId,
        type: "REMINDER",
        dedupeKey: `reminder:${delivery.id}:${reminderNumber}`,
        payload,
        createdAt: now,
      },
      select: { id: true },
    }),
  );
  return created ? eventId : null;
}

async function pushOpenReading(
  tx: Tx,
  memberId: string,
  delivery: Delivery,
  now: Date,
): Promise<string | null> {
  const claimed = await tx.delivery.updateMany({
    where: { id: delivery.id, outcome: "OPEN" },
    data: { reminderBaseAt: now },
  });
  if (claimed.count === 0) return null;

  const eventId = randomUUID();
  const payload: NotificationPayload = {
    kind: "NEW_READING",
    deliveryId: delivery.id,
    routeChangedFrom: null,
  };
  const created = await createOrSkip(() =>
    tx.notificationEvent.create({
      data: {
        id: eventId,
        memberId,
        type: "NEW_READING",
        dedupeKey: newReadingDedupeKey(delivery.id),
        payload,
        createdAt: now,
      },
      select: { id: true },
    }),
  );
  if (!created) return null;
  await tx.subscriber.update({
    where: { memberId },
    data: { lastSentAt: now },
  });
  return eventId;
}

async function closeRetiredReading(
  tx: Tx,
  delivery: Delivery,
  now: Date,
): Promise<boolean> {
  const { count } = await tx.delivery.updateMany({
    where: { id: delivery.id, outcome: "OPEN" },
    data: { outcome: "SWAPPED", closedAt: now },
  });
  if (count === 0) return false;
  await tx.subscriber.update({
    where: { memberId: delivery.memberId },
    data: { readyAt: now },
  });
  return true;
}

async function sendNextReading(
  tx: Tx,
  subscriber: Subscriber,
  routes: RouteForPick[],
  now: Date,
): Promise<string | null> {
  const { memberId, currentRouteId } = subscriber;
  const pick = pickNextReading({
    routes,
    currentRouteId,
    ...(await loadPickHistory(tx, memberId)),
  });
  if (!pick) return null;

  try {
    const { eventId } = await createDelivery(tx, {
      memberId,
      routeId: pick.routeId,
      readingId: pick.readingId,
      routeChangedFrom: pick.routeChanged ? currentRouteId : null,
      now,
    });
    return eventId;
  } catch (error) {
    if (error instanceof OpenDeliveryExistsError) return null;
    throw error;
  }
}

async function writeDueWork(
  tx: Tx,
  memberId: string,
  routes: RouteForPick[],
  now: Date,
): Promise<Written | null> {
  const subscriber = await tx.subscriber.findUnique({ where: { memberId } });
  if (
    !subscriber ||
    subscriberHold(subscriber, now) !== null ||
    !(await hasEnabledOfferedChannel(tx, memberId))
  )
    return null;
  const open = await tx.delivery.findFirst({
    where: { memberId, outcome: "OPEN" },
    include: withReadingRetiredAt,
  });
  const [openWithPush] = open ? await withPush(tx, [open]) : [null];
  const work = dueWork(subscriber, openWithPush ?? null, now);
  if (!work) return null;
  if (
    work.kind === "new-reading" &&
    work.replacing &&
    !(await closeRetiredReading(tx, work.replacing, now))
  )
    return null;

  const eventId =
    work.kind === "reminder"
      ? await sendReminder(tx, memberId, work, now)
      : work.kind === "push-open"
        ? await pushOpenReading(tx, memberId, work.delivery, now)
        : await sendNextReading(tx, subscriber, routes, now);
  return eventId ? { kind: work.kind, eventId } : null;
}

export async function runTick(deps: {
  client: PrismaClient;
  now: Date;
  dispatch: (eventIds: string[]) => Promise<DispatchSummary>;
}): Promise<TickSummary> {
  const { client, now, dispatch } = deps;
  const { memberIds } = await findDueMembers(client, now);

  // One tick at a time. Each write below is a conditional claim (an update
  // that only matches the state it expects, or a create that loses to a
  // unique key), so even two ticks at once could not send a reading twice;
  // the lease just keeps them from racing.
  const lease = await takeLease(client, TICK_LEASE, now, TICK_LEASE_MS);
  if (!lease)
    return {
      locked: false,
      newReadings: 0,
      reminders: 0,
      dispatch: NOTHING_DISPATCHED,
    };

  let written: Written[];
  try {
    const routes = memberIds.length > 0 ? await loadRoutesForPick(client) : [];
    written = [];
    for (const memberId of memberIds) {
      const result = await writeDueWork(client, memberId, routes, now);
      if (result) written.push(result);
    }
  } finally {
    await lease.release();
  }

  return {
    locked: true,
    newReadings: written.filter((w) => w.kind !== "reminder").length,
    reminders: written.filter((w) => w.kind === "reminder").length,
    dispatch: await dispatch(written.map((w) => w.eventId)),
  };
}
