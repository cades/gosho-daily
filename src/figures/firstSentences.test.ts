import { expect, test } from "vitest";

import { firstSentences } from "./firstSentences";

test("keeps the first sentences together with their source tags", () => {
  const facts =
    "他是武士〔詞典：富木常忍〕。\n他的原配是大田乘明之姊〔詞典：富木常忍〕。\n第三句〔1:1〕。";
  expect(firstSentences(facts, 2)).toBe(
    "他是武士〔詞典：富木常忍〕。\n他的原配是大田乘明之姊〔詞典：富木常忍〕。",
  );
});

test("a full stop inside a quotation does not end the sentence", () => {
  expect(firstSentences("他說「好。真好。」就走了。後來呢。", 1)).toBe(
    "他說「好。真好。」就走了。",
  );
});

test("returns everything when there are not enough sentences", () => {
  expect(firstSentences("只有一句", 2)).toBe("只有一句");
});
