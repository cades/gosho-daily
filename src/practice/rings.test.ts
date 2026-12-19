import { expect, test } from "vitest";

import {
  cheerLine,
  missingRingPrompt,
  monthSummaryLine,
  ringFill,
  xueBadge,
} from "./rings";

const rings = (xin: boolean, xing: boolean, xueCount: number) => ({
  xin,
  xing,
  xueCount,
});

test("ringFill fills a ring when its practice is done", () => {
  expect(ringFill(rings(true, false, 2))).toEqual({ xin: 1, xing: 0, xue: 1 });
  expect(ringFill(rings(false, true, 0))).toEqual({ xin: 0, xing: 1, xue: 0 });
});

test("xueBadge only shows from the second reading", () => {
  expect(xueBadge(0)).toBeNull();
  expect(xueBadge(1)).toBeNull();
  expect(xueBadge(2)).toBe("×2");
});

test("cheerLine celebrates only when all three rings are full", () => {
  expect(cheerLine(rings(true, true, 1))).toBe("三個圈都畫滿了！");
  expect(cheerLine(rings(true, true, 2))).toBe(
    "三個圈都畫滿了，還多讀了一段！",
  );
  expect(cheerLine(rings(true, true, 3))).toBe(
    "三個圈都畫滿了，還多讀了 2 段！",
  );
  expect(cheerLine(rings(false, true, 1))).toBeNull();
  expect(cheerLine(rings(true, true, 0))).toBeNull();
});

test("missingRingPrompt names the unfinished 信 and 行 rings", () => {
  expect(missingRingPrompt(rings(true, false, 1))).toBe(
    "還差「行」：寫下今天想挑戰的事？",
  );
  expect(missingRingPrompt(rings(false, true, 1))).toBe(
    "還差「信」：替早晨的勤行打個勾？",
  );
  expect(missingRingPrompt(rings(false, false, 1))).toBe(
    "還差「信」和「行」：勤行打個勾，再寫下今天想挑戰的事？",
  );
  expect(missingRingPrompt(rings(true, true, 1))).toBeNull();
});

test("monthSummaryLine lists only what was done", () => {
  expect(monthSummaryLine({ gongyoDays: 12, goals: 9, readings: 8 })).toBe(
    "這個月：勤行 12 天・訂了 9 個挑戰・讀了 8 段",
  );
  expect(monthSummaryLine({ gongyoDays: 0, goals: 3, readings: 0 })).toBe(
    "這個月：訂了 3 個挑戰",
  );
  expect(monthSummaryLine({ gongyoDays: 0, goals: 0, readings: 0 })).toBeNull();
});
