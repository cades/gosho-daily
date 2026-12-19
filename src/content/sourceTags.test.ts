import { expect, test } from "vitest";

import { splitSourceTags, stripSourceTags } from "./sourceTags";

test("splits every tag kind", () => {
  expect(
    splitSourceTags("移到一谷〔詞典：一谷、佐渡流罪〕，見〔2:1～3〕〔推論〕。"),
  ).toEqual([
    { kind: "text", text: "移到一谷" },
    {
      kind: "tag",
      raw: "〔詞典：一谷、佐渡流罪〕",
      tag: { kind: "dictionary", headwords: ["一谷", "佐渡流罪"] },
    },
    { kind: "text", text: "，見" },
    {
      kind: "tag",
      raw: "〔2:1～3〕",
      tag: { kind: "page", volume: 2, firstPage: 1, lastPage: 3 },
    },
    { kind: "tag", raw: "〔推論〕", tag: { kind: "inference" } },
    { kind: "text", text: "。" },
  ]);
  expect(splitSourceTags("〔2:〕")).toEqual([{ kind: "text", text: "〔2:〕" }]);
});

test("a single page tag has equal first and last page", () => {
  expect(splitSourceTags("〔2:1〕")).toEqual([
    {
      kind: "tag",
      raw: "〔2:1〕",
      tag: { kind: "page", volume: 2, firstPage: 1, lastPage: 1 },
    },
  ]);
});

test("text without tags is one text piece and empty text has none", () => {
  expect(splitSourceTags("甲乙")).toEqual([{ kind: "text", text: "甲乙" }]);
  expect(splitSourceTags("")).toEqual([]);
});

test("stripSourceTags drops tags", () =>
  expect(stripSourceTags("甲〔2:1〕乙〔詞典：X〕")).toBe("甲乙"));
