import { beforeEach, expect, test, vi } from "vitest";

import { GET, POST } from "./route";

const env = vi.hoisted(() => ({
  sessionSecret: "s".repeat(32),
  line: { liffId: "1657123456-AbCdEfGh" } as { liffId: string | null } | null,
}));
vi.mock("~/env", () => ({ getServerEnv: () => env }));
vi.mock("~/db", () => ({ db: () => ({}) }));
const session = vi.hoisted(() => ({ current: null as { memberId: string } | null }));
vi.mock("~/auth/currentSession", () => ({ currentSession: async () => session.current }));

const completeLiffLogin = vi.fn();
vi.mock("~/line/liffLogin", () => ({
  completeLiffLogin: (...args: unknown[]) => completeLiffLogin(...args),
}));

const send = (origin: string | null, body: unknown = { idToken: "t", returnTo: "/r/1" }) =>
  POST(
    new Request("https://gosho.example/api/line/liff", {
      method: "POST",
      headers: { "content-type": "application/json", ...(origin ? { origin } : {}) },
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  completeLiffLogin.mockReset();
  env.line = { liffId: "1657123456-AbCdEfGh" };
});

test.each([["https://evil.example"], [null]])("Origin %s is rejected", async (origin) => {
  expect((await send(origin)).status).toBe(403);
  expect(completeLiffLogin).not.toHaveBeenCalled();
});

test("a body without a token is rejected", async () => {
  expect((await send("https://gosho.example", { returnTo: "/" })).status).toBe(400);
});

test("without a LIFF app nothing is checked", async () => {
  env.line = { liffId: null };
  expect(await (await send("https://gosho.example")).json()).toEqual({ kind: "unavailable" });
  expect(completeLiffLogin).not.toHaveBeenCalled();
});

test("a good token sets the session cookie", async () => {
  completeLiffLogin.mockResolvedValue({ kind: "ok", sessionToken: "jwt", redirectTo: "/r/1" });
  const response = await send("https://gosho.example");
  expect(await response.json()).toEqual({ kind: "ok", redirectTo: "/r/1" });
  expect(response.headers.get("set-cookie")).toContain("jwt");
});

test("a refusal is passed on without a cookie", async () => {
  completeLiffLogin.mockResolvedValue({ kind: "not-linked" });
  const response = await send("https://gosho.example");
  expect(await response.json()).toEqual({ kind: "not-linked" });
  expect(response.headers.get("set-cookie")).toBeNull();
});

test("GET says whether the session cookie came back", async () => {
  session.current = null;
  expect(await (await GET()).json()).toEqual({ signedIn: false });
  session.current = { memberId: "owner" };
  expect(await (await GET()).json()).toEqual({ signedIn: true });
});
