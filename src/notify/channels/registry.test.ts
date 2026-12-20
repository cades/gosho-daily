import { beforeEach, expect, test, vi } from "vitest";

import { channelRegistry, mailSender } from "./registry";

let env: {
  dev: { outbox: boolean };
  telegram: { botToken: string } | null;
  email: {
    provider: "resend";
    apiKey: string;
    from: string;
    usingTestSender: boolean;
  } | null;
  line: { accessToken: string } | null;
};
vi.mock("~/env", () => ({ getServerEnv: () => env }));

const resend = {
  provider: "resend" as const,
  apiKey: "re_key",
  from: "me <onboarding@resend.dev>",
  usingTestSender: true,
};

beforeEach(() => {
  env = { dev: { outbox: false }, telegram: null, email: null, line: null };
});

test("no channels without configuration", () => {
  expect(channelRegistry()).toEqual({});
  expect(mailSender()).toBeNull();
});

test("Telegram is registered when the bot is configured", () => {
  env.telegram = { botToken: "t" };
  expect(Object.keys(channelRegistry())).toEqual(["TELEGRAM"]);
});

test("email is registered when a mail service is configured", () => {
  env.email = resend;
  expect(Object.keys(channelRegistry())).toEqual(["EMAIL"]);
  expect(mailSender()).not.toBeNull();
});

test("LINE is registered when the account is configured", () => {
  env.line = { accessToken: "t" };
  expect(Object.keys(channelRegistry())).toEqual(["LINE"]);
});

test("dev outbox wins over the real bot and mail service", () => {
  env = {
    dev: { outbox: true },
    telegram: { botToken: "t" },
    email: resend,
    line: { accessToken: "t" },
  };
  expect(Object.keys(channelRegistry())).toEqual(["TELEGRAM", "EMAIL", "LINE"]);
  expect(mailSender()).not.toBeNull();
});
