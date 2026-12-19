import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { emailReceiving, stopEmail } from "./stopEmail";

const now = new Date("2026-11-18T12:00:00+08:00");

let database: TestDatabase;

beforeAll(async () => {
  database = await startTestDatabase();
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(database.client);
  await database.client.subscriber.create({
    data: { memberId: "m1", lastVerifiedAt: now },
  });
  await database.client.contactChannel.createMany({
    data: [
      {
        memberId: "m1",
        type: "EMAIL",
        address: "a@example.com",
        enabled: true,
      },
      { memberId: "m1", type: "TELEGRAM", address: "555", enabled: true },
    ],
  });
});

const channel = (type: "EMAIL" | "TELEGRAM") =>
  database.client.contactChannel.findUniqueOrThrow({
    where: { memberId_type: { memberId: "m1", type } },
  });

test("stopping email turns off only the email channel", async () => {
  await stopEmail(database.client, "m1");

  expect(await channel("EMAIL")).toMatchObject({
    enabled: false,
    disabledReason: null,
  });
  expect(await channel("TELEGRAM")).toMatchObject({ enabled: true });
  expect(
    await database.client.subscriber.findUniqueOrThrow({
      where: { memberId: "m1" },
    }),
  ).toMatchObject({ status: "ACTIVE" });
});

test("stopping email again, or for a member without an email channel, is harmless", async () => {
  await stopEmail(database.client, "m1");
  await stopEmail(database.client, "m1");
  await stopEmail(database.client, "nobody");
  expect(await channel("EMAIL")).toMatchObject({ enabled: false });
});

test("emailReceiving tells whether email is still on, without changing it", async () => {
  expect(await emailReceiving(database.client, "m1")).toBe(true);
  expect(await channel("EMAIL")).toMatchObject({ enabled: true });
  await stopEmail(database.client, "m1");
  expect(await emailReceiving(database.client, "m1")).toBe(false);
  expect(await emailReceiving(database.client, "nobody")).toBe(false);
});
