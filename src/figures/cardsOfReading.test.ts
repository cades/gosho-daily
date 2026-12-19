import { describe, expect, test } from "vitest";

import type { FigureBlock, FigureCard } from "~/gosho-db/content";

import { cardsOfReading, ownCardsHeading } from "./cardsOfReading";

const TEXT: FigureBlock = {
  type: "text",
  heading: null,
  text: "一句話",
  sources: [],
};
const QA: FigureBlock = {
  type: "qa",
  heading: null,
  items: [
    {
      label: "第一問",
      asker: null,
      question: "問句",
      answerer: null,
      answer: "回答",
      sources: [],
    },
  ],
};

const card = (
  tab: string,
  reading: string | null,
  blocks: FigureBlock[] = [TEXT],
): FigureCard => ({
  title: tab,
  tab,
  form: "work",
  event: null,
  eventBlocks: [],
  blocks,
  sections: [tab],
  extraItems: [],
  reading,
});

const CARDS = [
  card("背景", null),
  card("第一段的問答", "042@4-95-1"),
  card("人物", null),
  card("第二段的問答", "042@4-99-1"),
];

const tabs = (cards: FigureCard[]) => cards.map(({ tab }) => tab);

describe("the cards of one reading", () => {
  test.each([
    ["042@4-95-1", ["第一段的問答"]],
    ["042@4-99-1", ["第二段的問答"]],
    ["042@4-103-1", []],
  ])("reading %s has its own cards apart from the shared ones", (id, own) => {
    const cards = cardsOfReading(CARDS, id);
    expect(tabs(cards.own)).toEqual(own);
    expect(tabs(cards.shared)).toEqual(["背景", "人物"]);
  });

  test.each<[string, string, FigureCard[]]>([
    [
      "every card has questions and answers",
      "這一段的問答",
      [card("問答", "r", [TEXT, QA])],
    ],
    [
      "one card has none",
      "這一段的圖卡",
      [card("問答", "r", [QA]), card("人物", "r")],
    ],
    [
      "the questions and answers are on the event",
      "這一段的問答",
      [{ ...card("問答", "r", []), eventBlocks: [QA] }],
    ],
  ])("when %s the section is called %s", (_, heading, own) => {
    expect(ownCardsHeading(own)).toBe(heading);
  });
});
