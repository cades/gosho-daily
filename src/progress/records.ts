import type { PrismaClient } from "~/gosho-db";

export async function hasRecords(
  client: Pick<PrismaClient, "completion" | "delivery" | "note">,
  readingId: string,
  memberId: string,
): Promise<boolean> {
  const where = { readingId, memberId };
  const [completions, deliveries, notes] = await Promise.all([
    client.completion.count({ where }),
    client.delivery.count({ where }),
    client.note.count({ where: { ...where, deletedAt: null } }),
  ]);
  return completions + deliveries + notes > 0;
}
