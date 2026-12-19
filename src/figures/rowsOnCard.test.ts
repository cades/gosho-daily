import { expect, test } from "vitest";

import type { GoshoItem } from "./GoshoRow";
import { rowsOnCard } from "./rowsOnCard";

function letters(
  prefix: string,
  count: number,
  changes: Partial<GoshoItem> = {},
): GoshoItem[] {
  return Array.from({ length: count }, (_, index) => ({
    goshoId: `${prefix}${index + 1}`,
    title: "短篇名",
    written: {
      text: "",
      sortDate: "1272-03-20",
      precision: "day",
      leapMonth: false,
    },
    recipient: "富木常忍",
    volume: 1,
    firstPage: 1,
    current: false,
    note: null,
    ...changes,
  }));
}

const idsOf = (groups: GoshoItem[][]) =>
  groups.map((group) => group.map(({ goshoId }) => goshoId).join(" "));

test("shows a short list whole", () => {
  expect(idsOf(rowsOnCard([letters("a", 6)]))).toEqual(["a1 a2 a3 a4 a5 a6"]);
});

test("shows the first six of a long list", () => {
  expect(idsOf(rowsOnCard([letters("a", 9)]))).toEqual(["a1 a2 a3 a4 a5 a6"]);
});

test("shows every place before a place gets more rows", () => {
  expect(
    idsOf(rowsOnCard([letters("a", 1), letters("b", 2), letters("c", 7)])),
  ).toEqual(["a1", "b1 b2", "c1 c2 c3"]);
  expect(
    idsOf(rowsOnCard([letters("a", 5), letters("b", 5), letters("c", 5)])),
  ).toEqual(["a1 a2", "b1 b2", "c1 c2"]);
});

test("a place gets at most three rows even when there is room", () => {
  expect(idsOf(rowsOnCard([letters("a", 1), letters("b", 7)]))).toEqual([
    "a1",
    "b1 b2 b3",
  ]);
});

test("this gosho stays visible however late it was written", () => {
  const late = letters("b", 7);
  late[6]!.current = true;
  expect(idsOf(rowsOnCard([letters("a", 4), late]))).toEqual([
    "a1 a2 a3",
    "b1 b2 b7",
  ]);
  expect(idsOf(rowsOnCard([late]))).toEqual(["b1 b2 b3 b4 b5 b7"]);
});

test("rows with long titles and notes take the place of several rows", () => {
  const long = letters("a", 6, {
    title: "如來滅後五五百歲始觀心本尊抄",
    recipient: "門下一同（富木常忍、四條賴基）",
    note: "一二三四五六七八九十一二三四五六七八九十一二三四",
  });
  const shown = rowsOnCard([long])[0]!;
  expect(shown.length).toBeGreaterThanOrEqual(2);
  expect(shown.length).toBeLessThan(6);
});

test("a place keeps its row when long rows leave room for only a few", () => {
  const long = {
    title: "如來滅後五五百歲始觀心本尊抄",
    recipient: "門下一同（富木常忍）",
    note: "一二三四五六七八九十一二三四五六七八九十一二三四",
  };
  const middle = letters("b", 2, long);
  middle[1]!.current = true;
  expect(
    idsOf(rowsOnCard([letters("a", 1, long), middle, letters("c", 4, long)])),
  ).toEqual(["a1", "b2", "c1"]);
});

test("rows without a date have room for longer titles", () => {
  const long = letters("a", 6, {
    title: "一二三四五六七八九十一二",
    note: "一二三四五六七八九十一二三四五六",
  });
  const withDates = rowsOnCard([long])[0]!;
  const withoutDates = rowsOnCard([long], { hasDates: false })[0]!;
  expect(withoutDates.length).toBeGreaterThan(withDates.length);
});
