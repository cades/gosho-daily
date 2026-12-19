import { expect, test } from "vitest";

import { finishEstimate } from "./estimate";

test.each([
  [8, 1, "約 8 天"],
  [1, 1, "約 1 天"],
  [1, 30, "約 1 天"],
  [2, 13, "約 2 週"],
  [8, 7, "約 7 週"],
  [53, 1, "約 8 週"],
  [60, 1, "約 2 個月"],
  [74, 1, "約 2 個半月"],
  [53, 7, "約 1 年"],
  [74, 7, "約 1 年半"],
])("%i readings every %i days take %s", (remaining, intervalDays, expected) => {
  expect(finishEstimate(remaining, intervalDays)).toBe(expected);
});
