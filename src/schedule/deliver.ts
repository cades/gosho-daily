import { randomUUID } from "node:crypto";
import type { NotificationPayload } from "~/notify/types";
import { completedParagraphSet } from "~/progress/coverage";

import { type PrismaClient, createOrSkip } from "~/gosho-db";
import { loadReadingsByRoute } from "~/gosho-db/wholeTables";

import type { RouteForPick } from "./pickNext";

export class OpenDeliveryExistsError extends Error {
  constructor(memberId: string) {
    super(`Member ${memberId} already has an open delivery`);
    this.name = "OpenDeliveryExistsError";
  }
}

export async function loadRoutesForPick(
  client: Pick<PrismaClient, "route" | "routeItem" | "reading">,
): Promise<RouteForPick[]> {
  const [routes, readingsByRoute] = await Promise.all([
    client.route.findMany({
      select: { id: true, position: true, retiredAt: true },
    }),
    loadReadingsByRoute(client),
  ]);
  return routes.map((route) => ({
    id: route.id,
    position: route.position,
    retired: route.retiredAt !== null,
    items: readingsByRoute.get(route.id) ?? [],
  }));
}

export async function loadPickHistory(
  tx: Pick<PrismaClient, "completion">,
  memberId: string,
): Promise<{ done: Set<string> }> {
  const completions = await tx.completion.findMany({
    where: { memberId },
    select: { paragraphIds: true },
  });
  return { done: completedParagraphSet(completions) };
}

export async function insertDelivery(
  tx: PrismaClient,
  input: { memberId: string; routeId: string; readingId: string; now: Date },
): Promise<{ deliveryId: string }> {
  const { memberId, routeId, readingId, now } = input;
  const reading = await tx.reading.findUniqueOrThrow({
    where: { id: readingId },
    select: { paragraphIds: true },
  });

  const deliveryId = randomUUID();
  // Losing to the one-open-delivery index means another request got there
  // first; the caller decides what that means.
  const created = await createOrSkip(() =>
    tx.delivery.create({
      data: {
        id: deliveryId,
        memberId,
        readingId,
        routeId,
        paragraphIds: reading.paragraphIds,
        sentAt: now,
        reminderBaseAt: now,
      },
      select: { id: true },
    }),
  );
  if (!created) throw new OpenDeliveryExistsError(memberId);

  await tx.subscriber.update({
    where: { memberId },
    data: { lastSentAt: now, readyAt: null, currentRouteId: routeId },
  });
  return { deliveryId };
}

export function newReadingDedupeKey(deliveryId: string): string {
  return `new:${deliveryId}`;
}

export async function createDelivery(
  tx: PrismaClient,
  input: {
    memberId: string;
    routeId: string;
    readingId: string;
    routeChangedFrom: string | null;
    now: Date;
  },
): Promise<{ deliveryId: string; eventId: string }> {
  const { memberId, routeChangedFrom, now } = input;
  const { deliveryId } = await insertDelivery(tx, input);

  const payload: NotificationPayload = {
    kind: "NEW_READING",
    deliveryId,
    routeChangedFrom,
  };
  // D1 has no transactions. If this write fails, the delivery is open but
  // was never announced, and the next tick sends it ("push-open").
  const event = await tx.notificationEvent.create({
    data: {
      memberId,
      type: "NEW_READING",
      dedupeKey: newReadingDedupeKey(deliveryId),
      payload,
      createdAt: now,
    },
    select: { id: true },
  });
  return { deliveryId, eventId: event.id };
}
