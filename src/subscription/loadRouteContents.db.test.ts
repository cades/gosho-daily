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

import { loadRouteContents } from "./loadRouteContents";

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

async function handOver(memberId: string, readingId: string) {
  await client.delivery.create({
    data: {
      memberId,
      readingId,
      routeId: "sample",
      paragraphIds: [],
      sentAt: now,
      reminderBaseAt: now,
    },
  });
}

test("lists a route's readings by gosho in route order", async () => {
  expect(await loadRouteContents(client, "m1", "sample")).toEqual({
    title: "測試路線",
    total: 2,
    groups: [
      {
        goshoId: "901",
        goshoTitle: "測試篇一",
        steps: [
          {
            readingId: "901@9-1-1",
            seq: 1,
            title: null,
            read: false,
            current: false,
          },
        ],
      },
      {
        goshoId: "902",
        goshoTitle: "測試篇二",
        steps: [
          {
            readingId: "902@9-2-1",
            seq: 1,
            title: null,
            read: false,
            current: false,
          },
        ],
      },
    ],
  });
});

test("marks only this member's finished readings as read", async () => {
  await completeReading(client, "m1", "901@9-1-1", now);

  const mine = await loadRouteContents(client, "m1", "sample");
  const theirs = await loadRouteContents(client, "m2", "sample");

  expect(mine?.groups[0]?.steps[0]?.read).toBe(true);
  expect(theirs?.groups[0]?.steps[0]?.read).toBe(false);
});

test("marks the reading this member has in hand", async () => {
  await handOver("m1", "902@9-2-1");

  const mine = await loadRouteContents(client, "m1", "sample");
  const theirs = await loadRouteContents(client, "m2", "sample");

  expect(mine?.groups[1]?.steps[0]?.current).toBe(true);
  expect(theirs?.groups[1]?.steps[0]?.current).toBe(false);
});

test("returns null for a route that does not exist or was retired", async () => {
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: true,
  });

  expect(await loadRouteContents(client, "m1", "missing")).toBeNull();
  expect(await loadRouteContents(client, "m1", "sample-2")).toBeNull();
});
