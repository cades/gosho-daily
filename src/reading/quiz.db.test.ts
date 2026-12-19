import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { importContent, sampleContentV2 } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { pickQuestion, pickQuestionOrNull } from "./quiz";

let database: TestDatabase;
let client: PrismaClient;

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await importContent(client, sampleContentV2(), {
    allowUnapproved: true,
    force: false,
  });
});

test("picks among the candidates by the random value", async () => {
  const first = await pickQuestion(client, "902@9-2-1", () => 0);
  expect(first?.id).toBe("2010-三級/1/1");
  expect(first?.kind).toBe("fill");

  const last = await pickQuestion(client, "902@9-2-1", () => 0.99);
  expect(last).toMatchObject({
    id: "2026-任用/1/1",
    kind: "choice",
    answerIndex: 0,
    goshoTitle: "測試篇二",
  });
});

test("returns the only question of a reading", async () => {
  const question = await pickQuestion(client, "902@9-3-1", () => 0.99);
  expect(question?.id).toBe("2010-三級/1/1");
});

test("returns null for a reading without questions", async () => {
  expect(await pickQuestion(client, "901@9-1-1")).toBeNull();
});

test("returns null when the reading is retired", async () => {
  await client.reading.update({
    where: { id: "902@9-3-1" },
    data: { retiredAt: new Date() },
  });
  expect(await pickQuestion(client, "902@9-3-1")).toBeNull();
});

test("pickQuestionOrNull swallows query failures and logs them", async () => {
  const failing = {
    examQuestionReading: {
      findMany: () => Promise.reject(new Error("db down")),
    },
  } as unknown as PrismaClient;
  const log = vi.fn();

  expect(await pickQuestionOrNull(failing, "902@9-2-1", log)).toBeNull();
  expect(log).toHaveBeenCalledTimes(1);
  expect(log.mock.calls[0][0]).toContain("pickQuestion");
});
