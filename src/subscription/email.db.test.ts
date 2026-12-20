import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import {
  UNVERIFIED,
  confirmEmail,
  normalizeAddress,
  pendingAddress,
  removeEmail,
  startEmailVerification,
} from "./email";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-12-19T08:00:00Z");
const plusHours = (date: Date, hours: number) =>
  new Date(date.getTime() + hours * 3_600_000);

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await client.subscriber.createMany({
    data: [
      { memberId: "m1", lastVerifiedAt: now },
      { memberId: "m2", lastVerifiedAt: now },
    ],
  });
});

const emailRow = (memberId: string) =>
  client.contactChannel.findUnique({
    where: { memberId_type: { memberId, type: "EMAIL" } },
  });

async function start(memberId = "m1", address = "me@example.org", at = now) {
  const result = await startEmailVerification(client, memberId, address, at);
  if (result.status !== "started") throw new Error(result.status);
  return result.token;
}

test("addresses are trimmed, lowercased and checked", () => {
  expect(normalizeAddress("  Me@Example.ORG ")).toBe("me@example.org");
  expect(normalizeAddress("not an address")).toBeNull();
  expect(normalizeAddress(null)).toBeNull();
});

test("a new address waits, off, until its link is used", async () => {
  const token = await start();
  expect(await emailRow("m1")).toMatchObject({
    address: "me@example.org",
    enabled: false,
    disabledReason: UNVERIFIED,
  });
  const [stored] = await client.channelLinkToken.findMany();
  expect(stored!.tokenHash).not.toBe(token);
  expect(stored!.expiresAt).toEqual(plusHours(now, 24));
  expect(await pendingAddress(client, token, now)).toBe("me@example.org");
});

test("the link turns the address on once, within 24 hours", async () => {
  const stale = await start();
  expect(await confirmEmail(client, stale, plusHours(now, 25))).toBe("invalid");

  const token = await start();
  expect(await pendingAddress(client, stale, now)).toBeNull();
  expect(await confirmEmail(client, stale, now)).toBe("invalid");
  expect(await confirmEmail(client, token, now)).toBe("verified");
  expect(await confirmEmail(client, token, now)).toBe("invalid");
  expect(await pendingAddress(client, token, now)).toBeNull();
  expect(await emailRow("m1")).toMatchObject({
    enabled: true,
    disabledReason: null,
  });
});

test("a Telegram token is no email link", async () => {
  const token = await start();
  await client.channelLinkToken.updateMany({ data: { type: "TELEGRAM" } });
  expect(await confirmEmail(client, token, now)).toBe("invalid");
});

test("another member's address can't be taken", async () => {
  await start("m1");
  expect(
    await startEmailVerification(client, "m2", "me@example.org", now),
  ).toEqual({ status: "taken" });
  expect(await emailRow("m2")).toBeNull();
});

test("sending the check again keeps a confirmed address on", async () => {
  await confirmEmail(client, await start(), now);
  await start();
  expect(await emailRow("m1")).toMatchObject({
    enabled: true,
    disabledReason: null,
  });
});

test("a different address replaces the old one and waits for its link", async () => {
  await confirmEmail(client, await start(), now);
  await start("m1", "new@example.org");
  expect(await emailRow("m1")).toMatchObject({
    address: "new@example.org",
    enabled: false,
    disabledReason: UNVERIFIED,
  });
});

test("confirming the first channel restarts the reading timer", async () => {
  const later = plusHours(now, 10);
  await confirmEmail(client, await start("m1", "me@example.org", later), later);
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .readyAt,
  ).toEqual(later);
});

test("removing the address drops the channel and its link", async () => {
  const token = await start();
  await removeEmail(client, "m1");
  expect(await emailRow("m1")).toBeNull();
  expect(await client.channelLinkToken.count()).toBe(0);
  expect(await confirmEmail(client, token, now)).toBe("invalid");
});
