import { describe, expect, test } from "vitest";

import {
  firstUnreadReading,
  goshoProgress,
  sortTimeline,
  timelinePosition,
} from "./timeline";

test("timeline position never parses dates as Gregorian", () => {
  expect(timelinePosition("1273-05-01", "month")).toBeCloseTo(1273 + 4 / 12);
  expect(timelinePosition("1273-05-30", "day")).toBeCloseTo(
    1273 + 4 / 12 + 29 / 372,
  );
  expect(timelinePosition("1278-01-01", "unknown")).toBeNull();
  expect(timelinePosition(null, "unknown")).toBeNull();
});

test("same date sorts by number", () => {
  expect(
    sortTimeline([
      { id: "b", number: "043", sortDate: "1273-05-01" },
      { id: "a", number: "042", sortDate: "1273-05-01" },
    ]).map((g) => g.id),
  ).toEqual(["a", "b"]);
});

describe("goshoProgress", () => {
  const readings = [{ paragraphIds: ["a", "b"] }, { paragraphIds: ["c"] }];
  test("none, partial, done", () => {
    expect(goshoProgress(readings, new Set())).toBe("none");
    expect(goshoProgress(readings, new Set(["a"]))).toBe("partial");
    expect(goshoProgress(readings, new Set(["a", "b"]))).toBe("partial");
    expect(goshoProgress(readings, new Set(["a", "b", "c"]))).toBe("done");
  });
  test("no readings is none", () => {
    expect(goshoProgress([], new Set(["a"]))).toBe("none");
  });
});

describe("firstUnreadReading", () => {
  const readings = [{ paragraphIds: ["a"] }, { paragraphIds: ["b"] }];
  test("first uncovered reading", () => {
    expect(firstUnreadReading(readings, new Set(["a"]))).toBe(readings[1]);
  });
  test("all covered falls back to the first", () => {
    expect(firstUnreadReading(readings, new Set(["a", "b"]))).toBe(readings[0]);
  });
});
