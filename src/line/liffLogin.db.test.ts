import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { OWNER_ID } from "~/auth/owner";
import { readSession } from "~/auth/session";

import type { PrismaClient } from "~/gosho-db";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { completeLiffLogin } from "./liffLogin";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-12-21T09:00:00Z");
const SESSION_SECRET = "s".repeat(32);

const tokens: Record<string, string> = { "owner-token": "U-owner", "other-token": "U-other" };
const login = (idToken: string, returnTo?: string) =>
  completeLiffLogin(
    {
      client,
      sessionSecret: SESSION_SECRET,
      now,
      verify: async (token) => tokens[token] ?? null,
    },
    { idToken, returnTo },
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
  await client.contactChannel.create({
    data: { memberId: OWNER_ID, type: "LINE", address: "U-owner", enabled: true },
  });
});

test("the owner's linked LINE account gets a session and the page", async () => {
  const outcome = await login("owner-token", "/r/901");
  expect(outcome).toMatchObject({ kind: "ok", redirectTo: "/r/901" });
  if (outcome.kind !== "ok") return;
  expect(await readSession(outcome.sessionToken, SESSION_SECRET, now)).toMatchObject({
    memberId: OWNER_ID,
  });
});

test("another LINE account is refused", async () => {
  expect(await login("other-token")).toEqual({ kind: "not-linked" });
});

test("a token LINE does not vouch for is refused", async () => {
  expect(await login("forged")).toEqual({ kind: "invalid" });
});

test("a return address off this site is replaced", async () => {
  expect(await login("owner-token", "https://evil.example")).toMatchObject({
    kind: "ok",
    redirectTo: "/",
  });
});
