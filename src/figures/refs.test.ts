import { expect, test } from "vitest";

import type { FigureBlock, FigureCard } from "~/gosho-db/content";

import {
  headwordsInBlocks,
  headwordsInCard,
  headwordsInEntity,
  sourcesInBlocks,
  uniqueEntityRefs,
} from "./refs";

function cardWith(changes: Partial<FigureCard>): FigureCard {
  return {
    title: "標題",
    tab: "短名",
    form: "letter",
    event: null,
    eventBlocks: [],
    blocks: [],
    sections: ["小節"],
    extraItems: [],
    reading: null,
    ...changes,
  };
}

const TEXT: FigureBlock = {
  type: "text",
  heading: null,
  text: "一句話",
  sources: ["〔詞典：佐渡書、寺泊〕", "〔1:335〕"],
};

const THINGS: FigureBlock = {
  type: "things",
  heading: null,
  look: "gift",
  partial: false,
  items: [
    {
      name: "銅錢",
      amount: "一貫文",
      term: "鵝目",
      sources: ["〔詞典：錢〕"],
    },
    { name: "油", amount: null, term: null, sources: [] },
  ],
};

test("collects the terms a card links to and the entries it cites", () => {
  expect(headwordsInBlocks([THINGS])).toEqual(["鵝目", "錢"]);
  expect(headwordsInBlocks([TEXT])).toEqual(["佐渡書", "寺泊"]);
});

test("collects the terms and the sources of the panels of a picture", () => {
  const picture: FigureBlock = {
    type: "picture",
    heading: null,
    panels: [
      {
        drawing: "clouded-mirror",
        caption: "「測試暗面」",
        meaning: "測試心甲",
        term: null,
        sources: ["〔1:2〕"],
      },
      {
        drawing: "polished-mirror",
        caption: "「測試亮面」",
        meaning: null,
        term: "測試詞丙",
        sources: ["〔詞典：銅鏡〕"],
      },
    ],
    between: null,
  };
  expect(headwordsInBlocks([picture])).toEqual(["測試詞丙", "銅鏡"]);
  expect(sourcesInBlocks([picture])).toEqual(["〔1:2〕", "〔詞典：銅鏡〕"]);
});

test("collects the source of a recipient's note", () => {
  expect(
    headwordsInBlocks([
      {
        type: "people",
        heading: null,
        groups: [
          {
            label: "收信人",
            look: "rows",
            partial: false,
            note: "賜予何人不詳",
            noteSources: ["〔詞典：白米一袋書〕"],
            people: [
              {
                name: "光日法師",
                line: null,
                page: null,
                term: "光日法師",
                sources: [],
              },
            ],
          },
        ],
      },
    ]),
  ).toEqual(["白米一袋書", "光日法師"]);
});

test("questions and answers cite their pages and no entry", () => {
  const qa: FigureBlock = {
    type: "qa",
    heading: null,
    items: [
      {
        label: "第一問",
        asker: null,
        question: "問句",
        answerer: null,
        answer: "回答",
        sources: ["〔2:2〕", "〔2:3〕"],
      },
    ],
  };
  expect(headwordsInBlocks([qa])).toEqual([]);
  expect(sourcesInBlocks([qa])).toEqual(["〔2:2〕", "〔2:3〕"]);
});

test("a card's entries come from its shared event, its own blocks and the sheet's extra lines", () => {
  expect(
    headwordsInCard(
      cardWith({
        eventBlocks: [TEXT],
        blocks: [THINGS],
        extraItems: [{ text: "依據", sources: ["〔詞典：塚原問答〕"] }],
      }),
    ),
  ).toEqual(["佐渡書", "寺泊", "鵝目", "錢", "塚原問答"]);
});

test("an entity page needs its own entry and the ones its facts cite", () => {
  expect(
    headwordsInEntity({
      headword: "富木常忍",
      facts: "下總國的武士〔詞典：富木常忍〕，住在若宮〔詞典：若宮〕。",
    }),
  ).toEqual(["富木常忍", "富木常忍", "若宮"]);
  expect(headwordsInEntity({ headword: null, facts: "" })).toEqual([]);
});

test("the same person is looked up once, but a place with the same name stays apart", () => {
  expect(
    uniqueEntityRefs([
      { kind: "person", name: "上野" },
      { kind: "person", name: "上野" },
      { kind: "place", name: "上野" },
    ]),
  ).toEqual([
    { kind: "person", name: "上野" },
    { kind: "place", name: "上野" },
  ]);
});

test("a source cited by several items is listed once", () => {
  expect(sourcesInBlocks([TEXT, TEXT])).toEqual(TEXT.sources);
});

test("collects the sources of an enlarged stretch and of the places in a list", () => {
  const moment = {
    date: null,
    leap: false,
    dateEnd: null,
    leapEnd: false,
    label: "去年",
    text: "一句話",
  };
  expect(
    sourcesInBlocks([
      {
        type: "timeline",
        heading: null,
        items: [{ ...moment, gap: null, sources: ["〔1:335〕"] }],
        zoom: {
          items: [
            {
              ...moment,
              elapsed: null,
              at: 0,
              sources: ["〔詞典：二月騷動〕"],
            },
          ],
        },
      },
      {
        type: "gosho_list",
        heading: null,
        partial: false,
        items: [],
        byPlace: {
          groups: [
            {
              label: "一谷",
              from: "1272-04",
              to: "1274-03",
              goshoIds: ["224"],
              sources: ["〔詞典：一谷〕"],
            },
          ],
        },
      },
    ]),
  ).toEqual(["〔1:335〕", "〔詞典：二月騷動〕", "〔詞典：一谷〕"]);
});
