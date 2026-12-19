import { describe, expect, test } from "vitest";

import { noChannelsHint, notReceivingLine, sendTimeLabel } from "./copy";

describe("noChannelsHint", () => {
  test.each([
    [
      "no Telegram",
      null,
      "打開下面的 Email 通知，或連結 Telegram，就會收到御書。",
    ],
    [
      "Telegram turned off",
      { disabledReason: null },
      "打開下面的 Email 或 Telegram 通知，就會收到御書。",
    ],
    [
      "the bot blocked",
      { disabledReason: "BLOCKED" },
      "打開下面的 Email 通知，或重新連結 Telegram，就會收到御書。",
    ],
  ])("%s", (_, telegram, expected) => {
    expect(noChannelsHint(telegram)).toBe(expected);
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
