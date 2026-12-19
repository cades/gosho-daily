import { createHmac } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { OWNER_ID } from "~/auth/owner";
import { readSession } from "~/auth/session";

import type { PrismaClient } from "~/gosho-db";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { completeMiniAppLogin } from "./miniAppLogin";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-11-17T09:00:00Z");
const BOT_TOKEN = "123:test-token";
const SESSION_SECRET = "s".repeat(32);

function initDataFor(telegramUserId: number): string {
  const params = new URLSearchParams({
    user: JSON.stringify({ id: telegramUserId }),
    auth_date: String(now.getTime() / 1000 - 60),
  });
  const check = [...params.entries()]
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(BOT_TOKEN).digest();
  params.set("hash", createHmac("sha256", secret).update(check).digest("hex"));
  return params.toString();
}

const login = (initData: string, returnTo?: string) =>
  completeMiniAppLogin(
    { client, botToken: BOT_TOKEN, sessionSecret: SESSION_SECRET, now },
    { initData, returnTo },
  );

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await client.subscriber.create({
    data: {
      memberId: OWNER_ID,
      lastVerifiedAt: new Date("2026-01-01T00:00:00Z"),
    },
  });
  await client.contactChannel.create({
    data: { memberId: OWNER_ID, type: "TELEGRAM", address: "555", enabled: true },
  });
});

test("the owner's linked Telegram account gets the owner's session", async () => {
  const outcome = await login(initDataFor(555), "/r/901/9-1-1");
  expect(outcome).toMatchObject({ kind: "ok", redirectTo: "/r/901/9-1-1" });
  if (outcome.kind !== "ok") throw new Error("unreachable");
  expect(await readSession(outcome.sessionToken, SESSION_SECRET, now)).toEqual({
    memberId: OWNER_ID,
  });
});

test("an unsafe return path falls back to the home page", async () => {
  expect(await login(initDataFor(555), "//evil.example")).toMatchObject({
    kind: "ok",
    redirectTo: "/",
  });
});

test("a Telegram user who never linked the bot is told so", async () => {
  expect(await login(initDataFor(777))).toEqual({ kind: "not-linked" });
});

test("data that fails verification is rejected before any lookup", async () => {
  const tampered = initDataFor(555).replace("555", "556");
  expect(await login(tampered)).toEqual({ kind: "invalid" });
});

test("a Telegram account linked to anyone but the owner opens nothing", async () => {
  await client.contactChannel.create({
    data: { memberId: "someone-else", type: "TELEGRAM", address: "888", enabled: true },
  });
  expect(await login(initDataFor(888))).toEqual({ kind: "not-linked" });
});
