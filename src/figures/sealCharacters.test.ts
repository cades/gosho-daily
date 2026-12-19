import { expect, test } from "vitest";

import { sealCharacters } from "./sealCharacters";

test("uses the first character when it already tells people apart", () => {
  expect(sealCharacters(["富木常忍", "四條金吾"])).toEqual(["富", "四"]);
  expect(sealCharacters(["日朗"])).toEqual(["日"]);
});

test("people who share a first character get the first character of their own", () => {
  expect(
    sealCharacters(["日昭", "日朗", "日興", "日向", "日頂", "日持"]),
  ).toEqual(["昭", "朗", "興", "向", "頂", "持"]);
});

test("only the people whose first character repeats change", () => {
  expect(sealCharacters(["富木常忍", "四條金吾", "富木尼御前"])).toEqual([
    "常",
    "四",
    "尼",
  ]);
});

test("brackets are never shown in a circle", () => {
  expect(sealCharacters(["日（朗）", "日（興）"])).toEqual(["朗", "興"]);
});

test("a name with no character of its own keeps the first one", () => {
  expect(sealCharacters(["日朗", "日朗房"])).toEqual(["日", "房"]);
});

test("no two circles look the same while a name still has another character", () => {
  expect(sealCharacters(["日興上人", "日興", "日朗上人", "日朗法師"])).toEqual([
    "興",
    "日",
    "朗",
    "法",
  ]);
});
