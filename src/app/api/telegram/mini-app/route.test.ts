import { beforeEach, expect, test, vi } from "vitest";

import { POST } from "./route";

const env = vi.hoisted(() => ({
  appOrigin: "https://gosho.example",
  sessionSecret: "s".repeat(32),
  telegram: { botToken: "123:token" } as { botToken: string } | null,
}));
vi.mock("~/env", () => ({ getServerEnv: () => env }));
vi.mock("~/db", () => ({ db: () => ({}) }));

const completeMiniAppLogin = vi.fn();
vi.mock("~/telegram/miniAppLogin", () => ({
  completeMiniAppLogin: (...args: unknown[]) => completeMiniAppLogin(...args),
}));

const send = (
  origin: string | null,
  body: unknown = { initData: "user=1&hash=abc", returnTo: "/r/1" },
) =>
  POST(
    new Request("https://gosho.example/api/telegram/mini-app", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(origin ? { origin } : {}),
      },
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  completeMiniAppLogin.mockReset();
  env.telegram = { botToken: "123:token" };
});

test.each([["https://evil.example"], [null]])(
  "Origin %s is rejected",
  async (origin) => {
    expect((await send(origin)).status).toBe(403);
    expect(completeMiniAppLogin).not.toHaveBeenCalled();
  },
);

test("a body without initData is a bad request", async () => {
  expect((await send("https://gosho.example", { initData: "" })).status).toBe(
    400,
  );
});

test("without a bot configured the login is unavailable", async () => {
  env.telegram = null;
  expect(await (await send("https://gosho.example")).json()).toEqual({
    kind: "unavailable",
  });
  expect(completeMiniAppLogin).not.toHaveBeenCalled();
});

test("a verified login sets an HttpOnly session cookie", async () => {
  completeMiniAppLogin.mockResolvedValue({
    kind: "ok",
    sessionToken: "jwt",
    redirectTo: "/r/1",
  });
  const response = await send("https://gosho.example");
  expect(await response.json()).toEqual({ kind: "ok", redirectTo: "/r/1" });
  const cookie = response.headers.get("set-cookie")!;
  expect(cookie).toContain("gosho_session=jwt");
  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/Secure/i);
  expect(completeMiniAppLogin.mock.calls[0]![0]).toMatchObject({
    botToken: "123:token",
  });
  expect(completeMiniAppLogin.mock.calls[0]![1]).toEqual({
    initData: "user=1&hash=abc",
    returnTo: "/r/1",
  });
});

test("a refused login sets no cookie", async () => {
  completeMiniAppLogin.mockResolvedValue({ kind: "not-linked" });
  const response = await send("https://gosho.example");
  expect(await response.json()).toEqual({ kind: "not-linked" });
  expect(response.headers.get("set-cookie")).toBeNull();
});
