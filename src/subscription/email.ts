import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

import { type PrismaClient, inSequence } from "~/gosho-db";

import { hasEnabledOfferedChannel } from "./channels";
import { restartTimers } from "./settings";

const TOKEN_BYTES = 32;
const TOKEN_TTL_HOURS = 24;

/** An address waits in this state until its owner clicks the link. */
export const UNVERIFIED = "UNVERIFIED";

const addressSchema = z.email().max(254);

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export function normalizeAddress(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const parsed = addressSchema.safeParse(input.trim());
  return parsed.success ? parsed.data.toLowerCase() : null;
}

export function verifyEmailHref(token: string): string {
  return `/verify-email/${token}`;
}

type StartResult = { status: "started"; token: string } | { status: "taken" };

/**
 * Keeps the address as an unverified email channel and returns a one-time
 * token for the confirmation link. Any earlier link for this member stops
 * working.
 */
export async function startEmailVerification(
  client: PrismaClient,
  memberId: string,
  address: string,
  now: Date,
): Promise<StartResult> {
  return inSequence(client, async (tx) => {
    const owner = await tx.contactChannel.findUnique({
      where: { type_address: { type: "EMAIL", address } },
      select: { memberId: true },
    });
    if (owner && owner.memberId !== memberId) return { status: "taken" };

    const current = await tx.contactChannel.findUnique({
      where: { memberId_type: { memberId, type: "EMAIL" } },
    });
    const sameVerified =
      current?.address === address && current.disabledReason !== UNVERIFIED;
    if (!sameVerified)
      await tx.contactChannel.upsert({
        where: { memberId_type: { memberId, type: "EMAIL" } },
        create: {
          memberId,
          type: "EMAIL",
          address,
          enabled: false,
          disabledReason: UNVERIFIED,
        },
        update: { address, enabled: false, disabledReason: UNVERIFIED },
      });

    await tx.channelLinkToken.deleteMany({
      where: { memberId, type: "EMAIL" },
    });
    const token = randomBytes(TOKEN_BYTES).toString("base64url");
    await tx.channelLinkToken.create({
      data: {
        tokenHash: hashToken(token),
        memberId,
        type: "EMAIL",
        expiresAt: new Date(now.getTime() + TOKEN_TTL_HOURS * 3_600_000),
      },
    });
    return { status: "started", token };
  });
}

const usableToken = (token: string, now: Date) => ({
  tokenHash: hashToken(token),
  type: "EMAIL" as const,
  usedAt: null,
  expiresAt: { gt: now },
});

/** The address a confirmation link is for, while the link still works. */
export async function pendingAddress(
  client: Pick<PrismaClient, "channelLinkToken" | "contactChannel">,
  token: string,
  now: Date,
): Promise<string | null> {
  const row = await client.channelLinkToken.findFirst({
    where: usableToken(token, now),
    select: { memberId: true },
  });
  if (!row) return null;
  const channel = await client.contactChannel.findUnique({
    where: { memberId_type: { memberId: row.memberId, type: "EMAIL" } },
    select: { address: true },
  });
  return channel?.address ?? null;
}

/** Uses the link once: the address starts receiving readings. */
export async function confirmEmail(
  client: PrismaClient,
  token: string,
  now: Date,
): Promise<"verified" | "invalid"> {
  return inSequence(client, async (tx) => {
    const claimed = await tx.channelLinkToken.updateMany({
      where: usableToken(token, now),
      data: { usedAt: now },
    });
    if (claimed.count === 0) return "invalid";
    const { memberId } = await tx.channelLinkToken.findUniqueOrThrow({
      where: { tokenHash: hashToken(token) },
      select: { memberId: true },
    });
    const hadChannel = await hasEnabledOfferedChannel(tx, memberId);
    const { count } = await tx.contactChannel.updateMany({
      where: { memberId, type: "EMAIL" },
      data: { enabled: true, disabledReason: null },
    });
    if (count === 0) return "invalid";
    if (!hadChannel) await restartTimers(tx, memberId, now);
    return "verified";
  });
}

export async function removeEmail(
  client: Pick<PrismaClient, "contactChannel" | "channelLinkToken">,
  memberId: string,
): Promise<void> {
  await client.channelLinkToken.deleteMany({
    where: { memberId, type: "EMAIL" },
  });
  await client.contactChannel.deleteMany({
    where: { memberId, type: "EMAIL" },
  });
}
