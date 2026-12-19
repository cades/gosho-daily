import { afterAll, beforeAll, expect, test } from "vitest";
import { loadBadgeEntries } from "~/badges/loadBook";
import { loadBackfillNotice } from "~/badges/notice";
import { listGoals } from "~/practice/daily";
import { loadTimeline } from "~/progress/loadTimeline";
import { createNote, loadNotesByGosho } from "~/progress/notes";

import { importContent, sampleContent } from "./content";
import { type PrismaClient, createGoshoClient } from "./index";
import { type RoundTripCounter, countRoundTrips } from "./roundTrips";
import { startTestDatabase } from "./testing";
import type { TestDatabase } from "./testing";

// The database can be an ocean away from the Worker, so each wait for it is
// time the reader sees. These limits keep pages from growing new ones.

let database: TestDatabase;
let counter: RoundTripCounter;
let client: PrismaClient;

beforeAll(async () => {
  database = await startTestDatabase();
  await importContent(database.client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
  await createNote(database.client, "m1", {
    readingId: "901@9-1-1",
    paragraphId: null,
    body: "筆記",
  });
  counter = countRoundTrips(database.d1);
  client = createGoshoClient(counter.d1);
});
afterAll(async () => {
  await client.$disconnect();
  await database.stop();
});

test.each([
  { page: "timeline", limit: 1, load: () => loadTimeline(client, "m1") },
  { page: "notes", limit: 1, load: () => loadNotesByGosho(client, "m1") },
  { page: "goals", limit: 1, load: () => listGoals(client, "m1") },
  {
    page: "badges",
    limit: 2,
    load: () =>
      Promise.all([
        loadBadgeEntries(client, "m1"),
        loadBackfillNotice(client, "m1"),
      ]),
  },
])("the $page page waits at most $limit time(s)", async ({ limit, load }) => {
  // Prisma's slow first start could split a round of queries into two trips.
  await load();
  const { trips } = await counter.measure<unknown>(load);
  expect(trips).toBeGreaterThan(0);
  expect(trips).toBeLessThanOrEqual(limit);
});
