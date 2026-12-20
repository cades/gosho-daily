import { randomBytes } from "node:crypto";
import { z } from "zod";

import { parseAccessSettings, type AccessConfig } from "./auth/access";
import { MIN_KEY_LENGTH, deriveSecret } from "./auth/keys";
import { hostVars } from "./platform";

const nonEmpty = z.string().min(1);

const telegramSchema = z.object({
  TELEGRAM_BOT_TOKEN: nonEmpty,
  TELEGRAM_BOT_USERNAME: nonEmpty.transform((name) => name.replace(/^@/, "")),
});

/** Resend's shared test sender: it only delivers to the Resend account's own address. */
export const RESEND_TEST_SENDER = "御書每日研讀 <onboarding@resend.dev>";

const emailSchema = z.object({
  RESEND_API_KEY: nonEmpty,
  EMAIL_FROM: z.string().trim().optional(),
});

export type EmailConfig = {
  provider: "resend";
  apiKey: string;
  from: string;
  /** True while mail goes out from Resend's test sender, not your own domain. */
  usingTestSender: boolean;
};

function parseEmail(raw: NodeJS.ProcessEnv): EmailConfig | null {
  const parsed = emailSchema.safeParse(raw);
  if (!parsed.success) return null;
  const from = parsed.data.EMAIL_FROM || RESEND_TEST_SENDER;
  return {
    provider: "resend",
    apiKey: parsed.data.RESEND_API_KEY.trim(),
    from,
    usingTestSender: from === RESEND_TEST_SENDER,
  };
}

const lineSchema = z.object({
  LINE_CHANNEL_SECRET: nonEmpty,
  LINE_CHANNEL_ACCESS_TOKEN: nonEmpty,
});

/** A LIFF ID is the LINE Login channel's ID, a hyphen and a code. */
const liffIdSchema = z
  .string()
  .trim()
  .regex(/^\d+-[A-Za-z0-9]+$/);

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
  /** Email delivery, when a mail service is set up (RESEND_API_KEY). */
  email: EmailConfig | null;
  /** The owner's own LINE Official Account, when both settings are set. */
  line: {
    channelSecret: string;
    accessToken: string;
    /** LINE_LIFF_ID, set when readings should open inside LINE. */
    liffId: string | null;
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
  const line = lineSchema.safeParse(raw);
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
    email: parseEmail(raw),
    line:
      line.success && loginKey
        ? {
            channelSecret: line.data.LINE_CHANNEL_SECRET.trim(),
            accessToken: line.data.LINE_CHANNEL_ACCESS_TOKEN.trim(),
            liffId: liffIdSchema.safeParse(raw.LINE_LIFF_ID).data ?? null,
          }
        : null,
    ...parseAccessSettings(raw),
    dev: {
      login: !isProduction && raw.GOSHO_DEV_LOGIN === "1",
      outbox: !isProduction && raw.GOSHO_DEV_OUTBOX === "1",
    },
  };
}

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv({ ...process.env, ...hostVars() });
  return cached;
}
