import { describe, expect, test } from "vitest";

import {
  formatDateShort,
  formatWritten,
  parseDate,
  sourceLabel,
  toYearFraction,
  writtenParts,
} from "./dates";

describe("parseDate", () => {
  test("reads year, month and day to the written precision", () => {
    expect(parseDate("1271-09-12")).toEqual({
      year: 1271,
      month: 9,
      day: 12,
      leap: false,
    });
    expect(parseDate("1272-04")).toEqual({
      year: 1272,
      month: 4,
      day: null,
      leap: false,
    });
    expect(parseDate("1279")).toEqual({
      year: 1279,
      month: null,
      day: null,
      leap: false,
    });
  });
});

describe("toYearFraction", () => {
  test("adds month and day as fractions of a year", () => {
    expect(toYearFraction(parseDate("1272"))).toBe(1272);
    expect(toYearFraction(parseDate("1272-07"))).toBeCloseTo(1272.5, 5);
    expect(toYearFraction(parseDate("1272-01-02"))).toBeCloseTo(
      1272 + 1 / 365,
      5,
    );
  });
});

describe("writtenParts", () => {
  test("keeps only the digits the precision vouches for", () => {
    const w = { sortDate: "1273-05-11", leapMonth: false };
    expect(writtenParts({ ...w, precision: "day" })).toEqual({
      year: 1273,
      month: 5,
      day: 11,
      leap: false,
    });
    expect(writtenParts({ ...w, precision: "month" })).toEqual({
      year: 1273,
      month: 5,
      day: null,
      leap: false,
    });
    expect(writtenParts({ ...w, precision: "season" })).toEqual({
      year: 1273,
      month: null,
      day: null,
      leap: false,
    });
    expect(writtenParts({ ...w, precision: "year" })?.month).toBeNull();
  });

  test("is null when the sort date is not YYYY-MM-DD", () => {
    expect(
      writtenParts({
        sortDate: "文永10年",
        precision: "month",
        leapMonth: false,
      }),
    ).toBeNull();
  });

  test("is null when the date is unknown", () => {
    expect(
      writtenParts({ sortDate: null, precision: "month", leapMonth: false }),
    ).toBeNull();
    expect(
      writtenParts({
        sortDate: "1273-05-01",
        precision: "unknown",
        leapMonth: false,
      }),
    ).toBeNull();
  });
});

describe("formatWritten", () => {
  test("month precision", () => {
    expect(
      formatWritten({
        text: "文永10年5月",
        sortDate: "1273-05-01",
        precision: "month",
        leapMonth: false,
      }),
    ).toEqual({ western: "1273 年 5 月", era: "文永十年" });
  });

  test("leap month", () => {
    expect(
      formatWritten({
        text: "文永10年閏5月11日",
        sortDate: "1273-05-11",
        precision: "day",
        leapMonth: true,
      }),
    ).toEqual({ western: "1273 年閏 5 月 11 日", era: "文永十年" });
  });

  test("year precision and unknown", () => {
    expect(
      formatWritten({
        text: "建長7年",
        sortDate: "1255-01-01",
        precision: "year",
        leapMonth: false,
      }),
    ).toEqual({ western: "1255 年", era: "建長七年" });
    expect(
      formatWritten({
        text: "不詳",
        sortDate: null,
        precision: "unknown",
        leapMonth: false,
      }),
    ).toBeNull();
  });

  test("a period that has no date keeps its own words", () => {
    for (const [text, sortDate] of [
      ["建治年間", null],
      ["弘安年間", "1278-01-01"],
    ] as const)
      expect(
        formatWritten({
          text,
          sortDate,
          precision: "unknown",
          leapMonth: false,
        }),
      ).toEqual({ western: null, era: text });
  });

  test("no date and no period words is null", () => {
    for (const text of ["-", "", "執筆年不明"])
      expect(
        formatWritten({
          text,
          sortDate: null,
          precision: "unknown",
          leapMonth: false,
        }),
      ).toBeNull();
  });

  test("era years past twenty and the first year", () => {
    expect(
      formatWritten({
        text: "弘安21年",
        sortDate: "1298-01-01",
        precision: "year",
        leapMonth: false,
      })?.era,
    ).toBe("弘安二十一年");
    expect(
      formatWritten({
        text: "建治元年6月",
        sortDate: "1275-06-01",
        precision: "month",
        leapMonth: false,
      })?.era,
    ).toBe("建治元年");
  });
});

describe("formatDateShort", () => {
  test("writes only the known digits", () => {
    expect(formatDateShort(parseDate("1271-09-12"))).toBe("1271.9.12");
    expect(formatDateShort(parseDate("1272-04"))).toBe("1272.4");
    expect(formatDateShort(parseDate("1279"))).toBe("1279");
  });

  test("marks a leap month", () => {
    expect(formatDateShort({ year: 1273, month: 5, day: 11, leap: true })).toBe(
      "1273.閏5.11",
    );
  });
});

describe("sourceLabel", () => {
  test("names dictionary entries and book pages", () => {
    expect(sourceLabel("詞典：一谷")).toBe("大詞典「一谷」");
    expect(sourceLabel("2:8")).toBe("第 2 冊第 8 頁");
    expect(sourceLabel("2:5～7")).toBe("第 2 冊第 5～7 頁");
  });

  test("leaves anything else as written", () => {
    expect(sourceLabel("御書全集")).toBe("御書全集");
  });
});
