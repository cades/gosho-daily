import { describe, expect, test } from "vitest";

import { noChannelsHint, notReceivingLine, sendTimeLabel } from "./copy";

describe("noChannelsHint", () => {
  test.each([
    [
      "Telegram not set up on this site",
      false,
      null,
      "這個網站還沒設定 Telegram。照安裝說明的第 5 步做完，就能在這裡連結。",
    ],
    ["not linked", true, null, "連結下面的 Telegram，就會收到御書。"],
    [
      "turned off",
      true,
      { disabledReason: null },
      "打開下面的 Telegram 通知，就會收到御書。",
    ],
    [
      "the bot blocked",
      true,
      { disabledReason: "BLOCKED" },
      "重新連結下面的 Telegram，就會收到御書。",
    ],
  ])("%s", (_, configured, telegram, expected) => {
    expect(noChannelsHint(telegram, configured)).toBe(expected);
  });
});

test("the home page says no channel is on, not only Telegram", () => {
  expect(notReceivingLine("no-channels")).toBe("還沒有打開任何通知");
});

test.each([
  [0, "凌晨 12:00"],
  [270, "凌晨 4:30"],
  [300, "早上 5:00"],
  [420, "早上 7:00"],
  [690, "早上 11:30"],
  [720, "中午 12:00"],
  [750, "中午 12:30"],
  [780, "下午 1:00"],
  [1050, "下午 5:30"],
  [1080, "晚上 6:00"],
  [1410, "晚上 11:30"],
])("sendTimeLabel(%i) reads %s", (minute, expected) => {
  expect(sendTimeLabel(minute)).toBe(expected);
});
