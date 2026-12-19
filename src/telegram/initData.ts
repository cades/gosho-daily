import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const INIT_DATA_MAX_AGE_SECONDS = 60 * 60 * 24;

const userSchema = z.object({ id: z.number().int().positive() });

function dataCheckString(params: URLSearchParams): string {
  return [...params.entries()]
    .filter(([key]) => key !== "hash")
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join("\n");
}

function signatureMatches(
  params: URLSearchParams,
  hash: string,
  botToken: string,
): boolean {
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret)
    .update(dataCheckString(params))
    .digest();
  const given = Buffer.from(hash, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function parseUser(raw: string | null): { id: number } | null {
  if (!raw) return null;
  try {
    const user = userSchema.safeParse(JSON.parse(raw));
    return user.success ? user.data : null;
  } catch {
    return null;
  }
}

export function verifyInitData(
  initData: string,
  botToken: string,
  now: Date,
): { telegramUserId: string } | null {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !signatureMatches(params, hash, botToken)) return null;

  const authDate = Number(params.get("auth_date"));
  const ageSeconds = now.getTime() / 1000 - authDate;
  if (!Number.isFinite(ageSeconds) || ageSeconds > INIT_DATA_MAX_AGE_SECONDS)
    return null;

  const user = parseUser(params.get("user"));
  return user ? { telegramUserId: String(user.id) } : null;
}
