import type {
  ContentFile,
  ContentGosho,
  ContentParagraph,
  ContentReading,
} from "./format";
import {
  SAMPLE_FIGURES_BACKGROUND,
  SAMPLE_SPLIT_BACKGROUND,
  sampleEntityPages,
  sampleFigureCards,
  sampleSplitCards,
} from "./sampleFigures";

const GENERATED_AT = "2026-11-20T08:00:00+08:00";
const RECUT_GENERATED_AT = "2026-11-21T08:00:00+08:00";

const WRITTEN = {
  text: "測試年一月",
  sortDate: "1273-05-30",
  precision: "month",
  leapMonth: false,
} as const;

function paragraph(
  id: string,
  goshoId: string,
  order: number,
  pages: number[],
  classical: string,
  vernacular: string,
): ContentParagraph {
  const [, page] = id.split("-").map(Number);
  return {
    id,
    goshoId,
    order,
    volume: 9,
    page: page!,
    pages,
    classical,
    vernacular,
  };
}

const PARAGRAPHS: ContentParagraph[] = [
  paragraph(
    "9-1-1",
    "901",
    1,
    [1],
    "測試文言一",
    "測試白話一𠮟之後出現測試詞語甲。",
  ),
  paragraph(
    "9-1-2",
    "901",
    2,
    [1],
    "測試文言二",
    "測試白話二，這裡有測試詞語乙。",
  ),
  paragraph("9-1-3", "901", 3, [1, 2], "測試文言三", "測試白話三。"),
  paragraph(
    "9-2-1",
    "902",
    1,
    [2],
    "測試文言四",
    "測試白話四，這裡有測試詞語丙。",
  ),
  paragraph("9-2-2", "902", 2, [2], "測試文言五", "測試白話五。"),
  paragraph(
    "9-3-1",
    "902",
    3,
    [3],
    "測試文言六",
    "測試白話六，其中測試詞語乙與經文片段重疊結束。",
  ),
  paragraph("9-3-2", "902", 4, [3], "測試文言七", "測試白話七。"),
];

function paragraphById(id: string): ContentParagraph {
  return PARAGRAPHS.find((p) => p.id === id)!;
}

function occurrence(
  paragraphId: string,
  version: "classical" | "vernacular",
  word: string,
) {
  const start = paragraphById(paragraphId)[version].indexOf(word);
  return { paragraphId, version, start, end: start + word.length };
}

function reading(
  goshoId: string,
  seq: number,
  firstParagraphId: string,
  lastParagraphId: string,
  pageCount: number,
): ContentReading {
  return {
    id: `${goshoId}@${firstParagraphId}`,
    seq,
    title: null,
    firstParagraphId,
    lastParagraphId,
    pageCount,
    figureChars: null,
  };
}

function goshoOne(): ContentGosho {
  return {
    id: "901",
    number: "901",
    title: "測試篇一",
    aliases: ["測試別名"],
    volume: 9,
    firstPage: 1,
    lastPage: 2,
    written: { ...WRITTEN },
    age: "測試歲",
    recipient: "測試對象",
    status: "approved",
    reviewedAt: "2026-11-20",
    summary:
      "測試概要，見〔9:1〕與〔9:1～2〕，另見〔詞典：測試詞條甲、測試詞條乙〕。",
    background: "### 測試背景\n測試時代背景，見〔9:2〕。",
    outline: [
      {
        label: "測試段一",
        firstParagraphId: "9-1-1",
        lastParagraphId: "9-1-3",
        summary: "測試段落摘要，見〔9:1〕。",
      },
    ],
    readings: [reading("901", 1, "9-1-1", "9-1-3", 2)],
    terms: [
      {
        headword: "測試詞語甲",
        occurrences: [occurrence("9-1-1", "vernacular", "測試詞語甲")],
      },
      {
        headword: "測試詞語乙",
        occurrences: [occurrence("9-1-2", "vernacular", "測試詞語乙")],
      },
    ],
    sutraQuotes: [],
    links: [{ title: "測試延伸閱讀", url: "https://example.com/sample" }],
    writtenAt: null,
    recipientPeople: [],
    figures: null,
    figureChars: null,
  };
}

function goshoTwo(readings: ContentReading[]): ContentGosho {
  const overlappingTerm = "測試詞語乙";
  const quoteText = "語乙與經文片段";
  const quoteStart = paragraphById("9-3-1").vernacular.indexOf(quoteText);
  return {
    id: "902",
    number: null,
    title: "測試篇二",
    aliases: [],
    volume: 9,
    firstPage: 2,
    lastPage: 3,
    written: {
      text: "測試年不詳",
      sortDate: null,
      precision: "unknown",
      leapMonth: false,
    },
    age: "",
    recipient: "",
    status: "review",
    reviewedAt: null,
    summary: "測試概要〔推論〕，見〔9:2〕。",
    background: "測試時代背景，詞條見〔詞典：測試詞條丙〕。",
    outline: [
      {
        label: "測試段二",
        firstParagraphId: "9-2-1",
        lastParagraphId: "9-3-2",
        summary: "測試段落摘要，見〔9:2～3〕。",
      },
    ],
    readings,
    terms: [
      {
        headword: "測試詞語丙",
        occurrences: [occurrence("9-2-1", "vernacular", "測試詞語丙")],
      },
      {
        headword: overlappingTerm,
        occurrences: [occurrence("9-3-1", "vernacular", overlappingTerm)],
      },
      { headword: "測試詞語丁", occurrences: [] },
    ],
    sutraQuotes: [
      {
        paragraphId: "9-3-1",
        version: "vernacular",
        start: quoteStart,
        end: quoteStart + quoteText.length,
        sutra: "測試經名",
        chapter: "測試品名",
        passage: "測試經文原文",
        method: "classical",
        url: "https://example.com/sutra/1",
      },
    ],
    links: [],
    writtenAt: null,
    recipientPeople: [],
    figures: null,
    figureChars: null,
  };
}

function dictionary(): ContentFile["dictionary"] {
  return [
    ["測試詞語甲", "測試詞語甲"],
    ["測試詞語乙", "測試詞語乙"],
    ["測試詞語丙", "測試詞語丙"],
    ["測試詞語丁", "測試詞語丁"],
    ["測試詞條甲", "測試詞條甲"],
    ["測試詞條乙", "測試詞條乙全名"],
    ["測試詞條乙", "測試詞條乙另一條目"],
    ["測試詞條丙", "測試詞條丙"],
  ].map(([headword, entryHeadword]) => ({
    headword: headword!,
    entryHeadword: entryHeadword!,
    body: `測試詞典內容：${entryHeadword}`,
    url: `https://example.com/dictionary/${encodeURIComponent(entryHeadword!)}`,
  }));
}

export function sampleContent(): ContentFile {
  return {
    schemaVersion: 1,
    generatedAt: GENERATED_AT,
    gosho: [
      goshoOne(),
      goshoTwo([
        reading("902", 1, "9-2-1", "9-2-2", 1),
        reading("902", 2, "9-3-1", "9-3-2", 1),
      ]),
    ],
    paragraphs: PARAGRAPHS.map((p) => ({ ...p, pages: [...p.pages] })),
    dictionary: dictionary(),
    routes: [
      {
        id: "sample",
        title: "測試路線",
        description: "測試路線說明",
        readingIds: ["901@9-1-1", "902@9-2-1"],
      },
      {
        id: "sample-2",
        title: "測試路線二",
        description: "測試路線二說明",
        readingIds: ["902@9-3-1"],
      },
    ],
    places: [],
    events: [],
    people: [],
    questions: [],
    entityPages: [],
  };
}

export function sampleContentRecut(): ContentFile {
  const content = sampleContent();
  return {
    ...content,
    generatedAt: RECUT_GENERATED_AT,
    gosho: [goshoOne(), goshoTwo([reading("902", 1, "9-2-1", "9-3-2", 2)])],
    routes: [content.routes[0]!],
  };
}

export function sampleContentV2(): ContentFile {
  const content = sampleContent();
  const [one, two] = content.gosho;
  return {
    ...content,
    schemaVersion: 2,
    gosho: [
      {
        ...one!,
        writtenAt: { place: "一谷", source: "詞典：如說修行抄" },
        recipientPeople: ["南條時光"],
      },
      two!,
    ],
    places: [
      {
        name: "一谷",
        aliases: [],
        coords: [138.36, 38.04],
        scale: "point",
        stays: [{ from: "1272-04", to: "1274-03", source: "詞典：一谷" }],
      },
      {
        name: "上野",
        aliases: [],
        coords: [138.58, 35.29],
        scale: "point",
        stays: [],
      },
    ],
    events: [
      {
        name: "佐渡流罪",
        label: "佐渡流罪",
        date: "1271-10-10",
        dateEnd: "1274-03-13",
        place: null,
        withDaishonin: true,
        source: "詞典：佐渡流罪",
      },
    ],
    people: [
      {
        name: "南條時光",
        homes: [{ place: "上野", source: "詞典：南條時光", from: "", to: "" }],
      },
    ],
    questions: [
      {
        id: "2026-任用/1/1",
        examId: "2026-任用",
        exam: "教學部員任用考試",
        year: 2026,
        kind: "choice",
        passage: "自己本身就是<u>寶塔</u>",
        stem: "文中的寶塔是指誰？",
        readingIds: ["902@9-2-1"],
        options: ["多寶如來", "彌勒菩薩"],
        answerIndex: 0,
      },
      {
        id: "2010-三級/1/1",
        examId: "2010-三級",
        exam: "三級講義部員錄用考試",
        year: 2010,
        kind: "fill",
        passage: null,
        stem: "學佛法，還成【　】。",
        readingIds: ["902@9-2-1", "902@9-3-1"],
        answers: ["外道"],
      },
    ],
  };
}

export function sampleContentV3(): ContentFile {
  const content = sampleContentV2();
  const [one, two] = content.gosho;
  return {
    ...content,
    schemaVersion: 3,
    gosho: [
      {
        ...one!,
        background: SAMPLE_FIGURES_BACKGROUND,
        figures: sampleFigureCards(),
        figureChars: 320,
      },
      two!,
    ],
    entityPages: sampleEntityPages(),
  };
}

export function sampleContentSplitFigures(): ContentFile {
  const content = sampleContentV3();
  const two = content.gosho[1]!;
  const [first, second] = two.readings;
  two.background = SAMPLE_SPLIT_BACKGROUND;
  two.figures = sampleSplitCards(second!.id);
  two.figureChars = 120;
  first!.figureChars = 0;
  second!.figureChars = 40;
  return content;
}
