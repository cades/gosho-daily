import { beforeEach, expect, test, vi } from "vitest";

import { channelRegistry } from "./registry";

let env: {
  dev: { outbox: boolean };
  telegram: { botToken: string } | null;
};
vi.mock("~/env", () => ({ getServerEnv: () => env }));

beforeEach(() => {
  env = { dev: { outbox: false }, telegram: null };
});

test("no channels without configuration", () => {
  expect(channelRegistry()).toEqual({});
});

test("Telegram is registered when the bot is configured", () => {
  env.telegram = { botToken: "t" };
  expect(Object.keys(channelRegistry())).toEqual(["TELEGRAM"]);
});

test("dev outbox wins over the real bot", () => {
  env = { dev: { outbox: true }, telegram: { botToken: "t" } };
  expect(Object.keys(channelRegistry())).toEqual(["TELEGRAM"]);
});
