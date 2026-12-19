import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import type { FetchState } from "./fetchState";
import { startFetching } from "./startFetching";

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

type Status = InstanceStatus["status"];

/** Keeps runs by id as Cloudflare Workflows does, and refuses an id in use. */
function fakeWorkflow(existing?: Status) {
  const runs = new Map<string, Status>();
  const log: string[] = [];
  const handle = (id: string) => ({
    id,
    status: async () => ({ status: runs.get(id)! }),
    restart: async () => {
      log.push("restart");
      runs.set(id, "running");
    },
  });
  const workflow = {
    create: async ({ id }: { id: string }) => {
      if (existing) {
        runs.set(id, existing);
        existing = undefined;
      }
      if (runs.has(id))
        throw new Error("(instance.already_exists) Instance already exists");
      log.push("create");
      runs.set(id, "running");
      return handle(id);
    },
    get: async (id: string) => handle(id),
  } as unknown as Workflow;
  return { workflow, log };
}

async function storeFetchState(state: FetchState) {
  await database.client.setting.create({
    data: { key: "officialFetch", value: JSON.stringify(state) },
  });
}

test("a new site starts fetching", async () => {
  const { workflow, log } = fakeWorkflow();
  await startFetching(database.d1, workflow);
  expect(log).toEqual(["create"]);
});

test("a site upgraded halfway through the book starts fetching", async () => {
  await storeFetchState({
    status: "running",
    next: { volume: "3", page: 120 },
    pagesDone: 900,
  });
  const { workflow, log } = fakeWorkflow();
  await startFetching(database.d1, workflow);
  expect(log).toEqual(["create"]);
});

test("a site that has the whole book starts nothing", async () => {
  await storeFetchState({
    status: "done",
    pagesDone: 2690,
    finishedAt: "2026-12-19T10:48:26.714Z",
  });
  const { workflow, log } = fakeWorkflow();
  await startFetching(database.d1, workflow);
  expect(log).toEqual([]);
});

test("starting twice keeps the one run", async () => {
  const { workflow, log } = fakeWorkflow();
  await startFetching(database.d1, workflow);
  await startFetching(database.d1, workflow);
  expect(log).toEqual(["create"]);
});

test.each<Status>(["queued", "running", "waiting", "paused"])(
  "leaves a run that is %s alone",
  async (status) => {
    const { workflow, log } = fakeWorkflow(status);
    await startFetching(database.d1, workflow);
    expect(log).toEqual([]);
  },
);

test.each<Status>(["errored", "terminated", "complete"])(
  "starts again when the run is %s but the book is not done",
  async (status) => {
    const { workflow, log } = fakeWorkflow(status);
    await startFetching(database.d1, workflow);
    expect(log).toEqual(["restart"]);
  },
);

test("any other failure to start is reported", async () => {
  const workflow = {
    create: async () => {
      throw new Error("rate limited");
    },
  } as unknown as Workflow;
  await expect(startFetching(database.d1, workflow)).rejects.toThrow("rate limited");
});
