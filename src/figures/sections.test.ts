import { expect, test } from "vitest";

import { sectionsOfCard, splitSections } from "./sections";

const BACKGROUND = [
  "### 在佐渡執筆\n\n第一段〔1:342〕。\n\n第二段。",
  "### 信裡提到的人\n\n- 富木常忍\n- 伊澤居士",
].join("\n\n");

test("splits the background at its third-level headings and keeps the text as written", () => {
  expect(splitSections(BACKGROUND)).toEqual([
    { heading: "在佐渡執筆", text: "第一段〔1:342〕。\n\n第二段。" },
    { heading: "信裡提到的人", text: "- 富木常忍\n- 伊澤居士" },
  ]);
});

test("text before the first heading becomes a section without a heading", () => {
  expect(splitSections(`開頭的話。\n\n${BACKGROUND}`)[0]).toEqual({
    heading: null,
    text: "開頭的話。",
  });
});

test("an empty background has no sections", () => {
  expect(splitSections("")).toEqual([]);
});

test("a card opens its own sections, and the first card also opens text that has no heading", () => {
  const sections = splitSections(`開頭的話。\n\n${BACKGROUND}`);
  const card = { sections: ["信裡提到的人"] };
  const headings = (isFirstCard: boolean) =>
    sectionsOfCard(sections, card, isFirstCard).map(({ heading }) => heading);
  expect(headings(false)).toEqual(["信裡提到的人"]);
  expect(headings(true)).toEqual([null, "信裡提到的人"]);
});
