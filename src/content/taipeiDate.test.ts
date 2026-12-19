import { expect, test } from "vitest";

import { formatTaipeiDateTime } from "./taipeiDate";

test("formats in UTC+8 regardless of runtime timezone", () => {
  expect(formatTaipeiDateTime(new Date("2026-11-16T17:30:00Z"))).toBe(
    "2026-11-17 01:30",
  );
  expect(formatTaipeiDateTime(new Date("2026-01-01T00:05:00Z"))).toBe(
    "2026-01-01 08:05",
  );
});
