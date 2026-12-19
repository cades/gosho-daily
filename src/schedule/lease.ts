import { randomUUID } from "node:crypto";

import { type PrismaClient, createOrSkip } from "~/gosho-db";

export type Lease = { holder: string; release(): Promise<void> };

/**
 * Takes a named lease, or answers null when someone else holds one that has
 * not run out. It stands in for the Postgres advisory lock the tick used:
 * D1 cannot hold a lock across statements, so the lease is a row claimed by
 * a conditional write, and it runs out by itself if its holder dies.
 */
export async function takeLease(
  client: Pick<PrismaClient, "lease">,
  name: string,
  now: Date,
  ttlMs: number,
): Promise<Lease | null> {
  const holder = randomUUID();
  const expiresAt = new Date(now.getTime() + ttlMs);
  const created = await createOrSkip(() =>
    client.lease.create({ data: { name, holder, expiresAt } }),
  );
  if (!created) {
    const { count } = await client.lease.updateMany({
      where: { name, expiresAt: { lte: now } },
      data: { holder, expiresAt },
    });
    if (count === 0) return null;
  }
  return {
    holder,
    async release() {
      await client.lease.deleteMany({ where: { name, holder } });
    },
  };
}
