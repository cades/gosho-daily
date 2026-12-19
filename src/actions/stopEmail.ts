import type { PrismaClient } from "~/gosho-db";

type Client = Pick<PrismaClient, "contactChannel">;

export async function stopEmail(
  client: Client,
  memberId: string,
): Promise<void> {
  await client.contactChannel.updateMany({
    where: { memberId, type: "EMAIL" },
    data: { enabled: false },
  });
}

export async function emailReceiving(
  client: Client,
  memberId: string,
): Promise<boolean> {
  const count = await client.contactChannel.count({
    where: { memberId, type: "EMAIL", enabled: true },
  });
  return count > 0;
}
