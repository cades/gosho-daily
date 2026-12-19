import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import { DAY_MS } from "~/time/taipei";

import type { PrismaClient } from "~/gosho-db";

const AUDIENCE = "gosho:action";
const SWAP_VALID_DAYS = 60;
const DEFAULT_VALID_DAYS = 400;

const actionSchema = z.enum(["swap", "pause", "stop-email"]);
export type ActionName = z.infer<typeof actionSchema>;

export type ActionClaims = {
  memberId: string;
  action: ActionName;
  deliveryId?: string;
};

const claimsSchema = z.object({
  sub: z.string().min(1),
  act: actionSchema,
  did: z.string().min(1).optional(),
});

function key(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signAction(
  claims: ActionClaims,
  secret: string,
  now: Date,
): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  const validDays =
    claims.action === "swap" ? SWAP_VALID_DAYS : DEFAULT_VALID_DAYS;
  return new SignJWT({
    act: claims.action,
    ...(claims.deliveryId ? { did: claims.deliveryId } : {}),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.memberId)
    .setAudience(AUDIENCE)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + (validDays * DAY_MS) / 1000)
    .sign(key(secret));
}

export async function verifyAction(
  token: string,
  secret: string,
  now: Date = new Date(),
): Promise<ActionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      algorithms: ["HS256"],
      audience: AUDIENCE,
      currentDate: now,
    });
    const parsed = claimsSchema.safeParse(payload);
    if (!parsed.success) return null;
    const { sub, act, did } = parsed.data;
    return {
      memberId: sub,
      action: act,
      ...(did ? { deliveryId: did } : {}),
    };
  } catch {
    return null;
  }
}

export type PauseLinkStatus = "can-pause" | "paused" | "unsubscribed";

export async function pauseLinkStatus(
  client: Pick<PrismaClient, "subscriber">,
  memberId: string,
): Promise<PauseLinkStatus> {
  const subscriber = await client.subscriber.findUnique({
    where: { memberId },
    select: { status: true },
  });
  if (subscriber?.status === "ACTIVE") return "can-pause";
  if (subscriber?.status === "UNSUBSCRIBED") return "unsubscribed";
  return "paused";
}
