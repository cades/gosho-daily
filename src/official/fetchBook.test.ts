import { expect, test } from "vitest";

import { FETCH_DEFAULTS, type FetchStepResult } from "./fetch";
import { REST_BETWEEN_BATCHES_MS, fetchBook } from "./fetchBook";
import type { FetchState } from "./fetchState";

const state: FetchState = {
  status: "running",
  next: { volume: "1", page: 6 },
  pagesDone: 5,
};
const fetched: FetchStepResult = { action: "fetched", pages: 5, state };
const failed: FetchStepResult = { action: "failed", error: "HTTP 503", state };
const waiting: FetchStepResult = { action: "waiting", until: 0 };
const done: FetchStepResult = { action: "done" };

async function runWith(batches: FetchStepResult[]) {
  const left = [...batches];
  const log: string[] = [];
  await fetchBook({
    fetchPages: async () => {
      const batch = left.shift();
      if (!batch) throw new Error("asked for a batch after the book was done");
      log.push(batch.action);
      return batch;
    },
    rest: async (ms) => {
      log.push(`rest ${ms}`);
    },
  });
  return log;
}

const shortRest = `rest ${REST_BETWEEN_BATCHES_MS}`;
const longRest = `rest ${FETCH_DEFAULTS.retryAfterMs}`;

test("fetches batch after batch with a short rest between, and ends when the book is done", async () => {
  expect(await runWith([fetched, fetched, done])).toEqual([
    "fetched",
    shortRest,
    "fetched",
    shortRest,
    "done",
  ]);
});

test("a book that is already done ends at once", async () => {
  expect(await runWith([done])).toEqual(["done"]);
});

test("after a failed request it rests until the site may be asked again, then goes on", async () => {
  expect(await runWith([failed, fetched, done])).toEqual([
    "failed",
    longRest,
    "fetched",
    shortRest,
    "done",
  ]);
});

test("started while a failed request is still waiting, it waits too", async () => {
  expect(await runWith([waiting, done])).toEqual(["waiting", longRest, "done"]);
});

test("asks the site for about 20 pages a minute at most", () => {
  const batchMs = (FETCH_DEFAULTS.pagesPerRun - 1) * FETCH_DEFAULTS.delayMs;
  const pagesAMinute =
    (FETCH_DEFAULTS.pagesPerRun * 60_000) / (batchMs + REST_BETWEEN_BATCHES_MS);
  expect(pagesAMinute).toBeGreaterThan(18);
  expect(pagesAMinute).toBeLessThan(22);
});
