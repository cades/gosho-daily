import { describe, expect, test } from "vitest";

import { challengeSummary, notificationSummary, signInSummary } from "./summary";

describe("challengeSummary", () => {
  test("names the route, how often and when", () => {
    expect(
      challengeSummary({ routeTitle: "開目抄", intervalDays: 1, sendMinute: 420 }),
    ).toBe("開目抄・每天・早上 7:00");
  });

  test("leaves the route out while none is chosen", () => {
    expect(
      challengeSummary({ routeTitle: null, intervalDays: 3, sendMinute: 1080 }),
    ).toBe("每 3 天・晚上 6:00");
  });
});

describe("notificationSummary", () => {
  test.each([
    [null, true, "Telegram 已開啟"],
    ["paused", true, "推播已暫停"],
    ["unsubscribed", true, "你已取消訂閱"],
    ["not-onboarded", true, "還沒完成開始設定"],
    ["no-channels", true, "還沒有打開任何通知"],
    ["no-channels", false, "還沒設定 Telegram"],
    ["paused", false, "推播已暫停"],
  ] as const)("held back by %s, Telegram set up: %s", (reason, telegramConfigured, expected) => {
    expect(notificationSummary({ reason, telegramConfigured })).toBe(expected);
  });
});

describe("signInSummary", () => {
  test.each([
    [[], "還沒有 passkey"],
    [[null], "1 個 passkey"],
    [[null, null, "other-address"], "2 個 passkey"],
    [["old-key"], "passkey 已失效，要重新新增"],
  ] as const)("passkeys with problems %j", (problems, expected) => {
    expect(signInSummary(problems.map((problem) => ({ problem })))).toBe(expected);
  });
});
