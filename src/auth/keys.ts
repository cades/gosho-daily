import { createHmac } from "node:crypto";

/**
 * The owner sets one secret, GOSHO_KEY. It is the password for signing in,
 * and every other secret the app needs is derived from it, so changing the
 * key also signs out every browser, voids passkeys added under the old key
 * and voids old links in notifications.
 */
export const MIN_KEY_LENGTH = 12;

export type DerivedSecret = "session" | "action" | "cron" | "telegram-webhook" | "passkey";

export function deriveSecret(key: string, purpose: DerivedSecret): string {
  // Telegram's webhook secret allows only A-Z, a-z, 0-9, _ and -.
  return createHmac("sha256", key).update(`gosho-daily:${purpose}`).digest("hex");
}
