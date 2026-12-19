import type { PrismaClient } from "~/gosho-db";

import { createDelivery, loadPickHistory, loadRoutesForPick } from "./deliver";
import { pickNextReading } from "./pickNext";

export async function moveOpenReadingToRoute(
  tx: PrismaClient,
  memberId: string,
  routeId: string,
  now: Date,
): Promise<{ eventId: string } | null> {
  const open = await tx.delivery.findFirst({
    where: { memberId, outcome: "OPEN" },
    select: { id: true, readingId: true },
  });
  if (!open) return null;

  const pick = pickNextReading({
    routes: await loadRoutesForPick(tx),
    currentRouteId: routeId,
    ...(await loadPickHistory(tx, memberId)),
  });
  if (!pick || pick.routeId !== routeId || pick.readingId === open.readingId)
    return null;

  const closed = await tx.delivery.updateMany({
    where: { id: open.id, outcome: "OPEN" },
    data: { outcome: "SWAPPED", closedAt: now },
  });
  if (closed.count === 0) return null;

  try {
    const { eventId } = await createDelivery(tx, {
      memberId,
      routeId,
      readingId: pick.readingId,
      routeChangedFrom: null,
      now,
    });
    return { eventId };
  } catch (error) {
    // D1 has no transactions, so the old reading is already closed. Mark the
    // member ready, and the next tick sends the new route's reading.
    await tx.subscriber.update({
      where: { memberId },
      data: { readyAt: now, currentRouteId: routeId },
    });
    throw error;
  }
}
