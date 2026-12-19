import remarkParse from "remark-parse";
import { unified } from "unified";
import { expect, test } from "vitest";

import { remarkSourceTags } from "./remarkSourceTags";

type Node = {
  type: string;
  value?: string;
  url?: string;
  data?: { hName?: string; hProperties?: Record<string, string> };
  children?: Node[];
};

function transform(markdown: string): Node {
  const processor = unified().use(remarkParse).use(remarkSourceTags);
  return processor.runSync(processor.parse(markdown)) as unknown as Node;
}

function collect(node: Node, predicate: (node: Node) => boolean): Node[] {
  return [
    ...(predicate(node) ? [node] : []),
    ...(node.children ?? []).flatMap((child) => collect(child, predicate)),
  ];
}

const tagNodes = (tree: Node) =>
  collect(tree, (node) => node.data?.hName === "source-tag");

test("turns tags in text into source-tag elements carrying the raw string", () => {
  const paragraph = transform("甲〔2:1〕乙〔推論〕丙").children![0]!;
  expect(
    paragraph.children!.map(
      (child) => child.value ?? child.data?.hProperties?.["data-raw"],
    ),
  ).toEqual(["甲", "〔2:1〕", "乙", "〔推論〕", "丙"]);
  expect(tagNodes(paragraph).map((node) => node.data?.hProperties)).toEqual([
    { "data-raw": "〔2:1〕" },
    { "data-raw": "〔推論〕" },
  ]);
});

test("keeps closing punctuation on the same line as the tag before it", () => {
  const paragraph = transform("甲〔2:1〕。」乙〔2:2〕〔2:3〕丙").children![0]!;
  const [oneLine] = collect(
    paragraph,
    (node) => node.data?.hProperties?.className === "whitespace-nowrap",
  );
  expect(
    oneLine!.children!.map(
      (child) => child.value ?? child.data?.hProperties?.["data-raw"],
    ),
  ).toEqual(["〔2:1〕", "。」"]);
  expect(
    paragraph.children!.map(
      (child) => child.value ?? child.data?.hProperties?.["data-raw"],
    ),
  ).toEqual(["甲", undefined, "乙", "〔2:2〕", "〔2:3〕", "丙"]);
});

test("leaves code and link URLs alone", () => {
  const tree = transform(
    "`〔2:1〕`\n\n```\n〔2:2〕\n```\n\n[連結](http://x/〔2:3〕)",
  );
  expect(tagNodes(tree)).toEqual([]);
  expect(collect(tree, (node) => node.type === "link")[0]!.url).toBe(
    "http://x/〔2:3〕",
  );
});

test("does not turn raw HTML into elements", () => {
  expect(
    collect(transform("<b>〔2:1〕</b>"), (node) => node.type === "html").length,
  ).toBeGreaterThan(0);
});

test("leaves malformed tags as text", () => {
  expect(tagNodes(transform("〔2:〕"))).toEqual([]);
});
