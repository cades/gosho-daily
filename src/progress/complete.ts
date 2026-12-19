import { awardBadges } from "~/badges/evaluate";
import type { StampFace } from "~/badges/faces";
import { completedParagraphSet, isCovered } from "~/progress/coverage";
import { hasRecords } from "~/progress/records";

import type { PrismaClient } from "~/gosho-db";

export type AwardedBadge = {
  id: string;
  title: string;
  description: string;
  awardedAt: Date;
  face: StampFace;
};

export class ReadingNotFoundError extends Error {
  constructor(readingId: string) {
    super(`Reading not found: ${readingId}`);
    this.name = "ReadingNotFoundError";
  }
}

export async function completeReading(
  client: PrismaClient,
  memberId: string,
  readingId: string,
  now: Date,
): Promise<{ newBadges: AwardedBadge[]; badgeEventId: string | null }> {
  // D1 has no transactions. Every step below can be repeated safely (an
  // upsert, a conditional close, badges skip what is held), so a completion
  // that fails halfway is finished by doing it again.
  const tx = client;
  {
    const reading = await tx.reading.findUnique({
      where: { id: readingId },
      select: { paragraphIds: true, retiredAt: true },
    });
    if (!reading) throw new ReadingNotFoundError(readingId);
    if (reading.retiredAt && !(await hasRecords(tx, readingId, memberId)))
      throw new ReadingNotFoundError(readingId);

    const existing = await tx.completion.findUnique({
      where: { memberId_readingId: { memberId, readingId } },
      select: { paragraphIds: true },
    });
    const paragraphIds = [
      ...new Set([...(existing?.paragraphIds ?? []), ...reading.paragraphIds]),
    ];
    await tx.completion.upsert({
      where: { memberId_readingId: { memberId, readingId } },
      create: { memberId, readingId, paragraphIds, completedAt: now },
      update: { paragraphIds },
    });

    const subscriber = await tx.subscriber.findUnique({
      where: { memberId },
      select: { memberId: true },
    });
    if (subscriber) await closeCoveredDeliveries(tx, memberId, readingId, now);

    const { newBadges, badgeEventId } = await awardBadges(tx, memberId, now);
    return { newBadges, badgeEventId };
  }
}

type Tx = PrismaClient;

async function closeCoveredDeliveries(
  tx: Tx,
  memberId: string,
  readingId: string,
  now: Date,
): Promise<void> {
  const open = await tx.delivery.findMany({
    where: { memberId, outcome: "OPEN" },
  });
  const done = completedParagraphSet(
    await tx.completion.findMany({
      where: { memberId },
      select: { paragraphIds: true },
    }),
  );
  const covered = open.filter((d) => isCovered(d.paragraphIds, done));
  if (covered.length === 0) return;
  const closed = await tx.delivery.updateMany({
    where: { id: { in: covered.map((d) => d.id) }, outcome: "OPEN" },
    data: { outcome: "COMPLETED", closedAt: now },
  });
  if (closed.count === 0) return;
  await tx.subscriber.update({
    where: { memberId },
    data: { readyAt: now },
  });
}
