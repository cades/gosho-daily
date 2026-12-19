import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "gosho_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const ISSUER = "gosho";
const AUDIENCE = "gosho:session";

function key(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signSession(
  memberId: string,
  now: Date,
  secret: string,
): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(memberId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_MAX_AGE_SECONDS)
    .sign(key(secret));
}

export async function readSession(
  token: string | undefined,
  secret: string,
  now: Date = new Date(),
): Promise<{ memberId: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
      currentDate: now,
    });
    return payload.sub ? { memberId: payload.sub } : null;
  } catch {
    return null;
  }
}

export function sessionCookie(token: string, appOrigin: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: appOrigin.startsWith("https://"),
    sameSite: "lax" as const,
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  };
}
