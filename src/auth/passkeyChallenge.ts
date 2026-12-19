import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";

/**
 * The one-time challenge a passkey signs. It travels in a signed cookie
 * rather than the database: the sign-in page is public, and a stranger
 * pressing the button must not use up the day's database writes.
 */
export const PASSKEY_CHALLENGE_COOKIE = "gosho_passkey_challenge";
const MAX_AGE_SECONDS = 5 * 60;
const ISSUER = "gosho";

export type ChallengePurpose = "register" | "sign-in";

const audienceOf = (purpose: ChallengePurpose) => `gosho:passkey:${purpose}`;
const keyOf = (secret: string) => new TextEncoder().encode(secret);
const claimsSchema = z.object({ challenge: z.string().min(1), issuedAtMs: z.number() });

export async function signChallenge(
  challenge: string,
  purpose: ChallengePurpose,
  now: Date,
  secret: string,
): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({ challenge, issuedAtMs: now.getTime() })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(audienceOf(purpose))
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + MAX_AGE_SECONDS)
    .sign(keyOf(secret));
}

export async function readChallenge(
  token: string | undefined,
  purpose: ChallengePurpose,
  now: Date,
  secret: string,
): Promise<{ challenge: string; issuedAt: Date } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, keyOf(secret), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: audienceOf(purpose),
      currentDate: now,
    });
    const { challenge, issuedAtMs } = claimsSchema.parse(payload);
    return { challenge, issuedAt: new Date(issuedAtMs) };
  } catch {
    return null;
  }
}

export function challengeCookie(token: string, appOrigin: string) {
  return {
    name: PASSKEY_CHALLENGE_COOKIE,
    value: token,
    httpOnly: true,
    secure: appOrigin.startsWith("https://"),
    sameSite: "strict" as const,
    maxAge: MAX_AGE_SECONDS,
    path: "/api",
  };
}

export function clearedChallengeCookie(appOrigin: string) {
  return { ...challengeCookie("", appOrigin), maxAge: 0 };
}
