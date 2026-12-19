import { describe, expect, test } from "vitest";

import { holdHint, notReceivingLine } from "./copy";
import { subscriberHold } from "./receiving";

const now = new Date("2026-11-16T12:00:00+08:00");
const longAgo = new Date("2020-01-01T00:00:00+08:00");
const receiving = { status: "ACTIVE", onboardedAt: now } as const;

describe("subscriberHold", () => {
  test("an active, onboarded owner can receive", () => {
    expect(subscriberHold(receiving, now)).toBeNull();
  });

  test("not signing in for a long time does not stop the readings", () => {
    expect(
      subscriberHold({ ...receiving, onboardedAt: longAgo }, now),
    ).toBeNull();
  });

  test("the owner's own choice is reported before onboarding", () => {
    expect(
      subscriberHold({ onboardedAt: null, status: "UNSUBSCRIBED" }, now),
    ).toBe("unsubscribed");
    expect(subscriberHold({ onboardedAt: null, status: "PAUSED" }, now)).toBe(
      "paused",
    );
    expect(subscriberHold({ onboardedAt: null, status: "ACTIVE" }, now)).toBe(
      "not-onboarded",
    );
  });
});

describe("what the owner on hold is told", () => {
  test("an unfinished onboarding says to finish it", () => {
    expect(notReceivingLine("not-onboarded")).toBe("還沒完成開始設定");
    expect(holdHint("not-onboarded")).toBe("完成開始設定之後就會收到御書。");
  });

  test("other reasons have their own hints elsewhere on the page", () => {
    for (const reason of [
      "paused",
      "unsubscribed",
      "no-channels",
      null,
    ] as const)
      expect(holdHint(reason)).toBeNull();
  });
});
