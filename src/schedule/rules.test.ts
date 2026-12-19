import { expect, test } from "vitest";

import { frequencyLabel, nextReminderAt, nextSendAt } from "./rules";

const t = (s: string) => new Date(s);

test.each([
  [
    "daily: read tonight → tomorrow 07:00",
    {
      intervalDays: 1,
      lastSentAt: t("2026-11-16T07:05:00+08:00"),
      readyAt: t("2026-11-16T21:00:00+08:00"),
    },
    "2026-11-17T07:00:00+08:00",
  ],
  [
    "weekly: read next day → next Monday",
    {
      intervalDays: 7,
      lastSentAt: t("2026-11-16T07:00:00+08:00"),
      readyAt: t("2026-11-17T09:00:00+08:00"),
    },
    "2026-11-23T07:00:00+08:00",
  ],
  [
    "every 3 days, read late → next slot after reading",
    {
      intervalDays: 3,
      lastSentAt: t("2026-11-16T07:00:00+08:00"),
      readyAt: t("2026-11-20T09:00:00+08:00"),
    },
    "2026-11-21T07:00:00+08:00",
  ],
  [
    "first delivery waits for the slot",
    {
      intervalDays: 1,
      lastSentAt: null,
      readyAt: t("2026-11-16T06:00:00+08:00"),
    },
    "2026-11-16T07:00:00+08:00",
  ],
  [
    "exactly on the slot",
    {
      intervalDays: 1,
      lastSentAt: null,
      readyAt: t("2026-11-16T07:00:00+08:00"),
    },
    "2026-11-16T07:00:00+08:00",
  ],
])("%s", (_, s, expected) => {
  expect(nextSendAt({ sendMinute: 420, ...s }).toISOString()).toBe(
    t(expected).toISOString(),
  );
});

test("a later send time counts days by calendar date", () => {
  expect(
    nextSendAt({
      sendMinute: 1260,
      intervalDays: 1,
      lastSentAt: t("2026-11-16T07:00:00+08:00"),
      readyAt: t("2026-11-16T08:00:00+08:00"),
    }),
  ).toEqual(t("2026-11-17T21:00:00+08:00"));
});

test("reminders on day 3 and day 10, then none", () => {
  const base = {
    sendMinute: 420,
    reminderBaseAt: t("2026-11-16T07:00:00+08:00"),
  };
  expect(
    nextReminderAt({ ...base, remindersSent: 0, lastReminderAt: null }),
  ).toEqual(t("2026-11-19T07:00:00+08:00"));
  expect(
    nextReminderAt({
      ...base,
      remindersSent: 1,
      lastReminderAt: t("2026-11-19T07:00:00+08:00"),
    }),
  ).toEqual(t("2026-11-26T07:00:00+08:00"));
  expect(
    nextReminderAt({
      ...base,
      remindersSent: 2,
      lastReminderAt: t("2026-11-26T07:00:00+08:00"),
    }),
  ).toBeNull();
});

test("the second reminder is never within 24 hours of the first", () => {
  expect(
    nextReminderAt({
      sendMinute: 420,
      reminderBaseAt: t("2026-11-16T07:00:00+08:00"),
      remindersSent: 1,
      lastReminderAt: t("2026-11-26T06:00:00+08:00"),
    }),
  ).toEqual(t("2026-11-27T07:00:00+08:00"));
});

test("frequency labels", () => {
  expect([1, 7, 3].map(frequencyLabel)).toEqual(["每天", "每週", "每 3 天"]);
});
