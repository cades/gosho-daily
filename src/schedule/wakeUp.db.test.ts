import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";
import { FETCH_DEFAULTS, fetchStep } from "~/official/fetch";
import { slotOn } from "~/time/taipei";

import { SEND_MINUTE_STEP } from "./rules";
import { cronPathsDue } from "./wakeUp";

const FETCH = "/api/cron/fetch";
const TICK = "/api/cron/tick";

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

const due = (at: Date) => cronPathsDue(database.d1, at);

async function finishFetching() {
  await database.client.setting.create({
    data: {
      key: "officialFetch",
      value: JSON.stringify({
        status: "done",
        pagesDone: 2690,
        finishedAt: "2026-12-19T10:48:26.714Z",
      }),
    },
  });
}

test("a new site fetches the 御書 every minute", async () => {
  expect(await due(new Date("2026-12-19T08:01:00Z"))).toEqual([FETCH]);
  expect(await due(new Date("2026-12-19T08:02:00Z"))).toEqual([FETCH]);
});

test("once the whole book is in, most minutes have nothing to do", async () => {
  await finishFetching();
  expect(await due(new Date("2026-12-19T08:01:00Z"))).toEqual([]);
  expect(await due(new Date("2026-12-19T08:59:00Z"))).toEqual([]);
});

test("after a failed request, fetching waits until it is time to try again", async () => {
  const failedAt = new Date("2026-12-19T08:01:00Z");
  await fetchStep(
    database.client,
    async () => {
      throw new Error("HTTP 503");
    },
    failedAt,
  );
  expect(await due(new Date("2026-12-19T08:02:00Z"))).toEqual([]);
  expect(
    await due(new Date(failedAt.getTime() + FETCH_DEFAULTS.retryAfterMs)),
  ).toEqual([FETCH]);
});

test("every send time the owner can choose is looked at on time", async () => {
  await finishFetching();
  for (let minute = 0; minute < 24 * 60; minute += SEND_MINUTE_STEP)
    expect(await due(slotOn("2026-12-20", minute))).toEqual([TICK]);
});

test("notices that failed get another try every ten minutes", async () => {
  await finishFetching();
  const hour = Array.from(
    { length: 60 },
    (_, minute) => new Date(Date.UTC(2026, 11, 19, 8, minute)),
  );
  const ticks = [];
  for (const at of hour)
    if ((await due(at)).includes(TICK)) ticks.push(at.getUTCMinutes());
  expect(ticks).toEqual([0, 10, 20, 30, 40, 50]);
});

test("a run that starts a few seconds late still belongs to its minute", async () => {
  await finishFetching();
  expect(await due(new Date("2026-12-19T08:30:09.500Z"))).toEqual([TICK]);
});

test("fetching and sending can fall in the same minute", async () => {
  expect(await due(new Date("2026-12-19T08:10:00Z"))).toEqual([FETCH, TICK]);
});
