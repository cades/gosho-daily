import { describe, expect, test } from "vitest";

import type { FigureCard } from "~/gosho-db/content";

import { renderCard } from "./blocks/renderBlock";

const textBlock = (text: string): FigureCard["blocks"][number] => ({
  type: "text",
  heading: null,
  text,
  sources: [],
});

type Timing = NonNullable<FigureCard["event"]>["letterTiming"];

const eventCard = (
  form: FigureCard["form"],
  letterTiming: Timing = null,
): FigureCard => ({
  form,
  title: "塚原問答",
  tab: "塚原問答",
  event: {
    name: "塚原問答",
    dateLine: "1272 年 1 月 16 日",
    letterTiming,
    page: null,
  },
  eventBlocks: [textBlock("共用的內容")],
  blocks: [textBlock("這一篇自己的內容")],
  sections: ["塚原問答"],
  extraItems: [],
  reading: null,
});

describe("what an event card calls the gosho it belongs to", () => {
  test.each([
    ["letter", "這封信裡"],
    ["work", "這一篇裡"],
    ["chart", "這張圖裡"],
  ] as const)(
    "the divider above the own words of a %s says %s",
    (form, divider) => {
      expect(renderCard(eventCard(form))).toContain(`>${divider}<`);
    },
  );

  test.each([
    ["letter", "before", "這封信寫在這件事之前"],
    ["letter", "sameYear", "跟這封信同一年"],
    ["letter", "during", "卡上有些事發生在這封信之後"],
    ["work", "before", "這一篇寫在這件事之前"],
    ["work", "sameYear", "跟這一篇同一年"],
    ["work", "during", "卡上有些事發生在這一篇之後"],
    ["chart", "before", "這張圖寫在這件事之前"],
    ["chart", "sameYear", "跟這張圖同一年"],
    ["chart", "during", "卡上有些事發生在這張圖之後"],
  ] as const)("a %s with timing %s says %s", (form, timing, line) => {
    expect(renderCard(eventCard(form, timing))).toContain(`>${line}<`);
  });
});
