import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import {
  consumeLinkToken,
  createLinkToken,
  telegramStartUrl,
  unlinkChat,
  unlinkTelegram,
} from "./link";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-11-16T08:00:00Z");
const plusMinutes = (date: Date, minutes: number) =>
  new Date(date.getTime() + minutes * 60_000);
const chat = { chatId: "555", displayName: "@alice" };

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

const telegramRow = (memberId: string) =>
  client.contactChannel.findUnique({
    where: { memberId_type: { memberId, type: "TELEGRAM" } },
  });

test("link tokens fit Telegram's start parameter and are stored hashed", async () => {
  const token = await createLinkToken(client, "m1", now);
  expect(token).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  const rows = await client.channelLinkToken.findMany();
  expect(rows).toHaveLength(1);
  expect(rows[0]!.tokenHash).not.toBe(token);
  expect(rows[0]!.expiresAt).toEqual(plusMinutes(now, 15));
});

test("telegramStartUrl builds the deep link", () => {
  expect(telegramStartUrl("gosho_bot", "abc_-")).toBe(
    "https://t.me/gosho_bot?start=abc_-",
  );
});

test("a token links once and expires after 15 minutes", async () => {
  const stale = await createLinkToken(client, "m1", now);
  expect(
    await consumeLinkToken(client, stale, chat, plusMinutes(now, 16)),
  ).toBe("invalid");
  const token = await createLinkToken(client, "m1", now);
  expect(await consumeLinkToken(client, token, chat, now)).toBe("linked");
  expect(await consumeLinkToken(client, token, chat, now)).toBe("invalid");
  expect(await telegramRow("m1")).toMatchObject({
    address: "555",
    displayName: "@alice",
    enabled: true,
    disabledReason: null,
  });
});

test("an unknown token is invalid", async () => {
  expect(await consumeLinkToken(client, "nope", chat, now)).toBe("invalid");
});

test("a token of another channel type is invalid", async () => {
  const token = await createLinkToken(client, "m1", now);
  await client.channelLinkToken.updateMany({ data: { type: "EMAIL" } });
  expect(await consumeLinkToken(client, token, chat, now)).toBe("invalid");
  expect(await telegramRow("m1")).toBeNull();
});

test("a chat linked to someone else moves to the token holder", async () => {
  await consumeLinkToken(
    client,
    await createLinkToken(client, "m1", now),
    chat,
    now,
  );
  await consumeLinkToken(
    client,
    await createLinkToken(client, "m2", now),
    chat,
    now,
  );
  expect(await telegramRow("m1")).toBeNull();
  expect(await telegramRow("m2")).toMatchObject({ address: "555" });
});

test("relinking replaces the holder's previous chat and re-enables the channel", async () => {
  await client.contactChannel.create({
    data: {
      memberId: "m1",
      type: "TELEGRAM",
      address: "old",
      enabled: false,
      disabledReason: "BLOCKED",
    },
  });
  const token = await createLinkToken(client, "m1", now);
  expect(await consumeLinkToken(client, token, chat, now)).toBe("linked");
  expect(await telegramRow("m1")).toMatchObject({
    address: "555",
    enabled: true,
    disabledReason: null,
  });
});

test("linking the first offered channel restarts the reading timer", async () => {
  const later = plusMinutes(now, 600);
  const token = await createLinkToken(client, "m1", later);
  await consumeLinkToken(client, token, chat, later);
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .readyAt,
  ).toEqual(later);
});

test("linking restarts the reminder clock of an open delivery", async () => {
  const sample = await sampleDelivery("m1");
  const later = plusMinutes(now, 600);
  const token = await createLinkToken(client, "m1", later);
  await consumeLinkToken(client, token, chat, later);
  expect(
    (await client.delivery.findUniqueOrThrow({ where: { id: sample } }))
      .reminderBaseAt,
  ).toEqual(later);
});

test("linking does not reset timers when a channel was already enabled", async () => {
  await client.contactChannel.create({
    data: { memberId: "m1", type: "TELEGRAM", address: "old", enabled: true },
  });
  const before = (
    await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } })
  ).readyAt;
  const later = plusMinutes(now, 600);
  const token = await createLinkToken(client, "m1", later);
  await consumeLinkToken(client, token, chat, later);
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .readyAt,
  ).toEqual(before);
});

test("unlinkTelegram removes only that member's channel", async () => {
  await consumeLinkToken(
    client,
    await createLinkToken(client, "m1", now),
    chat,
    now,
  );
  await consumeLinkToken(
    client,
    await createLinkToken(client, "m2", now),
    { chatId: "666", displayName: null },
    now,
  );
  await unlinkTelegram(client, "m1");
  expect(await telegramRow("m1")).toBeNull();
  expect(await telegramRow("m2")).not.toBeNull();
});

test("unlinkChat reports whether a link existed", async () => {
  await consumeLinkToken(
    client,
    await createLinkToken(client, "m1", now),
    chat,
    now,
  );
  expect(await unlinkChat(client, "555")).toBe(true);
  expect(await unlinkChat(client, "555")).toBe(false);
  expect(await telegramRow("m1")).toBeNull();
});

async function sampleDelivery(memberId: string): Promise<string> {
  const { importContent, sampleContent } =
    await import("~/gosho-db/content");
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
  const reading = await client.reading.findFirstOrThrow();
  const delivery = await client.delivery.create({
    data: {
      memberId,
      readingId: reading.id,
      paragraphIds: reading.paragraphIds,
      sentAt: now,
      reminderBaseAt: now,
    },
  });
  return delivery.id;
}
