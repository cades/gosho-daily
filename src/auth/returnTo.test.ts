import { expect, test } from "vitest";

import { safeReturnTo } from "./returnTo";

test.each([
  ["/r/042/2-1-1", "/r/042/2-1-1"],
  ["/r/1?x=2", "/r/1?x=2"],
  ["//evil.example", "/"],
  ["https://evil.example", "/"],
  ["/\\evil.example", "/"],
  ["/\t/evil.example", "/"],
  ["", "/"],
  [null, "/"],
  [undefined, "/"],
])("safeReturnTo(%s) = %s", (input, expected) =>
  expect(safeReturnTo(input)).toBe(expected),
);
