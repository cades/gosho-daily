import type { ChannelType, PrismaClient } from "~/gosho-db";

// Telegram needs a bot and email needs a mail service (RESEND_API_KEY); the
// settings page offers each one only once it is set up. LINE stays in the
// schema but isn't offered.
export const OFFERED_CHANNEL_TYPES: readonly ChannelType[] = [
  "TELEGRAM",
  "EMAIL",
];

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
