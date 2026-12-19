import { z } from "zod";
import { moveOpenReadingToRoute } from "~/schedule/moveOpenReading";
import {
  DEFAULT_SEND_MINUTE,
  INTERVAL_DAYS,
  SEND_MINUTE_STEP,
} from "~/schedule/rules";

import {
  type ChannelType,
  type PrismaClient,
  type Subscriber,
  inSequence,
} from "~/gosho-db";

import { hasEnabledOfferedChannel } from "./channels";
import { type SubscriberHold, subscriberHold } from "./receiving";

type Client = Pick<
  PrismaClient,
  "subscriber" | "contactChannel" | "delivery" | "route"
>;
type TransactionClient = PrismaClient;

export class InvalidRouteError extends Error {
  constructor() {
    super("route does not exist or is retired");
  }
}

export const scheduleInputSchema = z.object({
  intervalDays: z.number().int().min(INTERVAL_DAYS.min).max(INTERVAL_DAYS.max),
  sendMinute: z
    .number()
    .int()
    .min(0)
    .max(24 * 60 - SEND_MINUTE_STEP)
    .refine((minute) => minute % SEND_MINUTE_STEP === 0),
  routeId: z.string().min(1).nullable(),
});
export type ScheduleInput = z.infer<typeof scheduleInputSchema>;

export const DEFAULT_SCHEDULE_INPUT = {
  intervalDays: 1,
  sendMinute: DEFAULT_SEND_MINUTE,
};

async function assertRouteUsable(client: Client, routeId: string | null) {
  if (routeId === null) return;
  const route = await client.route.findFirst({
    where: { id: routeId, retiredAt: null },
    select: { id: true },
  });
  if (!route) throw new InvalidRouteError();
}

export async function restartTimers(
  client: Pick<PrismaClient, "subscriber" | "delivery">,
  memberId: string,
  now: Date,
): Promise<void> {
  const { count } = await client.delivery.updateMany({
    where: { memberId, outcome: "OPEN" },
    data: { reminderBaseAt: now },
  });
  if (count === 0)
    await client.subscriber.update({
      where: { memberId },
      data: { readyAt: now },
    });
}

export async function completeOnboarding(
  client: Client,
  memberId: string,
  input: ScheduleInput,
  now: Date,
  channels: { email: boolean } = { email: false },
): Promise<void> {
  const data = scheduleInputSchema.parse(input);
  await assertRouteUsable(client, data.routeId);
  const { count } = await client.subscriber.updateMany({
    where: { memberId, onboardedAt: null },
    data: {
      intervalDays: data.intervalDays,
      sendMinute: data.sendMinute,
      currentRouteId: data.routeId,
      onboardedAt: now,
      readyAt: now,
      status: "ACTIVE",
    },
  });
  if (count > 0 && channels.email)
    await client.contactChannel.updateMany({
      // An address nobody has confirmed yet stays off until its link is used.
      where: {
        memberId,
        type: "EMAIL",
        OR: [{ disabledReason: null }, { disabledReason: { not: "UNVERIFIED" } }],
      },
      data: { enabled: true, disabledReason: null },
    });
}

type RouteSwitch = { newReadingEventId: string | null };

async function switchRoute(
  tx: TransactionClient,
  memberId: string,
  routeId: string | null,
  now: Date,
): Promise<RouteSwitch> {
  await assertRouteUsable(tx, routeId);
  const { currentRouteId } = await tx.subscriber.findUniqueOrThrow({
    where: { memberId },
    select: { currentRouteId: true },
  });
  await tx.subscriber.update({
    where: { memberId },
    data: { currentRouteId: routeId },
  });
  const switched =
    routeId !== null && routeId !== currentRouteId
      ? await moveOpenReadingToRoute(tx, memberId, routeId, now)
      : null;
  return { newReadingEventId: switched?.eventId ?? null };
}

export async function updateSchedule(
  client: PrismaClient,
  memberId: string,
  input: ScheduleInput,
  now: Date,
): Promise<RouteSwitch> {
  const data = scheduleInputSchema.parse(input);
  return inSequence(client, async (tx) => {
    const switched = await switchRoute(tx, memberId, data.routeId, now);
    await tx.subscriber.update({
      where: { memberId },
      data: { intervalDays: data.intervalDays, sendMinute: data.sendMinute },
    });
    return switched;
  });
}

export async function acceptRoute(
  client: PrismaClient,
  memberId: string,
  routeId: string,
  now: Date,
): Promise<RouteSwitch> {
  return inSequence(client, (tx) =>
    switchRoute(tx, memberId, routeId, now),
  );
}

export async function pauseSubscription(
  client: Client,
  memberId: string,
): Promise<void> {
  await client.subscriber.updateMany({
    where: { memberId, status: "ACTIVE" },
    data: { status: "PAUSED" },
  });
}

export async function resumeSubscription(
  client: PrismaClient,
  memberId: string,
  now: Date,
): Promise<boolean> {
  return inSequence(client, async (tx) => {
    const { count } = await tx.subscriber.updateMany({
      where: { memberId, status: { in: ["PAUSED", "UNSUBSCRIBED"] } },
      data: { status: "ACTIVE" },
    });
    if (count === 0) return false;
    await restartTimers(tx, memberId, now);
    return true;
  });
}

export async function setChannelEnabled(
  client: PrismaClient,
  memberId: string,
  type: ChannelType,
  enabled: boolean,
  now: Date,
): Promise<void> {
  await inSequence(client, async (tx) => {
    const hadChannel = await hasEnabledOfferedChannel(tx, memberId);
    await tx.contactChannel.update({
      where: { memberId_type: { memberId, type } },
      data: enabled ? { enabled, disabledReason: null } : { enabled },
    });
    if (!hadChannel && (await hasEnabledOfferedChannel(tx, memberId)))
      await restartTimers(tx, memberId, now);
  });
}

export type NotificationState =
  | { receiving: true; reason: null }
  | { receiving: false; reason: SubscriberHold | "no-channels" };

export function notificationStateOf(
  subscriber: Pick<Subscriber, "status" | "onboardedAt">,
  hasChannel: boolean,
  now: Date,
): NotificationState {
  const hold = subscriberHold(subscriber, now);
  if (hold) return { receiving: false, reason: hold };
  if (!hasChannel) return { receiving: false, reason: "no-channels" };
  return { receiving: true, reason: null };
}

export async function notificationState(
  client: Client,
  memberId: string,
  now: Date,
): Promise<NotificationState> {
  const [subscriber, hasChannel] = await Promise.all([
    client.subscriber.findUniqueOrThrow({
      where: { memberId },
      select: { status: true, onboardedAt: true },
    }),
    hasEnabledOfferedChannel(client, memberId),
  ]);
  return notificationStateOf(subscriber, hasChannel, now);
}
