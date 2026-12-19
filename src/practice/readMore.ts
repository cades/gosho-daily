import {
  OpenDeliveryExistsError,
  insertDelivery,
  loadPickHistory,
  loadRoutesForPick,
} from "~/schedule/deliver";
import { pickNextReading } from "~/schedule/pickNext";

import { type PrismaClient, inSequence } from "~/gosho-db";

export type ReadOneMoreResult =
  | { ok: true; readingId: string }
  | { ok: false; reason: "nothing-left" | "not-onboarded" };

export async function readOneMore(
  client: PrismaClient,
  memberId: string,
  now: Date,
): Promise<ReadOneMoreResult> {
  const findOpen = (reader: Pick<PrismaClient, "delivery">) =>
    reader.delivery.findFirst({
      where: { memberId, outcome: "OPEN" },
      select: { readingId: true },
    });

  try {
    return await inSequence(client, async (tx) => {
      const { currentRouteId, onboardedAt } =
        await tx.subscriber.findUniqueOrThrow({
          where: { memberId },
          select: { currentRouteId: true, onboardedAt: true },
        });
      if (!onboardedAt) return { ok: false, reason: "not-onboarded" };

      const open = await findOpen(tx);
      if (open) return { ok: true, readingId: open.readingId };

      const history = await loadPickHistory(tx, memberId);
      const next = pickNextReading({
        routes: await loadRoutesForPick(tx),
        currentRouteId,
        ...history,
      });
      if (!next) return { ok: false, reason: "nothing-left" };

      await insertDelivery(tx, {
        memberId,
        routeId: next.routeId,
        readingId: next.readingId,
        now,
      });
      return { ok: true, readingId: next.readingId };
    });
  } catch (error) {
    if (!(error instanceof OpenDeliveryExistsError)) throw error;
    const open = await findOpen(client);
    if (!open) throw error;
    return { ok: true, readingId: open.readingId };
  }
}
