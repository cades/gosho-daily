import { describe, expect, test } from "vitest";

import { placeStrip, shortPlaceName } from "./placeStrip";

type Place = { label: string; from: string | null; to: string | null };

const TSUKAHARA = { label: "塚原三昧堂", from: "1271-11-01", to: "1272-04" };
const ICHINOSAWA = { label: "一谷", from: "1272-04", to: "1274-03" };

const letter = (
  sortDate: string | null,
  precision: "day" | "month" | "season" | "year" | "unknown" = "day",
  leapMonth = false,
) => ({
  goshoId: `${sortDate}`,
  written: { text: "", sortDate, precision, leapMonth },
  current: false,
});

const strip = (places: Place[], ...items: ReturnType<typeof letter>[]) =>
  placeStrip(places, items);

describe("the places along the strip", () => {
  test("run from the first letter to the last month of the last stay", () => {
    const { start, end, segments, dots } = strip(
      [{ label: "寺泊", from: null, to: null }, TSUKAHARA, ICHINOSAWA],
      letter("1271-10-22"),
      letter("1272-03-20"),
    );
    expect([start, end]).toEqual(["1271 年 10 月", "1274 年 3 月"]);
    expect(segments.map(({ label }) => label)).toEqual(["塚原三昧堂", "一谷"]);
    expect(dots[0]!.at).toBe(0);
    expect(segments[0]!.from).toBeCloseTo(0.3 / 29.3);
    expect(segments[1]!.to).toBe(1);
  });

  test("a stay ends where the next one starts in a month they share", () => {
    const { segments, dots } = strip(
      [TSUKAHARA, ICHINOSAWA],
      letter("1272-03-20"),
      letter("1272-04-10"),
    );
    expect(segments[0]!.to).toBe(segments[1]!.from);
    expect(dots[0]!.at).toBeLessThan(segments[0]!.to);
    expect(dots[1]!.at).toBeGreaterThan(segments[1]!.from);
  });

  test("a letter after the last stay makes the strip longer", () => {
    const { end, segments } = strip([ICHINOSAWA], letter("1274-05-17"));
    expect(end).toBe("1274 年 5 月");
    expect(segments[0]!.to).toBeLessThan(1);
  });

  test("a letter on the first day of a month is named after that month", () => {
    expect(strip([ICHINOSAWA], letter("1274-05-01")).end).toBe("1274 年 5 月");
  });

  test("a letter known only to the month sits in the middle of it", () => {
    const { dots } = strip(
      [ICHINOSAWA],
      letter("1272-04-16"),
      letter("1272-04-01", "month"),
    );
    expect(dots[1]!.at).toBeCloseTo(dots[0]!.at);
  });

  test("a letter in a leap month comes after the whole month before it", () => {
    const { dots } = strip(
      [ICHINOSAWA],
      letter("1273-05-29"),
      letter("1273-05-01", "day", true),
    );
    expect(dots[1]!.at).toBeGreaterThan(dots[0]!.at);
  });

  test("letters without a month are left to the list", () => {
    const { dots, start } = strip(
      [ICHINOSAWA],
      letter("1271-01-01", "year"),
      letter("1271-01-01", "season"),
      letter(null, "unknown"),
    );
    expect(dots).toEqual([]);
    expect(start).toBe("1272 年 4 月");
  });

  test("two stays at one place are two segments", () => {
    const { segments } = strip([
      { label: "鎌倉", from: "1268", to: "1270" },
      { label: "一谷", from: "1272-04", to: "1274-03" },
      { label: "鎌倉", from: "1274-03", to: "1274-05" },
    ]);
    expect(segments.map(({ place }) => place)).toEqual([0, 1, 2]);
  });

  test("a stay of one day still has a width", () => {
    const { segments } = strip([
      { label: "池上", from: "1282-10-13", to: "1282-10-13" },
      { label: "身延", from: "1274-05", to: "1282-09" },
    ]);
    const ikegami = segments.find(({ label }) => label === "池上")!;
    expect(ikegami.to).toBeGreaterThan(ikegami.from);
  });
});

describe("the name inside a segment", () => {
  const namesOf = (places: Place[]) =>
    strip(places).segments.map(({ name }) => name);

  test("is shortened when the whole name does not fit", () => {
    expect(namesOf([TSUKAHARA, ICHINOSAWA])).toEqual(["塚原", "一谷"]);
    expect(namesOf([TSUKAHARA])).toEqual(["塚原三昧堂"]);
  });

  test("is left to the list when even the short name does not fit", () => {
    expect(
      namesOf([
        { label: "依智", from: "1271-09-12", to: "1271-10-10" },
        ICHINOSAWA,
      ]),
    ).toEqual([null, "一谷"]);
  });

  test("is left out where a shorter stay covers part of it", () => {
    const segments = strip([
      { label: "佐渡", from: "1271-11", to: "1274-03" },
      ICHINOSAWA,
    ]).segments;
    expect(segments.map(({ label, name }) => [label, name])).toEqual([
      ["佐渡", null],
      ["一谷", "一谷"],
    ]);
  });

  test("drops the name of the hall", () => {
    expect(shortPlaceName("塚原三昧堂")).toBe("塚原");
    expect(shortPlaceName("一谷")).toBe("一谷");
  });
});
