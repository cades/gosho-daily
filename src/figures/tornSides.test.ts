import { expect, test } from "vitest";

import { tornSides } from "./tornSides";

test.each([
  ["開頭缺損", true, false],
  ["前面有缺漏", true, false],
  ["前半篇欠缺", true, false],
  ["後面有缺漏", false, true],
  ["信末缺漏", false, true],
  ["以下欠缺", false, true],
  ["前面和後面都有缺漏", true, true],
  ["前後欠缺", true, true],
  ["開頭與結尾都有缺漏", true, true],
  ["只剩前半", false, true],
  ["現存只有後半", true, false],
  ["殘篇", false, false],
  ["中間有部分欠缺", false, false],
])("%s: torn at the front %s, at the back %s", (missing, front, back) => {
  expect(tornSides(missing)).toEqual({ front, back });
});

test("a whole letter is torn nowhere", () => {
  expect(tornSides(null)).toEqual({ front: false, back: false });
});
