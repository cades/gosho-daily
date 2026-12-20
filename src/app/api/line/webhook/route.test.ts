import { createHmac } from "node:crypto";
import { beforeEach, expect, test, vi } from "vitest";

import { POST } from "./route";

const SECRET = "channel-secret";
let line: { channelSecret: string; accessToken: string } | null;

vi.mock("~/env", () => ({
  getServerEnv: () => ({ line, dev: { outbox: false } }),
}));
vi.mock("~/db", () => ({ db: () => ({}) }));

const handleLineWebhook = vi.fn();
vi.mock("~/line/webhook", () => ({
  handleLineWebhook: (...args: unknown[]) => handleLineWebhook(...args),
}));

const body = JSON.stringify({ destination: "Ubot", events: [] });
const sign = (text: string, key = SECRET) =>
  createHmac("sha256", key).update(text).digest("base64");

const call = (signature: string | undefined, text = body) =>
  POST(
    new Request("https://gosho.example/api/line/webhook", {
      method: "POST",
      headers: signature ? { "x-line-signature": signature } : {},
      body: text,
    }),
  );

beforeEach(() => {
  line = { channelSecret: SECRET, accessToken: "token" };
  handleLineWebhook.mockReset();
  handleLineWebhook.mockResolvedValue(undefined);
  vi.restoreAllMocks();
});

test.each([
  ["no signature", undefined],
  ["a signature made with another secret", sign(body, "other")],
])("%s is rejected", async (_, signature) => {
  expect((await call(signature)).status).toBe(401);
  expect(handleLineWebhook).not.toHaveBeenCalled();
});

test("nothing runs when LINE is not configured", async () => {
  line = null;
  expect((await call(sign(body))).status).toBe(401);
  expect(handleLineWebhook).not.toHaveBeenCalled();
});

test("a signed body is handed to the handler", async () => {
  expect((await call(sign(body))).status).toBe(200);
  expect(handleLineWebhook.mock.calls[0]![1]).toEqual(JSON.parse(body));
});

test("a signed body that is not JSON still answers 200", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  expect((await call(sign("{not json"), "{not json")).status).toBe(200);
  expect(handleLineWebhook).not.toHaveBeenCalled();
  expect(error).toHaveBeenCalledWith("line webhook failed:", "SyntaxError");
});
