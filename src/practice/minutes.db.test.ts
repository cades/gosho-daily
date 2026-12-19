import { afterAll, beforeAll, expect, it } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { loadReadingMinutes } from "./minutes";

const minutesOf = async (id: string) =>
  loadReadingMinutes(
    client,
    await client.reading.findUniqueOrThrow({ where: { id } }),
  );

let database: TestDatabase;
let client: PrismaClient;

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
});
afterAll(async () => {
  await database.stop();
});

it("estimates from every paragraph of the reading, its gosho's background or figures, the reading's own figures and its cards", async () => {
  await client.paragraph.update({
    where: { id: "9-2-1" },
    data: { classical: "原".repeat(300), vernacular: "白".repeat(1500) },
  });
  await client.paragraph.update({
    where: { id: "9-2-2" },
    data: { classical: "文".repeat(200), vernacular: "話".repeat(900) },
  });

  await client.gosho.update({
    where: { id: "902" },
    data: {
      summary: "概".repeat(200),
      background: "景".repeat(600),
      writtenAtPlace: "身延",
    },
  });

  expect(await minutesOf("902@9-2-1")).toEqual({
    vernacular: 18,
    both: 20,
  });

  await client.gosho.update({
    where: { id: "902" },
    data: { figureChars: 100 },
  });
  expect(await minutesOf("902@9-2-1")).toEqual({
    vernacular: 15,
    both: 18,
  });

  await client.reading.update({
    where: { id: "902@9-2-1" },
    data: { figureChars: 200 },
  });
  expect(await minutesOf("902@9-2-1")).toEqual({
    vernacular: 16,
    both: 19,
  });
});
