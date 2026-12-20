import { expect, test, vi } from "vitest";

import { lineApi } from "./api";
import { setUpLineWebhook } from "./setup";

test("points the account's webhook at this site", async () => {
  const fetch = vi.fn(
    async (_url: string | URL | Request, _init?: RequestInit) =>
      new Response("{}", { status: 200 }),
  );
  expect(await setUpLineWebhook(lineApi("token", fetch), "https://gosho.example")).toBe(true);
  const [url, init] = fetch.mock.calls[0]!;
  expect(String(url)).toBe("https://api.line.me/v2/bot/channel/webhook/endpoint");
  expect(init?.method).toBe("PUT");
  expect(JSON.parse(String(init?.body))).toEqual({
    endpoint: "https://gosho.example/api/line/webhook",
  });
});
