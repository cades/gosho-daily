import { beforeEach, expect, test, vi } from "vitest";

import { POST } from "./route";

const SECRET = "c".repeat(40);
let cronSecret: string | null = SECRET;

vi.mock("~/env", () => ({
  getServerEnv: () => ({
    cronSecret,
    appOrigin: "https://gosho.example",
    actionSecret: "a".repeat(40),
  }),
}));
vi.mock("~/notify/channels/registry", () => ({ channelRegistry: () => ({}) }));
vi.mock("~/notify/context", () => ({
  buildMessageContext: vi.fn(),
}));

const dispatchEvents = vi.fn();
const retryBacklog = vi.fn();
vi.mock("~/notify/service", () => ({
  dispatchEvents: (...args: unknown[]) => dispatchEvents(...args),
  retryBacklog: (...args: unknown[]) => retryBacklog(...args),
}));
vi.mock("~/db", () => ({ db: () => ({}) }));

const runTick = vi.fn();
vi.mock("~/schedule/tick", () => ({
  runTick: (...args: unknown[]) => runTick(...args),
}));

const summary = {
  locked: true,
  newReadings: 2,
  reminders: 1,
  staleVerification: 0,
  dispatch: { sent: 0, failed: 0, skipped: 0 },
};

const retrySummary = { sent: 1, failed: 0, skipped: 0 };

const call = (authorization?: string) =>
  POST(
    new Request("https://gosho.example/api/cron/tick", {
      method: "POST",
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(() => {
  cronSecret = SECRET;
  runTick.mockReset();
  runTick.mockResolvedValue(summary);
  dispatchEvents.mockReset();
  dispatchEvents.mockResolvedValue(retrySummary);
  retryBacklog.mockReset();
  retryBacklog.mockResolvedValue(retrySummary);
});

test.each([
  ["no header", undefined],
  ["a wrong token", `Bearer ${"x".repeat(40)}`],
  ["a token of another length", "Bearer short"],
  ["the secret without the Bearer scheme", SECRET],
])("%s is rejected", async (_, authorization) => {
  expect((await call(authorization)).status).toBe(401);
  expect(runTick).not.toHaveBeenCalled();
});

test("nothing runs when CRON_SECRET is not configured", async () => {
  cronSecret = null;
  expect((await call("Bearer null")).status).toBe(401);
  expect((await call("Bearer ")).status).toBe(401);
  expect(runTick).not.toHaveBeenCalled();
});

test("the right token runs one tick, retries the backlog and returns both summaries", async () => {
  const response = await call(`Bearer ${SECRET}`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ...summary, retried: retrySummary });
  expect(runTick).toHaveBeenCalledOnce();
  const [deps] = runTick.mock.calls[0]!;
  expect(deps.now).toBeInstanceOf(Date);
  expect(await deps.dispatch(["e1"])).toEqual(retrySummary);
  expect(dispatchEvents.mock.calls[0]![1]).toEqual(["e1"]);
  expect(retryBacklog).toHaveBeenCalledOnce();
  expect(retryBacklog.mock.calls[0]![0]).toMatchObject({ now: deps.now });
});
