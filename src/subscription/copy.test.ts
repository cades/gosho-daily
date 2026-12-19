import { describe, expect, test } from "vitest";

import { noChannelsHint, notReceivingLine, sendTimeLabel } from "./copy";

describe("noChannelsHint", () => {
  test.each([
    [
      "nothing set up on this site",
      false,
      null,
      "這個網站還沒設定通知管道。照安裝說明的第 5 步接 Telegram，或照「用 Email 收」那段接 Email，就能在這裡打開。",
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

describe("noChannelsHint with email set up", () => {
  const off = { disabledReason: null };
  test.each([
    ["only email set up", false, null, null, "在下面填你的 Email，就會收到御書。"],
    [
      "both set up, neither added",
      true,
      null,
      null,
      "連結下面的 Telegram，或填你的 Email，就會收到御書。",
    ],
    [
      "address not confirmed yet",
      true,
      null,
      { disabledReason: "UNVERIFIED" },
      "按確認信裡的連結，就會開始用 Email 收到御書。",
    ],
    ["email turned off", false, null, off, "打開下面的 Email 通知，就會收到御書。"],
    ["Telegram turned off comes first", true, off, off, "打開下面的 Telegram 通知，就會收到御書。"],
  ])("%s", (_, telegramConfigured, telegram, email, expected) => {
    expect(noChannelsHint(telegram, telegramConfigured, email, true)).toBe(expected);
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
