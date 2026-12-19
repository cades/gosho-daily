import { expect, test } from "vitest";

import { readSession, sessionCookie, signSession } from "./session";

const SECRET = "s".repeat(32);
const at = (iso: string) => new Date(iso);

test("session round-trips and expires after 30 days", async () => {
  const t = await signSession("m1", at("2026-11-16T07:00:00+08:00"), SECRET);
  expect(await readSession(t, SECRET, at("2026-12-15T07:00:00+08:00"))).toEqual(
    { memberId: "m1" },
  );
  expect(
    await readSession(t, SECRET, at("2026-12-16T07:00:01+08:00")),
  ).toBeNull();
  expect(await readSession(t, "x".repeat(32))).toBeNull();
  expect(await readSession(undefined, SECRET)).toBeNull();
  expect(await readSession("garbage", SECRET)).toBeNull();
});

test("the cookie is secure only on https origins", () => {
  expect(sessionCookie("t", "https://gosho.example").secure).toBe(true);
  expect(sessionCookie("t", "http://localhost:3010").secure).toBe(false);
});
