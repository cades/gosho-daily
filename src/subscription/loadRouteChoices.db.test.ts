import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { completeReading } from "~/progress/complete";

import type { PrismaClient } from "~/gosho-db";
import {
  importContent,
  sampleContent,
  sampleContentRecut,
} from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { loadRouteChoices } from "./loadRouteChoices";

let database: TestDatabase;
let client: PrismaClient;
const now = new Date("2026-11-17T00:00:00Z");

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
});

test("lists live routes in order with their size and nothing read yet", async () => {
  expect(await loadRouteChoices(client, "m1")).toEqual([
    {
      id: "sample",
      title: "測試路線",
      description: "測試路線說明",
      total: 2,
      done: 0,
    },
    {
      id: "sample-2",
      title: "測試路線二",
      description: "測試路線二說明",
      total: 1,
      done: 0,
    },
  ]);
});

test("counts only this member's finished readings", async () => {
  await completeReading(client, "m1", "901@9-1-1", now);

  const mine = await loadRouteChoices(client, "m1");
  const theirs = await loadRouteChoices(client, "m2");

  expect(mine.find((route) => route.id === "sample")?.done).toBe(1);
  expect(theirs.find((route) => route.id === "sample")?.done).toBe(0);
});

test("leaves out routes retired by a later import", async () => {
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: true,
  });

  const ids = (await loadRouteChoices(client, "m1")).map((route) => route.id);
  expect(ids).not.toContain("sample-2");
});
