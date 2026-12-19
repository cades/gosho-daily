import type { PrismaClient } from "~/gosho-db";

export async function recordLogin(
  client: Pick<PrismaClient, "subscriber">,
  memberId: string,
  now: Date,
): Promise<void> {
  await client.subscriber.upsert({
    where: { memberId },
    create: { memberId, lastVerifiedAt: now, onboardedAt: null },
    update: { lastVerifiedAt: now },
  });
}
