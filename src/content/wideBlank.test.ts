import { expect, test } from "vitest";

import { hasWideBlank } from "./wideBlank";

test.each([
  ["眼根　　　　　　　　　舌根", true],
  ["四月二十八日　　　　日　　蓮　花", true],
  ["正月十六日　日蓮", false],
  ["如果想測試一句沒有空白的白話，", false],
])("%s has a blank wide enough to pass the screen's edge: %s", (text, wide) => {
  expect(hasWideBlank(text)).toBe(wide);
});
