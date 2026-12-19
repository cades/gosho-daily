import { fileURLToPath } from "node:url";
import { expect, test, vi } from "vitest";
import { unstable_readConfig } from "wrangler";

import { SEND_MINUTE_STEP } from "./rules";
import { wakeUp } from "./wakeUp";

test("each time it sees to the fetch and sends what is due", async () => {
  const done: string[] = [];
  await wakeUp({
    startFetching: async () => void done.push("fetch"),
    sendDue: async () => void done.push("send"),
  });
  expect(done).toEqual(["fetch", "send"]);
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
