import { subscriberHold } from "~/subscription/receiving";

import type {
  ChannelType,
  ContactChannel,
  NotificationDelivery,
  NotificationEvent,
  PrismaClient,
} from "~/gosho-db";

import type {
  Channel,
  DispatchSummary,
  MessageContext,
  NotificationPayload,
  SendResult,
} from "./types";

export const MAX_ATTEMPTS = 3;
export const BACKLOG_WINDOW_MS = 24 * 60 * 60 * 1000;
// Longer than any send can take: two Telegram requests at Node's default
// 300 s header and body timeouts, plus the 30 s inline 429 wait.
export const SENDING_TIMEOUT_MS = 30 * 60 * 1000;
export const ABANDONED_REASON = "no result within the sending timeout";

export type DispatchDeps = {
  client: PrismaClient;
  now: Date;
  channels: Partial<Record<ChannelType, Channel>>;
  buildContext: (event: NotificationEvent) => Promise<MessageContext>;
};

type Outcome = "sent" | "failed" | "skipped";

const UNIQUE_VIOLATION = "P2002";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === UNIQUE_VIOLATION
  );
}

function summarize(outcomes: Outcome[]): DispatchSummary {
  const count = (outcome: Outcome) =>
    outcomes.filter((value) => value === outcome).length;
  return {
    sent: count("sent"),
    failed: count("failed"),
    skipped: count("skipped"),
  };
}

async function attemptSend(
  deps: DispatchDeps,
  event: NotificationEvent,
  channel: Channel,
  address: string,
): Promise<SendResult> {
  try {
    return await channel.send(address, await deps.buildContext(event));
  } catch (error) {
    return {
      ok: false,
      permanent: false,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

type Attempt = { id: string; attempts: number; address: string };

async function recordResult(
  client: PrismaClient,
  attempt: Attempt,
  event: NotificationEvent,
  channelType: ChannelType,
  result: SendResult,
): Promise<Outcome> {
  const stillOurs = {
    id: attempt.id,
    status: "SENDING",
    attempts: attempt.attempts,
  } as const;
  if (result.ok) {
    const { count } = await client.notificationDelivery.updateMany({
      where: stillOurs,
      data: {
        status: "SENT",
        providerMessageId: result.providerMessageId,
        error: null,
      },
    });
    return count === 0 ? "skipped" : "sent";
  }
  const { count } = await client.notificationDelivery.updateMany({
    where: stillOurs,
    data: {
      status: "FAILED",
      error: result.reason,
      permanent: result.permanent,
    },
  });
  if (count === 0) return "skipped";
  if (result.disableChannel)
    await client.contactChannel.updateMany({
      where: {
        memberId: event.memberId,
        type: channelType,
        address: attempt.address,
      },
      data: { enabled: false, disabledReason: result.disableChannel },
    });
  return "failed";
}

async function announceBadges(
  client: PrismaClient,
  event: NotificationEvent,
): Promise<void> {
  const payload = event.payload as NotificationPayload;
  if (payload.kind !== "BADGE") return;
  await client.badgeAward.updateMany({
    where: {
      memberId: event.memberId,
      badgeId: { in: payload.badgeIds },
      announcedAt: null,
    },
    data: { announcedAt: new Date() },
  });
}

async function sendFirstTime(
  deps: DispatchDeps,
  event: NotificationEvent,
  channel: Channel,
  contact: ContactChannel,
): Promise<Outcome> {
  let deliveryId: string;
  try {
    const created = await deps.client.notificationDelivery.create({
      data: {
        eventId: event.id,
        channelType: contact.type,
        channelAddress: contact.address,
        status: "SENDING",
      },
      select: { id: true },
    });
    deliveryId = created.id;
  } catch (error) {
    if (isUniqueViolation(error)) return "skipped";
    throw error;
  }
  const result = await attemptSend(deps, event, channel, contact.address);
  return recordResult(
    deps.client,
    { id: deliveryId, attempts: 1, address: contact.address },
    event,
    contact.type,
    result,
  );
}

function sendingSince(now: Date): Date {
  return new Date(now.getTime() - SENDING_TIMEOUT_MS);
}

function isStaleSending(row: NotificationDelivery, now: Date): boolean {
  return row.status === "SENDING" && row.updatedAt < sendingSince(now);
}

function isRetryable(row: NotificationDelivery, now: Date): boolean {
  if (row.permanent || row.attempts >= MAX_ATTEMPTS) return false;
  return row.status === "FAILED" || isStaleSending(row, now);
}

function isAbandoned(row: NotificationDelivery, now: Date): boolean {
  return row.attempts >= MAX_ATTEMPTS && isStaleSending(row, now);
}

async function failAbandoned(
  deps: DispatchDeps,
  rows: NotificationDelivery[],
): Promise<Outcome[]> {
  const abandonedIds = rows
    .filter((row) => isAbandoned(row, deps.now))
    .map((row) => row.id);
  if (abandonedIds.length === 0) return [];
  const { count } = await deps.client.notificationDelivery.updateMany({
    where: {
      id: { in: abandonedIds },
      status: "SENDING",
      updatedAt: { lt: sendingSince(deps.now) },
    },
    data: { status: "FAILED", error: ABANDONED_REASON },
  });
  return Array<Outcome>(count).fill("failed");
}

async function sendRetry(
  deps: DispatchDeps,
  event: NotificationEvent,
  channel: Channel,
  contact: ContactChannel,
  row: { id: string; attempts: number },
): Promise<Outcome> {
  const attempts = row.attempts + 1;
  const claimed = await deps.client.notificationDelivery.updateMany({
    where: {
      id: row.id,
      permanent: false,
      attempts: row.attempts,
      OR: [
        { status: "FAILED" },
        { status: "SENDING", updatedAt: { lt: sendingSince(deps.now) } },
      ],
    },
    data: { status: "SENDING", attempts, channelAddress: contact.address },
  });
  if (claimed.count === 0) return "skipped";
  const result = await attemptSend(deps, event, channel, contact.address);
  return recordResult(
    deps.client,
    { id: row.id, attempts, address: contact.address },
    event,
    contact.type,
    result,
  );
}

async function enabledContacts(
  deps: DispatchDeps,
  memberId: string,
): Promise<(ContactChannel & { channel: Channel })[]> {
  const registered = Object.keys(deps.channels) as ChannelType[];
  if (registered.length === 0) return [];
  const contacts = await deps.client.contactChannel.findMany({
    where: { memberId, enabled: true, type: { in: registered } },
  });
  return contacts.flatMap((contact) => {
    const channel = deps.channels[contact.type];
    return channel ? [{ ...contact, channel }] : [];
  });
}

function deliveryIdOf(event: NotificationEvent): string | null {
  const payload = event.payload as NotificationPayload;
  return payload.kind === "BADGE" ? null : payload.deliveryId;
}

async function deliverableEventIds(
  deps: DispatchDeps,
  events: NotificationEvent[],
): Promise<Set<string>> {
  const memberIds = [...new Set(events.map((event) => event.memberId))];
  const deliveryIds = events
    .map(deliveryIdOf)
    .filter((id): id is string => id !== null);
  const [members, openDeliveries] = await Promise.all([
    deps.client.subscriber.findMany({
      where: { memberId: { in: memberIds } },
      select: {
        memberId: true,
        status: true,
        onboardedAt: true,
        lastVerifiedAt: true,
      },
    }),
    deps.client.delivery.findMany({
      where: {
        id: { in: deliveryIds },
        outcome: "OPEN",
        reading: { retiredAt: null },
      },
      select: { id: true },
    }),
  ]);
  const receivingMembers = new Set(
    members
      .filter((row) => subscriberHold(row, deps.now) === null)
      .map((row) => row.memberId),
  );
  const openIds = new Set(openDeliveries.map((row) => row.id));
  return new Set(
    events
      .filter((event) => {
        const deliveryId = deliveryIdOf(event);
        return (
          receivingMembers.has(event.memberId) &&
          (deliveryId === null || openIds.has(deliveryId))
        );
      })
      .map((event) => event.id),
  );
}

async function dispatchEvent(
  deps: DispatchDeps,
  event: NotificationEvent,
  alreadyRecorded: Set<ChannelType>,
): Promise<Outcome[]> {
  const contacts = await enabledContacts(deps, event.memberId);
  const outcomes: Outcome[] = [];
  for (const contact of contacts) {
    if (alreadyRecorded.has(contact.type)) continue;
    outcomes.push(await sendFirstTime(deps, event, contact.channel, contact));
  }
  if (outcomes.includes("sent")) await announceBadges(deps.client, event);
  return outcomes;
}

export async function dispatchEvents(
  deps: DispatchDeps,
  eventIds: string[],
): Promise<DispatchSummary> {
  if (eventIds.length === 0) return summarize([]);
  const events = await deps.client.notificationEvent.findMany({
    where: { id: { in: eventIds } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const deliverable = await deliverableEventIds(deps, events);
  const outcomes: Outcome[] = [];
  for (const event of events)
    outcomes.push(
      ...(deliverable.has(event.id)
        ? await dispatchEvent(deps, event, new Set())
        : ["skipped" as const]),
    );
  return summarize(outcomes);
}

export async function retryBacklog(
  deps: DispatchDeps,
): Promise<DispatchSummary> {
  const { now } = deps;
  const events = await deps.client.notificationEvent.findMany({
    where: { createdAt: { gte: new Date(now.getTime() - BACKLOG_WINDOW_MS) } },
    include: { deliveries: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const deliverable = await deliverableEventIds(
    deps,
    events.map(({ deliveries: _deliveries, ...event }) => event),
  );
  const outcomes = await failAbandoned(
    deps,
    events.flatMap((event) => event.deliveries),
  );
  for (const { deliveries, ...event } of events) {
    if (!deliverable.has(event.id)) continue;
    const contacts = await enabledContacts(deps, event.memberId);
    const retryable = deliveries.filter((row) => isRetryable(row, now));
    const eventOutcomes: Outcome[] = [];
    for (const row of retryable) {
      const contact = contacts.find((c) => c.type === row.channelType);
      if (contact)
        eventOutcomes.push(
          await sendRetry(deps, event, contact.channel, contact, row),
        );
    }
    const recorded = new Set(deliveries.map((row) => row.channelType));
    eventOutcomes.push(...(await dispatchEvent(deps, event, recorded)));
    if (eventOutcomes.includes("sent"))
      await announceBadges(deps.client, event);
    outcomes.push(...eventOutcomes);
  }
  return summarize(outcomes.filter((outcome) => outcome !== "skipped"));
}
