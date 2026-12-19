import { expect, test } from "vitest";

import { routeProgress } from "./routes";

test("route progress ignores retired readings", () => {
  expect(
    routeProgress(
      [
        { paragraphIds: ["a"], retired: false },
        { paragraphIds: ["b"], retired: true },
      ],
      new Set(["a"]),
    ),
  ).toEqual({ done: 1, total: 1 });
});
