import type { ChannelType, PrismaClient } from "~/gosho-db";

// Telegram needs a bot, email a mail service (RESEND_API_KEY) and LINE an
// Official Account (LINE_CHANNEL_SECRET and LINE_CHANNEL_ACCESS_TOKEN); the
// settings page offers each one only once it is set up.
export const OFFERED_CHANNEL_TYPES: readonly ChannelType[] = [
  "TELEGRAM",
  "EMAIL",
  "LINE",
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
