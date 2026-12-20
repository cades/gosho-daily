import { describe, expect, test, vi } from "vitest";

import { liffChannelId, liffUrl, verifyLiffIdToken } from "./liff";

const LIFF_ID = "1657123456-AbCdEfGh";

test("the channel ID is the part before the hyphen", () => {
  expect(liffChannelId(LIFF_ID)).toBe("1657123456");
});

test("a LIFF URL carries the page to open", () => {
  expect(liffUrl(LIFF_ID, "/r/901?from=line")).toBe(
    "https://liff.line.me/1657123456-AbCdEfGh?to=%2Fr%2F901%3Ffrom%3Dline",
  );
});

describe("verifyLiffIdToken", () => {
  const reply = (status: number, body: unknown) =>
    vi.fn(
      async (_url: string | URL | Request, _init?: RequestInit) =>
        new Response(JSON.stringify(body), { status }),
    );

  test("asks LINE and returns the user's ID", async () => {
    const fetch = reply(200, { sub: "U123", aud: "1657123456", exp: 1 });
    expect(await verifyLiffIdToken("id.token", "1657123456", fetch)).toBe("U123");
    const [url, init] = fetch.mock.calls[0]!;
    expect(String(url)).toBe("https://api.line.me/oauth2/v2.1/verify");
    expect(String(init?.body)).toBe("id_token=id.token&client_id=1657123456");
  });

  test("refuses a token LINE rejects or one made for another channel", async () => {
    expect(
      await verifyLiffIdToken("x", "1657123456", reply(400, { error: "invalid_request" })),
    ).toBeNull();
    expect(
      await verifyLiffIdToken("x", "1657123456", reply(200, { sub: "U1", aud: "999" })),
    ).toBeNull();
  });

  test("a network error refuses", async () => {
    const fetch = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await verifyLiffIdToken("x", "1657123456", fetch)).toBeNull();
  });
});
