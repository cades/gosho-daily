import { describe, expect, test } from "vitest";

import { yearDots } from "./yearDots";

type Precision = "day" | "month" | "year" | "unknown";

const letter = (
  goshoId: string,
  sortDate: string | null,
  precision: Precision = "day",
  { leapMonth = false, current = false } = {},
) => ({
  goshoId,
  current,
  written: { text: "", sortDate, precision, leapMonth },
});

const orderOf = (letters: Parameters<typeof yearDots>[0]) =>
  [...yearDots(letters)!.dots]
    .sort((a, b) => a.at - b.at)
    .map(({ goshoId }) => goshoId);

describe("the line of years above a list of gosho", () => {
  const acrossYears = [
    letter("011", "1260-07-01", "month"),
    letter("032", "1272-02-01", "month"),
    letter("039", "1273-04-25"),
    letter("088", "1276-07-21", "day", { current: true }),
  ];

  test("names the years at its two ends", () => {
    expect(yearDots(acrossYears)).toMatchObject({
      start: "1260 年",
      end: "1276 年",
    });
  });

  test("runs from the first gosho to the last and marks this one", () => {
    const { dots } = yearDots(acrossYears)!;
    expect(dots.map(({ at }) => at)).toEqual([
      0,
      expect.any(Number),
      expect.any(Number),
      1,
    ]);
    expect(dots.map(({ current }) => current)).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  test("puts a gosho known only by its year in the middle of that year", () => {
    expect(
      orderOf([
        letter("083", "1276-03-01", "month"),
        letter("093", "1276-01-01", "year"),
        letter("377", "1280-09-19"),
        letter("343", "1281-08-08"),
      ]),
    ).toEqual(["083", "093", "377", "343"]);
  });

  describe("within one year", () => {
    const withinOneYear = [
      letter("039", "1273-04-25"),
      letter("042", "1273-05-01", "month"),
      letter("041", "1273-05-28"),
      letter("043", "1273-05-11", "day", { leapMonth: true }),
    ];

    test("names the months, so that the two ends differ", () => {
      expect(yearDots(withinOneYear)).toMatchObject({
        start: "1273 年 4 月",
        end: "1273 年閏 5 月",
      });
    });

    test("puts a leap month after the month it repeats", () => {
      expect(orderOf(withinOneYear)).toEqual(["039", "042", "041", "043"]);
    });

    test("leaves out a gosho whose month is not known", () => {
      const letters = [...withinOneYear, letter("048", "1273-01-01", "year")];
      expect(orderOf(letters)).not.toContain("048");
    });

    test("is not drawn when too few months are known", () => {
      const letters = [
        ...withinOneYear.slice(0, 3),
        letter("048", "1273-01-01", "year"),
      ];
      expect(yearDots(letters)).toBeNull();
    });
  });

  test("is not drawn for fewer than four dated gosho", () => {
    expect(
      yearDots([...acrossYears.slice(0, 3), letter("100", null, "unknown")]),
    ).toBeNull();
  });

  test("is not drawn when every gosho has the same date", () => {
    expect(
      yearDots(
        ["195", "196", "197", "198"].map((id) => letter(id, "1268-10-11")),
      ),
    ).toBeNull();
  });

  test("is not drawn within one month, where both ends would read the same", () => {
    expect(
      yearDots(
        ["01", "08", "15", "28"].map((day) => letter(day, `1271-07-${day}`)),
      ),
    ).toBeNull();
  });
});
