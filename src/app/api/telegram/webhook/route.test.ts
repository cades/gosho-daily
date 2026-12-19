import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, expect, test, vi } from "vitest";

import { POST } from "./route";

const SECRET = "w".repeat(32);
const TOKEN = "123:BOT-TOKEN";
let telegram: {
  botToken: string;
  botUsername: string;
  webhookSecret: string;
} | null;
let outbox = false;

vi.mock("~/env", () => ({
  getServerEnv: () => ({ telegram, dev: { outbox } }),
}));
vi.mock("~/db", () => ({ db: () => ({}) }));

const handleTelegramUpdate = vi.fn();
vi.mock("~/telegram/webhook", () => ({
  handleTelegramUpdate: (...args: unknown[]) => handleTelegramUpdate(...args),
}));

const update = { update_id: 1, message: { text: "/stop" } };

const call = (secret?: string, body: unknown = update) =>
  POST(
    new Request("https://gosho.example/api/telegram/webhook", {
      method: "POST",
      headers: secret ? { "x-telegram-bot-api-secret-token": secret } : {},
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  telegram = {
    botToken: TOKEN,
    botUsername: "gosho_bot",
    webhookSecret: SECRET,
  };
  outbox = false;
  handleTelegramUpdate.mockReset();
  handleTelegramUpdate.mockResolvedValue(undefined);
  vi.restoreAllMocks();
});

test.each([
  ["no header", undefined],
  ["a wrong secret", "x".repeat(32)],
  ["a secret of another length", "short"],
])("%s is rejected", async (_, secret) => {
  expect((await call(secret)).status).toBe(401);
  expect(handleTelegramUpdate).not.toHaveBeenCalled();
});

test("nothing runs when Telegram is not configured", async () => {
  telegram = null;
  expect((await call(SECRET)).status).toBe(401);
  expect(handleTelegramUpdate).not.toHaveBeenCalled();
});

test("the right secret hands the update to the handler", async () => {
  expect((await call(SECRET)).status).toBe(200);
  expect(handleTelegramUpdate).toHaveBeenCalledOnce();
  expect(handleTelegramUpdate.mock.calls[0]![1]).toEqual(update);
});

test("invalid JSON still answers 200", async () => {
  expect((await call(SECRET, "{not json")).status).toBe(200);
  expect(handleTelegramUpdate).not.toHaveBeenCalled();
});

test("processing errors are logged without secrets and still answer 200", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  handleTelegramUpdate.mockRejectedValue(
    new Error(`boom https://api.telegram.org/bot${TOKEN}/x`),
  );
  expect((await call(SECRET)).status).toBe(200);
  expect(error).toHaveBeenCalled();
  expect(JSON.stringify(error.mock.calls)).not.toContain(TOKEN);
});

test("replies go to Telegram as plain text", async () => {
  const fetchMock = vi.fn(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetchMock);
  handleTelegramUpdate.mockImplementation(async (deps) => {
    await deps.reply("555", "hello");
  });
  await call(SECRET);
  const [url, init] = fetchMock.mock.calls[0] as unknown as [
    string,
    RequestInit,
  ];
  expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`);
  expect(JSON.parse(String(init.body))).toEqual({
    chat_id: "555",
    text: "hello",
  });
  vi.unstubAllGlobals();
});

test("in dev outbox mode replies are written to a file, not sent", async () => {
  const dir = await mkdtemp(join(tmpdir(), "reply-"));
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(dir);
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  outbox = true;
  handleTelegramUpdate.mockImplementation(async (deps) => {
    await deps.reply("555", "hello");
  });
  await call(SECRET);
  const files = await readdir(join(dir, ".outbox"));
  expect(files).toHaveLength(1);
  expect(files[0]).toMatch(/-TELEGRAM-reply\.txt$/);
  expect(await readFile(join(dir, ".outbox", files[0]!), "utf8")).toBe("hello");
  expect(fetchMock).not.toHaveBeenCalled();
  cwd.mockRestore();
  vi.unstubAllGlobals();
});
