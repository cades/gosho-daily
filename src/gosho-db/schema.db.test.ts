import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import type { PrismaClient } from "./index";
import { startTestDatabase, truncateAll } from "./testing";
import type { TestDatabase } from "./testing";

let db: TestDatabase;

beforeAll(async () => {
  db = await startTestDatabase();
});

afterAll(async () => {
  await db.stop();
});

beforeEach(async () => {
  await truncateAll(db.client);
});

async function seedReading(client: PrismaClient, readingId: string) {
  await client.gosho.create({
    data: {
      id: "G1",
      title: "測試御書",
      aliases: [],
      volume: 1,
      firstPage: 1,
      lastPage: 2,
      writtenText: "測試",
      writtenPrecision: "day",
      writtenLeapMonth: false,
      age: "測試",
      recipient: "測試",
      summary: "測試",
      background: "測試",
      outline: [],
      terms: [],
      sutraQuotes: [],
      links: [],
      status: "APPROVED",
    },
  });
  await client.paragraph.create({
    data: {
      id: "1-1-1",
      goshoId: "G1",
      order: 1,
      volume: 1,
      page: 1,
      pages: [1],
      classical: "測試文言一",
      vernacular: "測試白話一",
    },
  });
  await client.reading.create({
    data: {
      id: readingId,
      goshoId: "G1",
      seq: 1,
      firstParagraphId: "1-1-1",
      lastParagraphId: "1-1-1",
      paragraphIds: ["1-1-1"],
      pageCount: 1,
    },
  });
}

test("lists are stored as JSON and read back as arrays", async () => {
  await seedReading(db.client, "R1");
  const reading = await db.client.reading.findUniqueOrThrow({
    where: { id: "R1" },
  });
  expect(reading.paragraphIds).toEqual(["1-1-1"]);
  const paragraph = await db.client.paragraph.findUniqueOrThrow({
    where: { id: "1-1-1" },
  });
  expect(paragraph.pages).toEqual([1]);
});

test("a list column left out of a create defaults to an empty array", async () => {
  await seedReading(db.client, "R1");
  const gosho = await db.client.gosho.findUniqueOrThrow({ where: { id: "G1" } });
  expect(gosho.recipientPeople).toEqual([]);
});

test("a member can have only one open delivery", async () => {
  await seedReading(db.client, "R1");
  const base = {
    memberId: "m1",
    readingId: "R1",
    paragraphIds: ["1-1-1"],
    sentAt: new Date(),
    reminderBaseAt: new Date(),
  };
  await db.client.delivery.create({ data: base });
  await expect(db.client.delivery.create({ data: base })).rejects.toThrow();
  await db.client.delivery.create({
    data: { ...base, outcome: "COMPLETED" },
  });
});

test("keeps one daily practice row per member and day", async () => {
  const row = { memberId: "m1", day: "2026-11-17" };
  await db.client.dailyPractice.create({ data: row });
  await expect(
    db.client.dailyPractice.create({ data: row }),
  ).rejects.toMatchObject({
    code: "P2002",
  });
});
