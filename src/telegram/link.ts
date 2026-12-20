import { createHash, randomBytes } from "node:crypto";
import { hasEnabledOfferedChannel } from "~/subscription/channels";
import { restartTimers } from "~/subscription/settings";

import { type ChannelType, type PrismaClient, inSequence } from "~/gosho-db";

const TOKEN_BYTES = 32;
const TOKEN_TTL_MINUTES = 15;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export async function createLinkToken(
  client: Pick<PrismaClient, "channelLinkToken">,
  memberId: string,
  now: Date,
  type: ChannelType = "TELEGRAM",
): Promise<string> {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  await client.channelLinkToken.create({
    data: {
      tokenHash: hashToken(token),
      memberId,
      type,
      expiresAt: new Date(now.getTime() + TOKEN_TTL_MINUTES * 60_000),
    },
  });
  return token;
}

export function telegramStartUrl(botUsername: string, token: string): string {
  return `https://t.me/${botUsername}?start=${token}`;
}

export async function consumeLinkToken(
  client: PrismaClient,
  token: string,
  chat: { chatId: string; displayName: string | null },
  now: Date,
  type: ChannelType = "TELEGRAM",
): Promise<"linked" | "invalid"> {
  return inSequence(client, async (tx) => {
    const claimed = await tx.channelLinkToken.updateMany({
      where: {
        tokenHash: hashToken(token),
        type,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });
    if (claimed.count === 0) return "invalid";
    const { memberId } = await tx.channelLinkToken.findUniqueOrThrow({
      where: { tokenHash: hashToken(token) },
      select: { memberId: true },
    });

    const hadChannel = await hasEnabledOfferedChannel(tx, memberId);
    await tx.contactChannel.deleteMany({
      where: {
        type,
        address: chat.chatId,
        NOT: { memberId },
      },
    });
    await tx.contactChannel.upsert({
      where: { memberId_type: { memberId, type } },
      create: {
        memberId,
        type,
        address: chat.chatId,
        displayName: chat.displayName,
        enabled: true,
      },
      update: {
        address: chat.chatId,
        displayName: chat.displayName,
        enabled: true,
        disabledReason: null,
      },
    });
    if (!hadChannel) await restartTimers(tx, memberId, now);
    return "linked";
  });
}

export async function unlinkChannel(
  client: Pick<PrismaClient, "contactChannel">,
  memberId: string,
  type: ChannelType,
): Promise<void> {
  await client.contactChannel.deleteMany({ where: { memberId, type } });
}

export async function unlinkAddress(
  client: Pick<PrismaClient, "contactChannel">,
  type: ChannelType,
  address: string,
): Promise<boolean> {
  const { count } = await client.contactChannel.deleteMany({
    where: { type, address },
  });
  return count > 0;
}

export const unlinkTelegram = (
  client: Pick<PrismaClient, "contactChannel">,
  memberId: string,
) => unlinkChannel(client, memberId, "TELEGRAM");

export const unlinkChat = (
  client: Pick<PrismaClient, "contactChannel">,
  chatId: string,
) => unlinkAddress(client, "TELEGRAM", chatId);
