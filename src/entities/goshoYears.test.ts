import { describe, expect, it } from "vitest";

import { groupByYear, isWrittenDuring, squaresByYear } from "./goshoYears";

const EXILE = { from: "1271-10-10", to: "1274-03-13" };

function written(
  sortDate: string | null,
  precision = sortDate ? "day" : "unknown",
) {
  return { sortDate, precision, leapMonth: false };
}

const gosho = (sortDate: string | null, precision?: string) => ({
  written: written(sortDate, precision),
});

describe("isWrittenDuring", () => {
  it.each([
    ["the day before it starts", "1271-10-09", "day", false],
    ["the first day", "1271-10-10", "day", true],
    ["the last day", "1274-03-13", "day", true],
    ["the day after it ends", "1274-03-14", "day", false],
    ["a month it covers whole", "1271-11-01", "month", true],
    ["the month it starts in, day unknown", "1271-10-01", "month", false],
    ["the month it ends in, day unknown", "1274-03-01", "month", false],
    ["a year it covers whole", "1272-01-01", "year", true],
    ["the year it starts in, month unknown", "1271-01-01", "year", false],
    ["the year it ends in, month unknown", "1274-01-01", "year", false],
  ])("%s", (_, sortDate, precision, expected) => {
    expect(isWrittenDuring(written(sortDate, precision), EXILE)).toBe(expected);
  });

  it("an unknown date is not counted", () => {
    expect(isWrittenDuring(written(null), EXILE)).toBe(false);
  });

  it("reads a period given only in months as whole months", () => {
    const period = { from: "1272-04", to: "1274-03" };
    expect(isWrittenDuring(written("1272-04-01"), period)).toBe(true);
    expect(isWrittenDuring(written("1274-03-30"), period)).toBe(true);
    expect(isWrittenDuring(written("1274-04-01"), period)).toBe(false);
  });
});

describe("squaresByYear", () => {
  it("has a column for every year from 1255 to 1282", () => {
    const { columns } = squaresByYear([gosho("1273-04-25")], EXILE);
    expect(columns).toHaveLength(28);
    expect([columns[0]!.year, columns.at(-1)!.year]).toEqual([1255, 1282]);
  });

  it("puts each gosho in its year and marks the ones written in exile", () => {
    const { columns, duringExile } = squaresByYear(
      [gosho("1271-09-14"), gosho("1271-10-22"), gosho("1275-01-01", "year")],
      EXILE,
    );
    expect(columns.find(({ year }) => year === 1271)!.squares).toEqual([
      { duringExile: false },
      { duringExile: true },
    ]);
    expect(duringExile).toBe(1);
  });

  it("counts undated gosho without drawing them", () => {
    const { columns, undated } = squaresByYear(
      [gosho(null), gosho("1280-01-01", "unknown"), gosho("1280-01-01")],
      EXILE,
    );
    expect(undated).toBe(2);
    expect(columns.flatMap(({ squares }) => squares)).toHaveLength(1);
  });

  it("widens the years when a gosho falls outside them", () => {
    const { columns } = squaresByYear([gosho("1253-04-28")], EXILE);
    expect(columns[0]).toEqual({
      year: 1253,
      squares: [{ duringExile: false }],
    });
  });

  it("marks nothing when the exile is unknown", () => {
    expect(squaresByYear([gosho("1273-04-25")], null).duringExile).toBe(0);
  });
});

describe("groupByYear", () => {
  it("groups by year in order and puts undated gosho last", () => {
    const items = [
      gosho(null),
      gosho("1273-04-25"),
      gosho("1272-03-20"),
      gosho("1273-01-01", "year"),
    ];
    expect(groupByYear(items)).toEqual([
      { label: "1272 年", items: [items[2]] },
      { label: "1273 年", items: [items[1], items[3]] },
      { label: "年份不詳", items: [items[0]] },
    ]);
  });
});
