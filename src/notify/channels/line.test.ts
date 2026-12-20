import { expect, test, vi } from "vitest";
import { lineApi } from "~/line/api";

import { ctx } from "../testing";
import { createLineChannel } from "./line";

const TOKEN = "channel-access-token";

function fakeFetch(status: number, body: unknown) {
  return vi.fn(
    async (_url: string | URL | Request, _init?: RequestInit) =>
      new Response(JSON.stringify(body), { status }),
  );
}

test("pushes one Flex message to the linked user", async () => {
  const fetch = fakeFetch(200, { sentMessages: [{ id: "4611", quoteToken: "q" }] });
  const channel = createLineChannel(lineApi(TOKEN, fetch));

  expect(await channel.send("U123", ctx())).toEqual({
    ok: true,
    providerMessageId: "4611",
  });
  const [url, init] = fetch.mock.calls[0]!;
  expect(String(url)).toBe("https://api.line.me/v2/bot/message/push");
  expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${TOKEN}`);
  const body = JSON.parse(String(init?.body));
  expect(body.to).toBe("U123");
  expect(body.messages).toHaveLength(1);
  expect(body.messages[0]).toMatchObject({ type: "flex", contents: { type: "bubble" } });
});

test("a message LINE refuses is not sent again", async () => {
  const channel = createLineChannel(
    lineApi(TOKEN, fakeFetch(400, { message: "The request body has 1 error(s)" })),
  );
  expect(await channel.send("U123", ctx())).toEqual({
    ok: false,
    permanent: true,
    reason: "line 400: The request body has 1 error(s)",
  });
});

test("running out of the month's messages can be tried again", async () => {
  const channel = createLineChannel(
    lineApi(TOKEN, fakeFetch(429, { message: "You have reached your monthly limit." })),
  );
  expect(await channel.send("U123", ctx())).toEqual({
    ok: false,
    permanent: false,
    reason: "line 429: You have reached your monthly limit.",
  });
});

test("a network error can be tried again", async () => {
  const channel = createLineChannel({
    push: async () => {
      throw new TypeError("fetch failed");
    },
  });
  expect(await channel.send("U123", ctx())).toEqual({
    ok: false,
    permanent: false,
    reason: "line network error",
  });
});
