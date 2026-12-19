import { expect, test } from "vitest";

import { sourceChipLabel } from "./sourceChip";
import { splitSourceTags } from "./sourceTags";
import type { SourceTag } from "./sourceTags";

function tagOf(raw: string): SourceTag {
  const [piece] = splitSourceTags(raw);
  if (piece?.kind !== "tag") throw new Error(`not a tag: ${raw}`);
  return piece.tag;
}

test("dictionary tags read as 大詞典", () => {
  expect(sourceChipLabel(tagOf("〔詞典：如說修行抄〕"))).toBe("大詞典");
  expect(sourceChipLabel(tagOf("〔詞典：一谷、佐渡〕"))).toBe("大詞典");
});

test("inference tags read as 待查證", () => {
  expect(sourceChipLabel(tagOf("〔推論〕"))).toBe("待查證");
});

test("page tags use the resolved page label", () => {
  expect(sourceChipLabel(tagOf("〔2:8〕"), "第2冊 第8頁")).toBe("第2冊 第8頁");
  expect(sourceChipLabel(tagOf("〔2:8～9〕"), "第2冊 第8～9頁")).toBe(
    "第2冊 第8～9頁",
  );
});
