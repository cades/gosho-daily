import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { recordLogin } from "./recordLogin";

const t1 = new Date("2026-11-16T07:00:00+08:00");
const t2 = new Date("2026-11-17T07:00:00+08:00");

let database: TestDatabase;

beforeAll(async () => {
  database = await startTestDatabase();
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(database.client);
});

test("the first login creates the subscriber, not yet onboarded", async () => {
  await recordLogin(database.client, "owner", t1);
  expect(
    await database.client.subscriber.findUniqueOrThrow({
      where: { memberId: "owner" },
    }),
  ).toMatchObject({ onboardedAt: null, lastVerifiedAt: t1 });
  expect(await database.client.contactChannel.count()).toBe(0);
});

test("a later login only refreshes lastVerifiedAt", async () => {
  await recordLogin(database.client, "owner", t1);
  await database.client.subscriber.update({
    where: { memberId: "owner" },
    data: { intervalDays: 3, sendMinute: 600, onboardedAt: t1 },
  });
  await recordLogin(database.client, "owner", t2);
  expect(
    await database.client.subscriber.findUniqueOrThrow({
      where: { memberId: "owner" },
    }),
  ).toMatchObject({
    intervalDays: 3,
    sendMinute: 600,
    onboardedAt: t1,
    lastVerifiedAt: t2,
  });
});
