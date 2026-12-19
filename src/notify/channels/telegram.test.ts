import { expect, test, vi } from "vitest";

import { ctx } from "../testing";
import { createTelegramChannel } from "./telegram";

const TOKEN = "123456:SECRET-TOKEN";

type Reply = { status: number; body: unknown };

function fakeFetch(...replies: Reply[]) {
  const queue = [...replies];
  return vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => {
    const reply = queue.shift() ?? replies[replies.length - 1]!;
    return new Response(JSON.stringify(reply.body), { status: reply.status });
  });
}

const okReply: Reply = {
  status: 200,
  body: { ok: true, result: { message_id: 77 } },
};

test("sends HTML text with URL buttons and no link preview", async () => {
  const fetch = fakeFetch(okReply);
  const channel = createTelegramChannel({ token: TOKEN, fetch });

  const result = await channel.send("42", ctx());

  expect(result).toEqual({ ok: true, providerMessageId: "77" });
  const [url, init] = fetch.mock.calls[0]!;
  expect(String(url)).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`);
  const body = JSON.parse(String(init?.body));
  expect(body).toMatchObject({
    chat_id: "42",
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
  });
  expect(body.text).toContain("<b>〈");
  expect(body.reply_markup.inline_keyboard).toEqual([
    [
      {
        text: "讀這段",
        web_app: { url: expect.stringMatching(/^https:\/\//) },
      },
    ],
  ]);
});

test("403 disables the channel", async () => {
  const channel = createTelegramChannel({
    token: TOKEN,
    fetch: fakeFetch({
      status: 403,
      body: {
        ok: false,
        description: "Forbidden: bot was blocked by the user",
      },
    }),
  });
  expect(await channel.send("42", ctx())).toEqual({
    ok: false,
    permanent: true,
    disableChannel: "BLOCKED",
    reason: "telegram 403: Forbidden: bot was blocked by the user",
  });
});

test("429 waits and retries once when the wait is short", async () => {
  const sleep = vi.fn(async () => {});
  const fetch = fakeFetch(
    {
      status: 429,
      body: { ok: false, parameters: { retry_after: 1 } },
    },
    okReply,
  );
  const channel = createTelegramChannel({ token: TOKEN, fetch, sleep });

  expect(await channel.send("42", ctx())).toMatchObject({ ok: true });
  expect(sleep).toHaveBeenCalledWith(1000);
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("429 retries only once", async () => {
  const sleep = vi.fn(async () => {});
  const fetch = fakeFetch({
    status: 429,
    body: { ok: false, parameters: { retry_after: 1 } },
  });
  const channel = createTelegramChannel({ token: TOKEN, fetch, sleep });

  expect(await channel.send("42", ctx())).toMatchObject({
    ok: false,
    permanent: false,
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("429 with a long wait is left for the backlog retry", async () => {
  const sleep = vi.fn(async () => {});
  const fetch = fakeFetch({
    status: 429,
    body: { ok: false, parameters: { retry_after: 60 } },
  });
  const channel = createTelegramChannel({ token: TOKEN, fetch, sleep });

  expect(await channel.send("42", ctx())).toMatchObject({
    ok: false,
    permanent: false,
  });
  expect(sleep).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("other statuses are retryable", async () => {
  const channel = createTelegramChannel({
    token: TOKEN,
    fetch: fakeFetch({
      status: 500,
      body: { ok: false, description: "Internal Server Error" },
    }),
  });
  expect(await channel.send("42", ctx())).toEqual({
    ok: false,
    permanent: false,
    reason: "telegram 500: Internal Server Error",
  });
});

test("the bot token never appears in a failure result", async () => {
  const leaky = vi.fn(async (url: string | URL | Request) => {
    throw new TypeError(`fetch failed for ${String(url)}`);
  });
  const channel = createTelegramChannel({ token: TOKEN, fetch: leaky });

  const result = await channel.send("42", ctx());

  expect(result).toEqual({
    ok: false,
    permanent: false,
    reason: "telegram network error",
  });
  expect(JSON.stringify(result)).not.toContain(TOKEN);
});

test("a non-JSON error body does not leak or throw", async () => {
  const fetch = vi.fn(
    async () => new Response("<html>bad gateway</html>", { status: 502 }),
  );
  const channel = createTelegramChannel({ token: TOKEN, fetch });
  expect(await channel.send("42", ctx())).toEqual({
    ok: false,
    permanent: false,
    reason: "telegram 502",
  });
});
