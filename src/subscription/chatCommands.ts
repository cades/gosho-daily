import type { ChannelType, PrismaClient } from "~/gosho-db";

import { type SubscriberHold, subscriberHold } from "./receiving";
import { pauseSubscription, resumeSubscription } from "./settings";

/** What came of a pause or resume asked for from a chat app. */
export type ReceivingOutcome =
  | { kind: "not-linked" }
  | { kind: "paused" }
  | { kind: "already-unsubscribed" }
  | { kind: "resumed"; resumed: boolean; hold: SubscriberHold | null };

/**
 * Pauses or resumes the member whose channel of this type has this address,
 * as when they send /pause or 暫停 to the bot.
 */
export async function setReceivingFromChat(
  client: PrismaClient,
  type: ChannelType,
  address: string,
  receiving: boolean,
  now: Date,
): Promise<ReceivingOutcome> {
  const channel = await client.contactChannel.findUnique({
    where: { type_address: { type, address } },
    select: { memberId: true },
  });
  if (!channel) return { kind: "not-linked" };
  if (receiving) {
    const resumed = await resumeSubscription(client, channel.memberId, now);
    const subscriber = await client.subscriber.findUnique({
      where: { memberId: channel.memberId },
      select: { status: true, onboardedAt: true, lastVerifiedAt: true },
    });
    const hold = subscriber ? subscriberHold(subscriber, now) : null;
    return { kind: "resumed", resumed, hold };
  }
  const subscriber = await client.subscriber.findUnique({
    where: { memberId: channel.memberId },
    select: { status: true },
  });
  if (subscriber?.status === "UNSUBSCRIBED")
    return { kind: "already-unsubscribed" };
  await pauseSubscription(client, channel.memberId);
  return { kind: "paused" };
}
