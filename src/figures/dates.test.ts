import { expect, test } from "vitest";

import { formatFigureDate, formatStay } from "./dates";

const on = (date: string | null, leap = false) =>
  formatFigureDate({ date, leap, dateEnd: null, leapEnd: false });

const between = (
  date: string,
  dateEnd: string,
  { leap = false, leapEnd = false } = {},
) => formatFigureDate({ date, leap, dateEnd, leapEnd });

test("shows as much of the date as is known", () => {
  expect(on("1271-09-12")).toBe("1271.9.12");
  expect(on("1276-03")).toBe("1276 年 3 月");
  expect(on("1247")).toBe("1247 年");
});

test("drops the padding zeros of a three-digit year", () => {
  expect(on("0774")).toBe("774 年");
  expect(on("0806-10-22")).toBe("806.10.22");
});

test("marks a leap month", () => {
  expect(on("1281-07-01", true)).toBe("1281.閏7.1");
  expect(on("1278-10", true)).toBe("1278 年閏 10 月");
});

test("accepts the thirtieth day of the second lunar month", () => {
  expect(on("1272-02-30")).toBe("1272.2.30");
});

test("writes a range without repeating the year", () => {
  expect(between("1271-06-18", "1271-07-04")).toBe("1271.6.18～7.4");
  expect(between("1271-09", "1271-10")).toBe("1271 年 9 月～10 月");
  expect(between("1251", "1254")).toBe("1251～1254 年");
  expect(between("1271-10", "1274-03")).toBe("1271 年 10 月～1274 年 3 月");
  expect(between("1281-07-01", "1281-07-30", { leapEnd: true })).toBe(
    "1281.7.1～閏7.30",
  );
});

test("an item that only has a label has no date", () => {
  expect(on(null)).toBeNull();
});

test("writes a stay of one day as that day", () => {
  expect(formatStay("1282-10-13", "1282-10-13")).toBe("1282.10.13");
});

test("writes a stay to the month unless both of its days are known", () => {
  expect(formatStay("1271-11-01", "1272-04")).toBe(
    "1271 年 11 月～1272 年 4 月",
  );
  expect(formatStay("1271-09-12", "1271-10-10")).toBe("1271.9.12～10.10");
});
