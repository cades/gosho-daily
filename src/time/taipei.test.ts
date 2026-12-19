import { expect, test } from "vitest";

import {
  addDays,
  slotOn,
  slotOnOrAfter,
  taipeiDate,
  taipeiDayLabel,
  taipeiDayRange,
  taipeiMonthRange,
} from "./taipei";

const t = (s: string) => new Date(s);

test("taipeiDate uses the +08:00 calendar date", () => {
  expect(taipeiDate(t("2026-11-15T16:30:00Z"))).toBe("2026-11-16");
  expect(taipeiDate(t("2026-11-16T15:59:00Z"))).toBe("2026-11-16");
});

test("addDays crosses month and year boundaries", () => {
  expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
});

test("slotOn returns the Taipei minute of day as an instant", () => {
  expect(slotOn("2026-11-16", 420).toISOString()).toBe(
    "2026-11-15T23:00:00.000Z",
  );
});

test("slotOnOrAfter picks today's slot or tomorrow's", () => {
  expect(slotOnOrAfter(t("2026-11-16T06:00:00+08:00"), 420)).toEqual(
    t("2026-11-16T07:00:00+08:00"),
  );
  expect(slotOnOrAfter(t("2026-11-16T07:00:00+08:00"), 420)).toEqual(
    t("2026-11-16T07:00:00+08:00"),
  );
  expect(slotOnOrAfter(t("2026-11-16T07:01:00+08:00"), 420)).toEqual(
    t("2026-11-17T07:00:00+08:00"),
  );
});

test("00:30 Taipei is the previous UTC day", () => {
  expect(slotOnOrAfter(t("2026-11-16T00:10:00+08:00"), 30).toISOString()).toBe(
    "2026-11-15T16:30:00.000Z",
  );
});

test("taipeiDayLabel writes the month, day and weekday in Chinese", () => {
  expect(taipeiDayLabel("2026-11-17")).toBe("十一月十七日　星期二");
  expect(taipeiDayLabel("2026-12-01")).toBe("十二月一日　星期二");
  expect(taipeiDayLabel("2027-01-31")).toBe("一月三十一日　星期日");
});

test("taipeiDayRange spans one Taipei day with an exclusive end", () => {
  const { start, end } = taipeiDayRange("2026-11-17");
  expect(start.toISOString()).toBe("2026-11-16T16:00:00.000Z");
  expect(end.toISOString()).toBe("2026-11-17T16:00:00.000Z");
});

test("taipeiMonthRange uses the Taipei calendar month", () => {
  expect(taipeiMonthRange(t("2026-11-30T16:30:00Z"))).toEqual({
    firstDay: "2026-12-01",
    lastDay: "2026-12-31",
  });
  expect(taipeiMonthRange(t("2026-02-10T00:00:00Z"))).toEqual({
    firstDay: "2026-02-01",
    lastDay: "2026-02-28",
  });
});
