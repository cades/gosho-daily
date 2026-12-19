import { describe, expect, test } from "vitest";

import type { FigureBlockOf } from "~/gosho-db/content";

import { renderBlock } from "./renderBlock";

type Node = FigureBlockOf<"tree">["nodes"][number];

const node = (id: string, parent: string | null): Node => ({
  id,
  parent,
  name: id,
  relation: null,
  line: null,
  tone: null,
  page: null,
  term: null,
  sources: [],
});

const boxesOf = (...nodes: Node[]) => {
  const html = renderBlock({ type: "tree", heading: null, nodes });
  return Object.fromEntries(
    nodes.map(({ name }) => {
      const before = html.slice(0, html.indexOf(`>${name}</span>`));
      const box = [...before.matchAll(/class="([^"]*rounded-lg[^"]*)"/g)].at(
        -1,
      )!;
      return [name, box[1]!.includes("w-fit") ? "narrow" : "full"];
    }),
  );
};

describe("the width of a box in a tree", () => {
  test("an only child is no wider than its parent", () => {
    expect(
      boxesOf(node("北條時賴", null), node("北條時宗", "北條時賴")),
    ).toEqual({ 北條時賴: "narrow", 北條時宗: "narrow" });
  });

  test("children side by side fill their columns", () => {
    expect(
      boxesOf(node("上皇", null), node("長子", "上皇"), node("次子", "上皇")),
    ).toEqual({ 上皇: "narrow", 長子: "full", 次子: "full" });
  });

  test("an only child below one of two columns fills that column", () => {
    const boxes = boxesOf(
      node("上皇", null),
      node("長子", "上皇"),
      node("次子", "上皇"),
      node("孫子", "長子"),
    );
    expect(boxes).toMatchObject({ 長子: "full", 孫子: "full" });
  });

  test("a chain of only children stays narrow to the end", () => {
    const boxes = boxesOf(
      node("祖父", null),
      node("父親", "祖父"),
      node("兒子", "父親"),
    );
    expect(boxes).toMatchObject({ 父親: "narrow", 兒子: "narrow" });
  });
});

describe("the few words about someone in a tree", () => {
  const tagClass = (tone: Node["tone"]) => {
    const line = "在京都遇害";
    const html = renderBlock({
      type: "tree",
      heading: null,
      nodes: [
        node("北條時宗", null),
        { ...node("時輔", "北條時宗"), line, tone },
      ],
    });
    return new RegExp(`class="([^"]*)">${line}<`).exec(html)![1]!;
  };

  test("are red only when they tell of a misfortune", () => {
    expect(tagClass("alert")).toContain("bg-accent");
    expect(tagClass(null)).not.toContain("accent");
  });
});

describe("the line down the side of four children", () => {
  const railHeights = (relation: string | null) => {
    const children = ["日昭", "日朗", "日興", "日向"].map((name) => ({
      ...node(name, "日蓮"),
      relation,
    }));
    const html = renderBlock({
      type: "tree",
      heading: null,
      nodes: [node("日蓮", null), ...children],
    });
    return [...html.matchAll(/class="[^"]*\btop-0 (h-\S+) w-3 /g)].map(
      ([, height]) => height,
    );
  };

  test("ends at the middle of the boxes, with or without words above them", () => {
    const [withWords, ...others] = railHeights("弟子");
    const [withoutWords] = railHeights(null);
    expect(others).toEqual([withWords]);
    expect(withWords).toBe("h-10");
    expect(withoutWords).toBe("h-[18px]");
  });
});

describe("five children in two rows", () => {
  const html = renderBlock({
    type: "tree",
    heading: null,
    nodes: [
      node("日蓮", null),
      ...["日昭", "日朗", "日興", "日向", "日頂"].map((name) =>
        node(name, "日蓮"),
      ),
    ],
  });

  test("the second row is reached from the sides, not through the first", () => {
    expect(html.match(/ w-3 border-b-2 /g)).toHaveLength(2);
    expect(html).not.toContain("justify-self-center");
  });
});

describe("a box without an explanation to open", () => {
  const boxClass = (term: string | null) => {
    const html = renderBlock({
      type: "tree",
      heading: null,
      nodes: [node("日蓮", null), { ...node("日位", "日蓮"), term }],
    });
    const before = html.slice(0, html.indexOf(">日位</span>"));
    return [...before.matchAll(/class="([^"]*rounded-lg[^"]*)"/g)].at(-1)![1]!;
  };

  test("has the same border as the others", () => {
    expect(boxClass(null)).toContain("border-ring-xue");
    expect(boxClass("日位")).toContain("border-ring-xue");
  });
});
