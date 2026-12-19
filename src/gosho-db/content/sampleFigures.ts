import type { ContentEntityPage, FigureBlock, FigureCard } from "./figures";

const PAGE_SOURCE = ["〔9:1〕"];
const DICTIONARY_SOURCE = ["〔詞典：測試詞條甲〕"];

export const SAMPLE_FIGURES_BACKGROUND = [
  "### 收信人是誰\n\n南條時光是測試收信人〔詞典：測試詞條甲〕。",
  "### 測試背景\n\n測試時代背景，見〔9:2〕。",
  "### 測試流罪\n\n測試流罪的經過〔詞典：測試詞條乙〕。",
].join("\n\n");

function sampleEventBlocks(): FigureBlock[] {
  return [
    {
      type: "crowd",
      heading: null,
      count: "數百人",
      who: "測試僧侶等",
      place: "測試場地",
      sources: DICTIONARY_SOURCE,
    },
    {
      type: "tree",
      heading: "測試關係",
      nodes: [
        {
          id: "top",
          parent: null,
          name: "測試家族",
          relation: null,
          line: null,
          tone: null,
          page: null,
          term: null,
          sources: DICTIONARY_SOURCE,
        },
        {
          id: "child",
          parent: "top",
          name: "南條時光",
          relation: "測試次男",
          line: "住在上野",
          tone: null,
          page: { kind: "person", name: "南條時光" },
          term: null,
          sources: DICTIONARY_SOURCE,
        },
      ],
    },
  ];
}

function recipientCard(): FigureCard {
  return {
    title: "寫給測試收信人的信",
    tab: "信和供養",
    form: "letter",
    event: null,
    eventBlocks: [],
    blocks: [
      {
        type: "letter",
        heading: null,
        quote: "測試原話，請大家一起閱讀。",
        signature: "測試年一月　測試署名",
        address: "給測試收信人",
        missing: null,
        sources: PAGE_SOURCE,
      },
      {
        type: "people",
        heading: null,
        groups: [
          {
            label: "收信人",
            receives: true,
            look: "rows",
            partial: false,
            note: "測試詞典：另有一說",
            noteSources: DICTIONARY_SOURCE,
            people: [
              {
                name: "南條時光",
                line: "測試的一句身分",
                page: { kind: "person", name: "南條時光" },
                term: null,
                sources: DICTIONARY_SOURCE,
              },
            ],
          },
          {
            label: "信裡提到的人",
            receives: false,
            look: "chips",
            partial: true,
            note: null,
            noteSources: [],
            people: [
              {
                name: "測試詞語甲",
                line: null,
                page: null,
                term: "測試詞語甲",
                sources: PAGE_SOURCE,
              },
              {
                name: "查不到的人",
                line: null,
                page: null,
                term: null,
                sources: PAGE_SOURCE,
              },
            ],
          },
        ],
      },
      {
        type: "things",
        heading: "收到的供養",
        look: "gift",
        partial: false,
        items: [
          {
            name: "測試供品",
            amount: "一貫文",
            term: "測試詞語乙",
            sources: PAGE_SOURCE,
          },
          { name: "油", amount: "一升", term: null, sources: PAGE_SOURCE },
        ],
      },
    ],
    sections: ["收信人是誰"],
    extraItems: [],
    reading: null,
  };
}

function eventCard(): FigureCard {
  return {
    title: "測試流罪",
    tab: "測試流罪",
    form: "letter",
    event: {
      name: "佐渡流罪",
      dateLine: "1271 年 10 月 10 日起",
      letterTiming: "before",
      page: { kind: "event", name: "佐渡流罪" },
    },
    eventBlocks: sampleEventBlocks(),
    blocks: [
      {
        type: "quotes",
        heading: null,
        quotes: [
          {
            voice: "speech",
            caption: "測試的人說",
            quote: "測試的問題是什麼？",
            reply: { caption: "信裡的回答", text: "測試的回答。" },
            sources: PAGE_SOURCE,
          },
          {
            voice: "letter",
            caption: "信裡寫・測試段落",
            quote: "測試信裡的敘述。",
            reply: null,
            sources: PAGE_SOURCE,
          },
        ],
      },
    ],
    sections: ["測試流罪"],
    extraItems: [
      { text: "測試場地：測試僧侶等數百人", sources: DICTIONARY_SOURCE },
      {
        text: "南條時光：測試次男，住在上野",
        sources: DICTIONARY_SOURCE,
      },
    ],
    reading: null,
  };
}

function backgroundCard(): FigureCard {
  return {
    title: "測試的前因後果",
    tab: "前因後果",
    form: "letter",
    event: null,
    eventBlocks: [],
    blocks: [
      {
        type: "timeline",
        heading: "測試年表",
        items: [
          {
            date: "0774",
            leap: false,
            dateEnd: null,
            leapEnd: false,
            label: null,
            text: "三位數的年份",
            gap: null,
            current: false,
            sources: DICTIONARY_SOURCE,
          },
          {
            date: "1281-07-01",
            leap: true,
            dateEnd: "1281-08-30",
            leapEnd: false,
            label: null,
            text: "閏月開始的一段時間",
            gap: null,
            current: false,
            sources: DICTIONARY_SOURCE,
          },
          {
            date: null,
            leap: false,
            dateEnd: null,
            leapEnd: false,
            label: "十二歲",
            text: "只有說法、沒有年份",
            gap: "過了幾年",
            current: false,
            sources: PAGE_SOURCE,
          },
        ],
        zoom: null,
      },
      {
        type: "timeline",
        heading: "測試怎麼算這段時間",
        items: [
          {
            date: "1247",
            leap: false,
            dateEnd: null,
            leapEnd: false,
            label: null,
            text: "測試的開頭",
            gap: null,
            current: false,
            sources: PAGE_SOURCE,
          },
          {
            date: "1272-02-11",
            leap: false,
            dateEnd: null,
            leapEnd: false,
            label: "今年二月",
            text: "測試的結尾",
            gap: "二十六年",
            current: false,
            sources: PAGE_SOURCE,
          },
        ],
        zoom: {
          items: [
            {
              date: "1271-09-12",
              leap: false,
              dateEnd: null,
              leapEnd: false,
              label: "去年九月十二日",
              text: "測試從這天算起",
              elapsed: null,
              at: 0,
              sources: PAGE_SOURCE,
            },
            {
              date: null,
              leap: false,
              dateEnd: null,
              leapEnd: false,
              label: null,
              text: null,
              elapsed: "六十天",
              at: 0.4,
              sources: PAGE_SOURCE,
            },
            {
              date: "1272-02-11",
              leap: false,
              dateEnd: null,
              leapEnd: false,
              label: "今年二月十一日",
              text: "測試的結尾放大",
              elapsed: "一百五十天",
              at: 1,
              sources: PAGE_SOURCE,
            },
          ],
        },
      },
      {
        type: "facts",
        heading: null,
        partial: true,
        rows: [
          {
            label: "測試名詞",
            text: "測試名詞的說明",
            term: "測試詞語丙",
            sources: DICTIONARY_SOURCE,
          },
        ],
      },
      {
        type: "compare",
        question: "測試的說法哪裡不同？",
        sides: [
          { who: "信末寫的", text: "測試說法一", sources: PAGE_SOURCE },
          { who: "大詞典", text: "測試說法二", sources: DICTIONARY_SOURCE },
        ],
      },
      {
        type: "flow",
        heading: null,
        causes: ["測試原因一", "測試原因二"],
        result: "測試結果",
        basis: "由於測試原因一與測試原因二，使得測試結果",
        sources: DICTIONARY_SOURCE,
      },
      {
        type: "gosho_list",
        heading: "相關的御書",
        partial: false,
        items: [
          {
            goshoId: "901",
            title: "測試篇一",
            written: {
              text: "測試年一月",
              sortDate: "1273-05-30",
              precision: "month",
              leapMonth: false,
            },
            recipient: "測試對象",
            volume: 9,
            firstPage: 1,
            current: true,
            note: null,
            sources: PAGE_SOURCE,
          },
          {
            goshoId: "902",
            title: "測試篇二",
            written: {
              text: "測試年不詳",
              sortDate: null,
              precision: "unknown",
              leapMonth: false,
            },
            recipient: "",
            volume: 9,
            firstPage: 2,
            current: false,
            note: "測試關聯",
            sources: PAGE_SOURCE,
          },
        ],
        byPlace: {
          groups: [
            {
              label: "測試路上",
              from: null,
              to: null,
              goshoIds: ["901"],
              sources: DICTIONARY_SOURCE,
            },
            {
              label: "一谷",
              from: "1272-04",
              to: "1274-03",
              goshoIds: ["902"],
              sources: DICTIONARY_SOURCE,
            },
          ],
        },
      },
      {
        type: "picture",
        heading: "測試譬喻",
        panels: [
          {
            drawing: "clouded-mirror",
            caption: "「測試模糊」",
            meaning: "測試之心",
            term: null,
            sources: PAGE_SOURCE,
          },
          {
            drawing: "polished-mirror",
            caption: "「測試明亮」",
            meaning: null,
            term: "測試詞語丙",
            sources: DICTIONARY_SOURCE,
          },
        ],
        between: "測試琢磨",
      },
      {
        type: "qa",
        heading: "測試問答",
        items: [
          {
            label: "第一問",
            asker: null,
            question: "測試的問句？",
            answerer: null,
            answer: "測試的回答。",
            sources: ["〔9:1〕", "〔9:2〕"],
          },
          {
            label: "第二問",
            asker: "客人",
            question: "測試的追問？",
            answerer: "主人",
            answer: "測試的結論。",
            sources: PAGE_SOURCE,
          },
        ],
      },
      {
        type: "text",
        heading: null,
        text: "測試的一句話。",
        sources: PAGE_SOURCE,
      },
    ],
    sections: ["測試背景"],
    extraItems: [
      {
        text: "依據：「由於測試原因一與測試原因二，使得測試結果」",
        sources: DICTIONARY_SOURCE,
      },
    ],
    reading: null,
  };
}

export const SAMPLE_SPLIT_BACKGROUND = [
  "### 測試篇二的背景\n\n測試時代背景，詞條見〔詞典：測試詞條丙〕。",
  "### 問答：〈測試第二段〉\n\n第一問：「測試第二段的問句？」〔9:3〕回答：「測試第二段的回答。」〔9:3〕",
].join("\n\n");

export function sampleSplitCards(secondReadingId: string): FigureCard[] {
  return [
    {
      title: "測試篇二的背景",
      tab: "背景",
      form: "work",
      event: null,
      eventBlocks: [],
      blocks: [
        {
          type: "text",
          heading: null,
          text: "測試篇二的一句話。",
          sources: ["〔詞典：測試詞條丙〕"],
        },
      ],
      sections: ["測試篇二的背景"],
      extraItems: [],
      reading: null,
    },
    {
      title: "第二段的問答",
      tab: "問答",
      form: "work",
      event: null,
      eventBlocks: [],
      blocks: [
        {
          type: "qa",
          heading: null,
          items: [
            {
              label: "第一問",
              asker: null,
              question: "測試第二段的問句？",
              answerer: null,
              answer: "測試第二段的回答。",
              sources: ["〔9:3〕"],
            },
          ],
        },
        {
          type: "picture",
          heading: null,
          panels: [
            {
              drawing: "full-moon",
              caption: "「測試滿月」",
              meaning: null,
              term: null,
              sources: ["〔9:3〕"],
            },
          ],
          between: null,
        },
      ],
      sections: ["問答：〈測試第二段〉"],
      extraItems: [{ text: "依據", sources: ["〔詞典：測試詞條乙〕"] }],
      reading: secondReadingId,
    },
  ];
}

export function sampleFigureCards(): FigureCard[] {
  return [recipientCard(), eventCard(), backgroundCard()];
}

export function sampleEntityPages(): ContentEntityPage[] {
  return [
    {
      kind: "person",
      name: "南條時光",
      aliases: ["測試別稱"],
      headword: "測試詞條甲",
      line: "測試的一句身分",
      facts:
        "南條時光是測試收信人，住在上野〔詞典：測試詞條甲〕。測試事實第二句〔9:1〕。",
      received: ["901"],
      mentioned: ["902"],
      related: [{ kind: "place", name: "上野" }],
      blocks: [],
      underReview: true,
    },
    {
      kind: "place",
      name: "上野",
      aliases: [],
      headword: null,
      line: "",
      facts: "上野是測試地點〔詞典：測試詞條丙〕。",
      received: [],
      mentioned: ["901"],
      related: [],
      blocks: [],
      underReview: true,
    },
    {
      kind: "place",
      name: "一谷",
      aliases: [],
      headword: "測試詞條丙",
      line: "",
      facts: "一谷是測試的執筆地〔詞典：測試詞條丙〕。",
      received: ["901"],
      mentioned: [],
      related: [],
      blocks: [],
      underReview: true,
    },
    {
      kind: "event",
      name: "佐渡流罪",
      aliases: [],
      headword: "測試詞條乙",
      line: "",
      facts: "測試流罪的經過〔詞典：測試詞條乙〕。",
      received: [],
      mentioned: ["901"],
      related: [{ kind: "person", name: "南條時光" }],
      blocks: sampleEventBlocks(),
      underReview: false,
    },
  ];
}
