import { describe, expect, test } from "vitest";

import type { FigureBlockOf } from "~/gosho-db/content";

import { readAloud, renderBlock } from "./renderBlock";

describe("a timeline whose last stretch is enlarged", () => {
  const moment = { leap: false, dateEnd: null, leapEnd: false, sources: [] };
  const timeline: FigureBlockOf<"timeline"> = {
    type: "timeline",
    heading: null,
    items: [
      {
        ...moment,
        date: "1247",
        label: null,
        text: "寶治會戰",
        gap: null,
        current: false,
      },
      {
        ...moment,
        date: "1272-02",
        label: null,
        text: "又發生戰事",
        gap: "二十六年",
        current: false,
      },
    ],
    zoom: {
      items: [
        {
          ...moment,
          date: "1271-09-12",
          label: "去年九月十二日",
          text: "被幕府逮捕",
          elapsed: null,
          at: 0,
        },
        {
          ...moment,
          date: null,
          label: null,
          text: null,
          elapsed: "六十天",
          at: 0.4,
        },
        {
          ...moment,
          date: "1272-02-11",
          label: "今年二月十一日、十七日",
          text: "「測試的事發生了！」",
          elapsed: "一百五十天",
          at: 1,
        },
      ],
    },
  };

  test("reads as one sentence counted from the first day", () => {
    const text = readAloud(timeline);
    expect(text).toContain("寶治會戰1247 年");
    expect(text).toContain("隔了二十六年又發生戰事");
    expect(text).toContain("從去年九月十二日算起，六十天、一百五十天");
    expect(text).toContain("去年九月十二日被幕府逮捕");
    expect(text).toContain("今年二月十一日、十七日「測試的事發生了！」");
  });

  test("says in words that the lower line enlarges the last stretch", () => {
    expect(renderBlock(timeline)).toContain("把最後一小段放大");
  });

  test("puts each length of time where its number falls", () => {
    expect(renderBlock(timeline)).toContain("left:40%");
  });

  test("counts from the date when the start has no words for it", () => {
    const block = structuredClone(timeline);
    block.zoom!.items[0]!.label = null;
    expect(readAloud(block)).toContain("從1271.9.12算起");
  });

  test("keeps what a point in the middle says", () => {
    const block = structuredClone(timeline);
    block.zoom!.items[1]!.text = "京都起了風聲";
    expect(readAloud(block)).toContain("六十天京都起了風聲");
  });

  test("is drawn as before without a zoom", () => {
    const html = renderBlock({ ...timeline, zoom: null });
    expect(html).not.toContain("放大");
    expect(html).toContain("二十六年");
  });
});

describe("a timeline that shows when the letter was written", () => {
  type Item = FigureBlockOf<"timeline">["items"][number];
  const item = (
    date: string,
    text: string,
    gap: string | null = null,
  ): Item => ({
    date,
    leap: false,
    dateEnd: null,
    leapEnd: false,
    label: null,
    text,
    gap,
    sources: [],
    current: false,
  });
  const letter = { ...item("1274-02-21", "這封信"), current: true };
  const timeline = (...items: Item[]): FigureBlockOf<"timeline"> => ({
    type: "timeline",
    heading: null,
    items,
    zoom: null,
  });
  const departure = item("1271-10-10", "離開依智，前往佐渡");
  const release = item("1274-03-13", "流罪結束", "二年五個月");

  test("marks the letter on a line at its place in time", () => {
    const html = renderBlock(timeline(departure, letter, release));
    const [, at] = /left:clamp\([^,]+, ([\d.]+)%/.exec(html)!;
    expect(Number(at)).toBeGreaterThan(95);
    expect(Number(at)).toBeLessThan(100);
  });

  test("counts the length of time from the start, not from the letter", () => {
    const text = readAloud(timeline(departure, letter, release));
    expect(text).toContain("1274.2.21這封信");
    expect(text).toContain("1274.3.13（從1271.10.10算起二年五個月）流罪結束");
  });

  test("gives the letter a row of its own in a list", () => {
    const html = renderBlock(
      timeline(departure, item("1272-04", "移到一谷"), letter, release),
    );
    expect(html.match(/<li/g)).toHaveLength(4);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).not.toContain("二年五個月");
  });

  describe("when something on it happened on the day of the letter", () => {
    const sent = {
      ...item("1268-10-11", "寄出十一封信", "兩個月後"),
      current: true,
    };
    const list = timeline(
      item("1268-01-18", "國書送達"),
      item("1268-08-21", "上奏執權"),
      sent,
      item("1269", "國書再度送達", "隔年"),
    );

    test("marks that item and keeps what it says", () => {
      const text = readAloud(list);
      expect(text).toContain("寄出十一封信這封信");
      expect(renderBlock(list).match(/aria-current="true"/g)).toHaveLength(1);
    });

    test("keeps the length of time after it", () => {
      expect(readAloud(list)).toContain("隔年");
    });

    test("does not take that item off the line of years", () => {
      const html = renderBlock(timeline(item("1268-01-18", "國書送達"), sent));
      expect(html).toContain("國書送達");
      expect(
        readAloud(timeline(item("1268-01-18", "國書送達"), sent)),
      ).toContain("寄出十一封信這封信");
    });
  });
});
