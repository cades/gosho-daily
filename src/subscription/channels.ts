import type { ChannelType, PrismaClient } from "~/gosho-db";

// Email used Amazon SES in the hosted version and is not wired up here, so
// Telegram is the one way to receive readings. The EMAIL type stays in the
// schema so that a mail provider can be added later.
export const OFFERED_CHANNEL_TYPES: readonly ChannelType[] = ["TELEGRAM"];

export const enabledOfferedChannel = {
  enabled: true,
  type: { in: [...OFFERED_CHANNEL_TYPES] },
};

export async function hasEnabledOfferedChannel(
  client: Pick<PrismaClient, "contactChannel">,
  memberId: string,
): Promise<boolean> {
  const count = await client.contactChannel.count({
    where: { memberId, ...enabledOfferedChannel },
  });
  return count > 0;
}
