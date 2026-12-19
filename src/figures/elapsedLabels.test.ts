import { expect, test } from "vitest";

import { elapsedLabels } from "./elapsedLabels";

const rows = (...points: [elapsed: string | null, at: number][]) =>
  elapsedLabels(points.map(([elapsed, at]) => ({ elapsed, at }))).map(
    ({ elapsed, row }) => [elapsed, row],
  );

test("labels with room between them share one row", () => {
  expect(rows([null, 0], ["六十天", 0.4], ["一百五十天", 1])).toEqual([
    ["六十天", 0],
    ["一百五十天", 0],
  ]);
});

test("a label that would touch the next one moves up", () => {
  expect(rows([null, 0], ["一百二十天", 0.8], ["一百五十天", 1])).toEqual([
    ["一百二十天", 1],
    ["一百五十天", 0],
  ]);
});

test("three crowded labels take three rows", () => {
  expect(
    rows(
      [null, 0],
      ["一百二十天", 0.8],
      ["一百三十天", 0.87],
      ["一百五十天", 1],
    ),
  ).toEqual([
    ["一百二十天", 2],
    ["一百三十天", 1],
    ["一百五十天", 0],
  ]);
});
