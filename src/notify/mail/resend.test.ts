import { expect, test, vi } from "vitest";

import { RESEND_ENDPOINT, createResendSender } from "./resend";

const KEY = "re_SECRET_KEY";
const FROM = "御書每日研讀 <onboarding@resend.dev>";

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
    new Response(JSON.stringify(body), { status }),
  );
}

const mail = {
  to: "me@example.org",
  subject: "今天的御書",
  html: "<p>hi</p>",
  text: "hi",
  headers: [{ name: "List-Unsubscribe", value: "<https://x/a/T/one-click>" }],
};

test("posts the mail to Resend with the key, sender and headers", async () => {
  const fetch = fakeFetch(200, { id: "email-1" });
  const sender = createResendSender({ apiKey: KEY, from: FROM, fetch });

  expect(await sender.send(mail)).toEqual({
    ok: true,
    providerMessageId: "email-1",
  });
  const [url, init] = fetch.mock.calls[0]!;
  expect(String(url)).toBe(RESEND_ENDPOINT);
  expect(init?.headers).toMatchObject({ authorization: `Bearer ${KEY}` });
  expect(JSON.parse(String(init?.body))).toEqual({
    from: FROM,
    to: ["me@example.org"],
    subject: "今天的御書",
    html: "<p>hi</p>",
    text: "hi",
    headers: { "List-Unsubscribe": "<https://x/a/T/one-click>" },
  });
});

test("a refused request is permanent and never shows the key", async () => {
  const sender = createResendSender({
    apiKey: KEY,
    from: FROM,
    fetch: fakeFetch(403, {
      statusCode: 403,
      name: "validation_error",
      message: `You can only send testing emails to your own email address. key ${KEY}`,
    }),
  });
  const result = await sender.send(mail);
  expect(result).toMatchObject({ ok: false, permanent: true });
  if (result.ok) throw new Error("unreachable");
  expect(result.reason).toContain("resend 403: You can only send testing emails");
  expect(result.reason).not.toContain(KEY);
});

test.each([429, 500, 503])("%i is tried again later", async (status) => {
  const sender = createResendSender({
    apiKey: KEY,
    from: FROM,
    fetch: fakeFetch(status, { message: "slow down" }),
  });
  expect(await sender.send(mail)).toMatchObject({ ok: false, permanent: false });
});

test("a network error is tried again later", async () => {
  const sender = createResendSender({
    apiKey: KEY,
    from: FROM,
    fetch: vi.fn(async () => {
      throw new TypeError("fetch failed");
    }),
  });
  expect(await sender.send(mail)).toEqual({
    ok: false,
    permanent: false,
    reason: "resend network error",
  });
});

test("a 200 without an id is not counted as sent", async () => {
  const sender = createResendSender({
    apiKey: KEY,
    from: FROM,
    fetch: fakeFetch(200, {}),
  });
  expect(await sender.send(mail)).toMatchObject({ ok: false });
});
