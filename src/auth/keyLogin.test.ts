import { describe, expect, test, vi } from "vitest";

import { completeKeyLogin } from "./keyLogin";
import { readSession } from "./session";

const now = new Date("2026-12-19T08:00:00Z");
const secret = "s".repeat(64);

function deps(loginKey: string | null) {
  const upsert = vi.fn().mockResolvedValue({});
  return {
    upsert,
    deps: {
      client: { subscriber: { upsert } } as never,
      loginKey,
      sessionSecret: secret,
      now,
    },
  };
}

describe("completeKeyLogin", () => {
  test("the right key signs the owner in and records the login", async () => {
    const { deps: d, upsert } = deps("correct horse battery");
    const outcome = await completeKeyLogin(d, {
      key: " correct horse battery ",
      returnTo: "/settings",
    });
    expect(outcome.kind).toBe("ok");
    if (outcome.kind !== "ok") return;
    expect(outcome.redirectTo).toBe("/settings");
    expect(await readSession(outcome.sessionToken, secret, now)).toEqual({
      memberId: "owner",
    });
    expect(upsert).toHaveBeenCalledOnce();
  });

  test("a wrong key changes nothing", async () => {
    const { deps: d, upsert } = deps("correct horse battery");
    expect(
      await completeKeyLogin(d, { key: "guess", returnTo: undefined }),
    ).toEqual({ kind: "wrong-key" });
    expect(upsert).not.toHaveBeenCalled();
  });

  test("without a key set nobody can sign in", async () => {
    const { deps: d } = deps(null);
    expect(
      await completeKeyLogin(d, { key: "", returnTo: undefined }),
    ).toEqual({ kind: "no-key" });
  });

  test("returnTo cannot point off the site", async () => {
    const { deps: d } = deps("correct horse battery");
    const outcome = await completeKeyLogin(d, {
      key: "correct horse battery",
      returnTo: "https://evil.example/",
    });
    expect(outcome.kind === "ok" && outcome.redirectTo).toBe("/");
  });
});
