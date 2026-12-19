import { expect, test } from "vitest";

import { completedParagraphSet, isCovered } from "./coverage";

test("coverage is the union of all completions", () => {
  const done = completedParagraphSet([
    { paragraphIds: ["a", "b"] },
    { paragraphIds: ["c"] },
  ]);
  expect(isCovered(["a", "b", "c"], done)).toBe(true);
  expect(isCovered(["a", "d"], done)).toBe(false);
  expect(isCovered([], done)).toBe(false);
});

test("nothing is covered without completions", () => {
  expect(isCovered(["a"], completedParagraphSet([]))).toBe(false);
});
