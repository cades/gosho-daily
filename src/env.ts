import { getCloudflareContext } from "@opennextjs/cloudflare";
import { randomBytes } from "node:crypto";
import { z } from "zod";

import { parseAccessSettings, type AccessConfig } from "./auth/access";
import { MIN_KEY_LENGTH, deriveSecret } from "./auth/keys";

const nonEmpty = z.string().min(1);

const telegramSchema = z.object({
  TELEGRAM_BOT_TOKEN: nonEmpty,
  TELEGRAM_BOT_USERNAME: nonEmpty.transform((name) => name.replace(/^@/, "")),
});

export type ServerEnv = {
  /** The owner's sign-in key, or null while GOSHO_KEY is not set. */
  loginKey: string | null;
  /** Set when GOSHO_KEY is present but too short to use. */
  loginKeyProblem: "too-short" | null;
  sessionSecret: string;
  actionSecret: string;
  passkeySecret: string;
  cronSecret: string | null;
  /** APP_ORIGIN when set; otherwise the app learns its address at sign-in. */
  appOrigin: string | null;
  telegram: {
    botToken: string;
    botUsername: string;
    webhookSecret: string;
  } | null;
  /** Cloudflare Access on the sign-in path, when all three settings are set. */
  access: AccessConfig | null;
  accessProblem: "incomplete" | null;
  dev: { login: boolean; outbox: boolean };
};

export function parseServerEnv(raw: NodeJS.ProcessEnv): ServerEnv {
  const isProduction = raw.NODE_ENV === "production";
  const rawKey = raw.GOSHO_KEY?.trim() || null;
  const loginKey = rawKey && rawKey.length >= MIN_KEY_LENGTH ? rawKey : null;
  // Without a usable key nobody can sign in, so a throwaway secret is enough:
  // nothing it signs can be checked by another isolate or survive a restart.
  const fallback = () => randomBytes(32).toString("hex");

  const telegram = telegramSchema.safeParse(raw);
  const origin = z.url().safeParse(raw.APP_ORIGIN);

  return {
    loginKey,
    loginKeyProblem: rawKey && !loginKey ? "too-short" : null,
    sessionSecret: loginKey ? deriveSecret(loginKey, "session") : fallback(),
    actionSecret: loginKey ? deriveSecret(loginKey, "action") : fallback(),
    passkeySecret: loginKey ? deriveSecret(loginKey, "passkey") : fallback(),
    cronSecret: loginKey ? deriveSecret(loginKey, "cron") : null,
    appOrigin: origin.success ? origin.data.replace(/\/$/, "") : null,
    telegram:
      telegram.success && loginKey
        ? {
            botToken: telegram.data.TELEGRAM_BOT_TOKEN,
            botUsername: telegram.data.TELEGRAM_BOT_USERNAME,
            webhookSecret: deriveSecret(loginKey, "telegram-webhook"),
          }
        : null,
    ...parseAccessSettings(raw),
    dev: {
      login: !isProduction && raw.GOSHO_DEV_LOGIN === "1",
      outbox: !isProduction && raw.GOSHO_DEV_OUTBOX === "1",
    },
  };
}

/** The Worker's variables and secrets (also from .dev.vars under `pnpm dev`). */
function workerVars(): Record<string, string> {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(env).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
  } catch {
    // Outside a request, as in tests and scripts.
    return {};
  }
}

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv({ ...process.env, ...workerVars() });
  return cached;
}
