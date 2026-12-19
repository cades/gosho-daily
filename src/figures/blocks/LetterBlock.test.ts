import { describe, expect, test } from "vitest";

import type { FigureBlockOf } from "~/gosho-db/content";

import { readAloud, renderBlock } from "./renderBlock";

const letter = (
  changes: Partial<FigureBlockOf<"letter">>,
): FigureBlockOf<"letter"> => ({
  type: "letter",
  heading: null,
  quote: null,
  signature: null,
  address: null,
  missing: null,
  sources: [],
  ...changes,
});

const lostPartsIn = (html: string) =>
  [...html.matchAll(/data-lost-part[^>]*>([^<]*)</g)].map(([, name]) => name);

describe("a letter of which only the damage is known", () => {
  test.each([
    ["前面有缺漏", ["前面"]],
    ["後面有缺漏", ["後面"]],
    ["前面和後面都有缺漏", ["後面", "前面"]],
    ["殘篇", []],
  ])("%s shows the lost parts %j from left to right", (missing, parts) => {
    expect(lostPartsIn(renderBlock(letter({ missing })))).toEqual(parts);
  });

  test("is read aloud once", () => {
    expect(
      readAloud(letter({ missing: "前面有缺漏" })).match(/前面/g),
    ).toHaveLength(1);
  });
});

describe("where a letter says that a part is lost", () => {
  const signature = "十月二十一日　日蓮";

  test("a lost beginning stands before what is left", () => {
    expect(readAloud(letter({ missing: "前面有缺漏", signature }))).toContain(
      `前面有缺漏${signature}`,
    );
    expect(
      readAloud(letter({ missing: "前面有缺漏", quote: "原話" })),
    ).toContain("前面有缺漏原話");
  });

  test("a lost end stands after what is left", () => {
    expect(readAloud(letter({ missing: "後面有缺漏", signature }))).toContain(
      `${signature}後面有缺漏`,
    );
    expect(
      readAloud(letter({ missing: "後面有缺漏", quote: "原話" })),
    ).toContain("原話後面有缺漏");
  });
});

describe("the width of the letter paper", () => {
  const widthOf = (changes: Partial<FigureBlockOf<"letter">>) =>
    Number(/data-paper="(\d+)"/.exec(renderBlock(letter(changes)))![1]);

  test("grows in steps with the number of columns written on it", () => {
    const widths = [19, 35, 44, 50].map((characters) =>
      widthOf({ quote: "雪".repeat(characters), signature: "日蓮" }),
    );
    expect(widths).toEqual([160, 192, 224, 224]);
  });

  test("leaves room for every part beside the quote", () => {
    const quote = "雪".repeat(45);
    expect(
      widthOf({
        quote,
        signature: "文永十年五月　　日　日蓮花押",
        address: "富木大人　回覆",
        missing: "前面有缺漏",
      }),
    ).toBe(256);
  });

  test("leaves room for the tag that says what is lost", () => {
    expect(
      widthOf({
        quote: "雪".repeat(23),
        signature: "五月十三日　日蓮",
        missing: "前面有缺漏",
      }),
    ).toBe(192);
  });

  test("a signature that does not fit in one column takes two", () => {
    const widthWith = (signature: string) =>
      widthOf({ quote: "雪".repeat(28), address: "富木大人", signature });
    expect(widthWith("日".repeat(13))).toBe(160);
    expect(widthWith("日".repeat(14))).toBe(192);
  });
});
