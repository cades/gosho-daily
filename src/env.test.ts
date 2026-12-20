import { describe, expect, test } from "vitest";
import { RESEND_TEST_SENDER, parseServerEnv } from "~/env";

const KEY = "correct horse battery";
const vars = (raw: Record<string, string>) => raw as NodeJS.ProcessEnv;

describe("parseServerEnv", () => {
  test("without GOSHO_KEY nobody can sign in", () => {
    const env = parseServerEnv(vars({ NODE_ENV: "production" }));
    expect(env.loginKey).toBeNull();
    expect(env.loginKeyProblem).toBeNull();
    expect(env.cronSecret).toBeNull();
    expect(env.telegram).toBeNull();
    expect(env.email).toBeNull();
  });

  test("a key that is too short is refused and named", () => {
    const env = parseServerEnv(vars({ NODE_ENV: "production", GOSHO_KEY: "short" }));
    expect(env.loginKey).toBeNull();
    expect(env.loginKeyProblem).toBe("too-short");
  });

  test("every secret is derived from the key, and differs by purpose", () => {
    const a = parseServerEnv(vars({ NODE_ENV: "production", GOSHO_KEY: KEY }));
    const b = parseServerEnv(vars({ NODE_ENV: "production", GOSHO_KEY: KEY }));
    expect(a.loginKey).toBe(KEY);
    expect(a.sessionSecret).toBe(b.sessionSecret);
    expect(a.actionSecret).toBe(b.actionSecret);
    expect(a.cronSecret).toBe(b.cronSecret);
    expect(a.passkeySecret).toMatch(/^[0-9a-f]{64}$/);
    expect(a.passkeySecret).toBe(b.passkeySecret);
    expect(
      new Set([a.sessionSecret, a.actionSecret, a.cronSecret, a.passkeySecret]).size,
    ).toBe(4);
  });

  test("changing the key changes the secrets", () => {
    const a = parseServerEnv(vars({ GOSHO_KEY: KEY }));
    const b = parseServerEnv(vars({ GOSHO_KEY: `${KEY}!` }));
    expect(a.sessionSecret).not.toBe(b.sessionSecret);
  });

  test("Telegram is optional and needs both settings", () => {
    expect(
      parseServerEnv(vars({ GOSHO_KEY: KEY, TELEGRAM_BOT_TOKEN: "t" })).telegram,
    ).toBeNull();
    const env = parseServerEnv(vars({
      GOSHO_KEY: KEY,
      TELEGRAM_BOT_TOKEN: "t",
      TELEGRAM_BOT_USERNAME: "@my_gosho_bot",
    }));
    expect(env.telegram?.botUsername).toBe("my_gosho_bot");
    expect(env.telegram?.webhookSecret).toMatch(/^[0-9a-f]{64}$/);
  });

  test("LINE is optional and needs both settings", () => {
    expect(parseServerEnv(vars({ GOSHO_KEY: KEY })).line).toBeNull();
    expect(
      parseServerEnv(vars({ GOSHO_KEY: KEY, LINE_CHANNEL_SECRET: "s" })).line,
    ).toBeNull();
    const env = parseServerEnv(vars({
      GOSHO_KEY: KEY,
      LINE_CHANNEL_SECRET: " s ",
      LINE_CHANNEL_ACCESS_TOKEN: "t\n",
    }));
    expect(env.line).toEqual({ channelSecret: "s", accessToken: "t", liffId: null });
  });

  test("LINE_LIFF_ID is read only when it looks like a LIFF ID", () => {
    const line = (liff: string) =>
      parseServerEnv(vars({
        GOSHO_KEY: KEY,
        LINE_CHANNEL_SECRET: "s",
        LINE_CHANNEL_ACCESS_TOKEN: "t",
        LINE_LIFF_ID: liff,
      })).line;
    expect(line(" 1657123456-AbCdEfGh ")?.liffId).toBe("1657123456-AbCdEfGh");
    expect(line("https://liff.line.me/1657123456-AbCdEfGh")?.liffId).toBeNull();
    expect(
      parseServerEnv(vars({ GOSHO_KEY: KEY, LINE_LIFF_ID: "1657123456-AbCdEfGh" })).line,
    ).toBeNull();
  });

  test("APP_ORIGIN is optional and loses a trailing slash", () => {
    expect(parseServerEnv(vars({})).appOrigin).toBeNull();
    expect(
      parseServerEnv(vars({ APP_ORIGIN: "https://gosho.example.org/" })).appOrigin,
    ).toBe("https://gosho.example.org");
  });

  test("dev switches never work in production", () => {
    const env = parseServerEnv(vars({
      NODE_ENV: "production",
      GOSHO_DEV_LOGIN: "1",
      GOSHO_DEV_OUTBOX: "1",
    }));
    expect(env.dev).toEqual({ login: false, outbox: false });
  });

  test("Cloudflare Access turns on only with all three settings", () => {
    expect(parseServerEnv(vars({ GOSHO_KEY: KEY })).access).toBeNull();
    const env = parseServerEnv(vars({
      GOSHO_KEY: KEY,
      ACCESS_TEAM_DOMAIN: "myteam",
      ACCESS_AUD: "aud",
      OWNER_EMAIL: "me@example.com",
    }));
    expect(env.access).toEqual({
      teamDomain: "https://myteam.cloudflareaccess.com",
      audience: "aud",
      ownerEmail: "me@example.com",
    });
    expect(parseServerEnv(vars({ ACCESS_AUD: "aud" })).accessProblem).toBe("incomplete");
  });

  test("email turns on with a Resend key and uses the test sender by default", () => {
    const env = parseServerEnv(vars({ RESEND_API_KEY: " re_123 " }));
    expect(env.email).toEqual({
      provider: "resend",
      apiKey: "re_123",
      from: RESEND_TEST_SENDER,
      usingTestSender: true,
    });
  });

  test("EMAIL_FROM replaces the test sender", () => {
    const env = parseServerEnv(vars({
      RESEND_API_KEY: "re_123",
      EMAIL_FROM: "御書 <gosho@mail.example.org>",
    }));
    expect(env.email?.from).toBe("御書 <gosho@mail.example.org>");
    expect(env.email?.usingTestSender).toBe(false);
    expect(parseServerEnv(vars({ EMAIL_FROM: "x@example.org" })).email).toBeNull();
  });
});
