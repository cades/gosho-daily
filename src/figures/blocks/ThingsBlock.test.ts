import { describe, expect, test } from "vitest";

import type { FigureBlockOf } from "~/gosho-db/content";

import { readAloud, renderBlock } from "./renderBlock";

type Things = FigureBlockOf<"things">;

const gifts = (
  items: [name: string, amount: string | null][],
  partial = false,
): Things => ({
  type: "things",
  heading: null,
  look: "gift",
  partial,
  items: items.map(([name, amount]) => ({
    name,
    amount,
    term: null,
    sources: [],
  })),
});

const picturesIn = (block: Things) =>
  [...renderBlock(block).matchAll(/<svg aria-hidden="true"[^]*?<\/svg>/g)]
    .map(([svg]) => svg)
    .filter((svg) => svg.includes("gift-ink"));

describe("gifts with their pictures", () => {
  test("every gift has its own decorative picture", () => {
    const pictures = picturesIn(
      gifts([
        ["白米", "一袋"],
        ["芋頭", "一馱"],
        ["銅錢", "一貫文"],
      ]),
    );
    expect(new Set(pictures).size).toBe(3);
  });

  test("a gift nobody drew is a plain bundle", () => {
    const [unknown, other] = picturesIn(
      gifts([
        ["各種物品", null],
        ["青麥絲捲", null],
      ]),
    );
    expect(unknown).toBeDefined();
    expect(unknown).toBe(other);
  });

  test("names and amounts stay text", () => {
    const text = readAloud(
      gifts(
        [
          ["白米", "一袋"],
          ["佳酒", null],
        ],
        true,
      ),
    );
    expect(text).toMatch(/^白米一袋佳酒這裡沒有列出全部/);
  });

  test("says in words that a list of books is not complete", () => {
    expect(
      readAloud({ ...gifts([["法華經", null]], true), look: "book" }),
    ).toMatch(/法華經沒有列出全部/);
  });

  test("one or two books have their amounts beside them, more below", () => {
    const layoutOf = (count: number) =>
      /data-amount="(\w+)"/.exec(
        renderBlock({
          ...gifts(
            Array.from(
              { length: count },
              () => ["法華經", "十卷"] as const,
            ).map(([name, amount]) => [name, amount]),
          ),
          look: "book",
        }),
      )![1];
    expect([1, 2, 3].map(layoutOf)).toEqual(["beside", "beside", "below"]);
  });

  test("books keep their covers", () => {
    expect(
      picturesIn({ ...gifts([["貞觀政要", null]]), look: "book" }),
    ).toEqual([]);
  });
});
