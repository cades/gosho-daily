import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { unstable_readConfig } from "wrangler";

import { startTestDatabase } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";
import { startFetching } from "~/official/startFetching";

import { SEND_MINUTE_STEP } from "./rules";
import { wakeUp } from "./wakeUp";

let database: TestDatabase;
beforeAll(async () => {
  database = await startTestDatabase();
});
afterAll(async () => {
  await database.stop();
});

test("until the whole book is in, it starts the fetch and sends what is due", async () => {
  const done: string[] = [];
  const workflow = {
    create: async () => void done.push("fetch"),
  } as unknown as Workflow;
  const wake = () =>
    wakeUp({
      startFetching: () => startFetching(database.d1, workflow),
      sendDue: async () => void done.push("send"),
    });

  await wake();
  expect(done).toEqual(["fetch", "send"]);

  await database.client.setting.create({
    data: { key: "officialFetch", value: JSON.stringify({ status: "done" }) },
  });
  await wake();
  expect(done).toEqual(["fetch", "send", "send"]);
});

test("notices still go out when the fetch cannot be started", async () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  const sendDue = vi.fn(async () => {});
  await wakeUp({
    startFetching: async () => {
      throw new Error("rate limited");
    },
    sendDue,
  });
  expect(sendDue).toHaveBeenCalledOnce();
  expect(logged).toHaveBeenCalled();
  logged.mockRestore();
});

test("the Cron Trigger fires at every send time the owner can choose", () => {
  const { triggers } = unstable_readConfig({
    config: fileURLToPath(new URL("../../wrangler.jsonc", import.meta.url)),
  });
  const everyMinutes = Number(triggers.crons?.join().match(/^\*\/(\d+) \* \* \* \*$/)?.[1]);
  expect(SEND_MINUTE_STEP % everyMinutes).toBe(0);
});
