import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * LINE signs each webhook body with the channel secret (HMAC-SHA256, Base64)
 * and sends it in the X-Line-Signature header.
 */
export function validLineSignature(
  body: string,
  channelSecret: string,
  signature: string | null,
): boolean {
  if (!signature) return false;
  const expected = createHmac("sha256", channelSecret).update(body).digest();
  const given = Buffer.from(signature, "base64");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
