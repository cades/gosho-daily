import { describe, expect, test } from "vitest";

import { sameDay } from "./sameDay";

const written = (
  sortDate: string | null,
  precision: "day" | "month" | "year" | "unknown" = "day",
  leapMonth = false,
) => ({ written: { text: "", sortDate, precision, leapMonth } });

describe("the one day a list of gosho was written on", () => {
  test("is named when every gosho shares it", () => {
    expect(sameDay([written("1268-10-11"), written("1268-10-11")])).toBe(
      "1268 年 10 月 11 日",
    );
  });

  test.each([
    ["another day", written("1268-10-12")],
    ["only the month", written("1268-10-11", "month")],
    ["no date", written(null, "unknown")],
    ["the leap month", written("1268-10-11", "day", true)],
  ])("is not named when one of them has %s", (_, other) => {
    expect(sameDay([written("1268-10-11"), other])).toBeNull();
  });

  test("is not named when they only share a month", () => {
    const item = written("1268-10-01", "month");
    expect(sameDay([item, item])).toBeNull();
  });

  test("is left on the row of a single gosho", () => {
    expect(sameDay([written("1268-10-11")])).toBeNull();
  });
});
