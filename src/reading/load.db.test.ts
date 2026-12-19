import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { resolvePageTag } from "~/content/labels";
import { picturesInBlocks } from "~/figures/pictures/picturesInBlocks";
import { blocksInCard } from "~/figures/refs";

import type { PrismaClient } from "~/gosho-db";
import type { FigureCard } from "~/gosho-db/content";
import {
  importContent,
  sampleContent,
  sampleContentRecut,
  sampleContentSplitFigures,
  sampleContentV2,
  sampleContentV3,
} from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { cardsOnPage, loadReading } from "./load";
import type { ReadingView } from "./load";

let database: TestDatabase;
let client: PrismaClient;

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
});

const reimport = (content: ReturnType<typeof sampleContent>) =>
  importContent(client, content, { allowUnapproved: true, force: true });

test("returns null for an unknown reading", async () => {
  expect(await loadReading(client, "999@1-1-1", "m1")).toBeNull();
});

test("only a gosho that is not yet approved is marked as under review", async () => {
  const approved = await loadReading(client, "901@9-1-1", "m1");
  const underReview = await loadReading(client, "902@9-2-1", "m1");
  expect(approved!.gosho.underReview).toBe(false);
  expect(underReview!.gosho.underReview).toBe(true);
});

test("loads paragraphs of the reading in order with their marks", async () => {
  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(v!.paragraphs.map((p) => p.id)).toEqual(["9-3-1", "9-3-2"]);
  expect(
    v!.paragraphs[0]!.marks.vernacular.some((m) => m.kind === "sutra"),
  ).toBe(true);
});

test("term and sutra marks point at the right text and quote", async () => {
  const v = await loadReading(client, "902@9-3-1", "m1");
  const [first] = v!.paragraphs;
  const term = first!.marks.vernacular.find((m) => m.kind === "term");
  expect(first!.vernacular.slice(term!.start, term!.end)).toBe("測試詞語乙");
  expect(term).toMatchObject({ headword: "測試詞語乙" });
  const sutra = first!.marks.vernacular.find((m) => m.kind === "sutra");
  expect(sutra!.kind === "sutra" && v!.sutraQuotes[sutra!.index]).toMatchObject(
    { chapter: "測試品名", passage: "測試經文原文" },
  );
  expect(first!.marks.classical).toEqual([]);
  expect(v!.sutraQuotes).toHaveLength(1);
});

test("dictionary covers terms and headwords cited in tags, with labels", async () => {
  const content = sampleContent();
  content.gosho[0]!.background += "另見〔詞典：測試篇二〕。";
  content.dictionary.push({
    headword: "測試篇二",
    entryHeadword: "測試篇二",
    body: "測試詞典內容：測試篇二",
    url: "https://example.com/dictionary/gosho",
  });
  await reimport(content);

  const v = await loadReading(client, "901@9-1-1", "m1");
  expect(Object.keys(v!.dictionary).sort()).toEqual(
    ["測試詞語甲", "測試詞語乙", "測試詞條甲", "測試詞條乙", "測試篇二"].sort(),
  );
  expect(v!.dictionary["測試詞條乙"]).toEqual([
    {
      entryHeadword: "測試詞條乙全名",
      body: "測試詞典內容：測試詞條乙全名",
      url: `https://example.com/dictionary/${encodeURIComponent("測試詞條乙全名")}`,
      label: "大詞典「測試詞條乙全名」條目",
    },
    {
      entryHeadword: "測試詞條乙另一條目",
      body: "測試詞典內容：測試詞條乙另一條目",
      url: `https://example.com/dictionary/${encodeURIComponent("測試詞條乙另一條目")}`,
      label: "大詞典「測試詞條乙另一條目」條目",
    },
  ]);
  expect(v!.dictionary["測試篇二"]![0]!.label).toBe("大詞典〈測試篇二〉條目");
});

test("an entry named by a gosho alias is labelled as a gosho", async () => {
  const content = sampleContent();
  content.gosho[1]!.background += "〔詞典：測試簡稱〕";
  content.dictionary.push({
    headword: "測試簡稱",
    entryHeadword: "測試別名",
    body: "測試詞典內容：測試別名",
    url: "https://example.com/dictionary/alias",
  });
  await reimport(content);
  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(v!.dictionary["測試簡稱"]![0]!.label).toBe("大詞典〈測試別名〉條目");
});

test("dictionary includes listed terms without occurrences and outline tags", async () => {
  const content = sampleContent();
  content.gosho[1]!.outline[0]!.summary += "〔詞典：測試詞語甲〕";
  await reimport(content);
  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(Object.keys(v!.dictionary).sort()).toEqual(
    [
      "測試詞語丙",
      "測試詞語乙",
      "測試詞語丁",
      "測試詞條丙",
      "測試詞語甲",
    ].sort(),
  );
});

test("describes the gosho, its readings and where each outline item falls", async () => {
  const content = sampleContent();
  content.gosho[1]!.outline = [
    {
      label: "測試前段",
      firstParagraphId: "9-2-1",
      lastParagraphId: "9-2-2",
      summary: "測試摘要前",
    },
    {
      label: "測試後段",
      firstParagraphId: "9-3-1",
      lastParagraphId: "9-3-2",
      summary: "測試摘要後",
    },
  ];
  await reimport(content);

  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(v!.reading).toEqual({
    id: "902@9-3-1",
    seq: 2,
    title: null,
    retired: false,
    paragraphIds: ["9-3-1", "9-3-2"],
    figures: [],
  });
  expect(v!.gosho).toMatchObject({
    id: "902",
    number: null,
    title: "測試篇二",
    volume: 9,
    writtenText: "測試年不詳",
    age: "",
    recipient: "",
    links: [],
  });
  expect(v!.gosho.outline).toMatchObject([
    {
      label: "測試前段",
      volume: 9,
      firstPage: 2,
      lastPage: 2,
      inReading: false,
    },
    {
      label: "測試後段",
      volume: 9,
      firstPage: 3,
      lastPage: 3,
      inReading: true,
    },
  ]);
  expect(v!.readingsOfGosho).toEqual([
    { id: "902@9-2-1", seq: 1, title: null, retired: false },
    { id: "902@9-3-1", seq: 2, title: null, retired: false },
  ]);
  expect(v!.goshoIndex).toEqual(
    expect.arrayContaining([
      {
        id: "901",
        volume: 9,
        firstPage: 1,
        lastPage: 2,
        firstReadingId: "901@9-1-1",
      },
      {
        id: "902",
        volume: 9,
        firstPage: 2,
        lastPage: 3,
        firstReadingId: "902@9-2-1",
      },
    ]),
  );
});

test("completed reflects every completion of this member only", async () => {
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: "902@9-2-1",
      paragraphIds: ["9-2-1", "9-2-2"],
    },
  });
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: "902@9-3-1",
      paragraphIds: ["9-3-1", "9-3-2"],
    },
  });
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: false,
  });
  expect((await loadReading(client, "902@9-2-1", "m1"))!.completed).toBe(true);
  expect((await loadReading(client, "902@9-2-1", "m2"))!.completed).toBe(false);
});

test("a retired reading is hidden from strangers but opens for a member who completed it", async () => {
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: "902@9-3-1",
      paragraphIds: ["9-3-1", "9-3-2"],
    },
  });
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: false,
  });
  expect(await loadReading(client, "902@9-3-1", "stranger")).toBeNull();
  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(v!.reading.retired).toBe(true);
  expect(v!.goshoParagraphs.map((p) => [p.id, p.readingId])).toEqual([
    ["9-2-1", "902@9-2-1"],
    ["9-2-2", "902@9-2-1"],
    ["9-3-1", "902@9-3-1"],
    ["9-3-2", "902@9-3-1"],
  ]);
});

test("page tags link to the reading of the same gosho that holds the page", async () => {
  const v = await loadReading(client, "902@9-2-1", "m1");
  expect(v!.goshoParagraphs).toEqual([
    { id: "9-2-1", volume: 9, pages: [2], readingId: "902@9-2-1" },
    { id: "9-2-2", volume: 9, pages: [2], readingId: "902@9-2-1" },
    { id: "9-3-1", volume: 9, pages: [3], readingId: "902@9-3-1" },
    { id: "9-3-2", volume: 9, pages: [3], readingId: "902@9-3-1" },
  ]);
  const ctx = {
    readingId: v!.reading.id,
    paragraphs: v!.goshoParagraphs,
    index: v!.goshoIndex,
  };
  const page = (firstPage: number) => ({
    kind: "page" as const,
    volume: 9,
    firstPage,
    lastPage: firstPage,
  });
  expect(resolvePageTag(page(3), ctx).href).toBe("/r/902/9-3-1#p-9-3-1");
  expect(resolvePageTag(page(2), ctx).href).toBe("#p-9-2-1");
  expect(resolvePageTag(page(1), ctx).href).toBe("/r/901/9-1-1");
});

test("a retired reading opens for a member with a delivery or a live note", async () => {
  await client.delivery.create({
    data: {
      memberId: "delivered",
      readingId: "902@9-3-1",
      paragraphIds: ["9-3-1", "9-3-2"],
      sentAt: new Date(),
      reminderBaseAt: new Date(),
    },
  });
  await client.note.create({
    data: { memberId: "noted", readingId: "902@9-3-1", body: "測試筆記" },
  });
  await client.note.create({
    data: {
      memberId: "deleted-note",
      readingId: "902@9-3-1",
      body: "測試筆記",
      deletedAt: new Date(),
    },
  });
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: false,
  });
  expect(await loadReading(client, "902@9-3-1", "delivered")).not.toBeNull();
  expect(await loadReading(client, "902@9-3-1", "noted")).not.toBeNull();
  expect(await loadReading(client, "902@9-3-1", "deleted-note")).toBeNull();
});

test("notes are this member's live notes on the reading, oldest first", async () => {
  const older = new Date("2026-11-16T07:00:00+08:00");
  const newer = new Date("2026-11-17T07:00:00+08:00");
  await client.note.createMany({
    data: [
      {
        id: "n2",
        memberId: "m1",
        readingId: "902@9-3-1",
        body: "測試筆記二",
        createdAt: newer,
      },
      {
        id: "n1",
        memberId: "m1",
        readingId: "902@9-3-1",
        paragraphId: "9-3-1",
        body: "測試筆記一",
        createdAt: older,
      },
      {
        id: "gone",
        memberId: "m1",
        readingId: "902@9-3-1",
        body: "測試已刪",
        deletedAt: newer,
      },
      { id: "other-member", memberId: "m2", readingId: "902@9-3-1", body: "x" },
      {
        id: "other-reading",
        memberId: "m1",
        readingId: "902@9-2-1",
        body: "x",
      },
    ],
  });
  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(v!.notes.map((n) => [n.id, n.paragraphId, n.body])).toEqual([
    ["n1", "9-3-1", "測試筆記一"],
    ["n2", null, "測試筆記二"],
  ]);
  expect(Object.keys(v!.notes[0]!).sort()).toEqual(
    ["id", "paragraphId", "body", "createdAt", "updatedAt"].sort(),
  );
});

test("malformed stored JSON fails loudly", async () => {
  await client.gosho.update({
    where: { id: "902" },
    data: { outline: [{ label: 1 }] },
  });
  await expect(loadReading(client, "902@9-3-1", "m1")).rejects.toThrow();
});

test("reading view includes orientation cards built from imported v2 content", async () => {
  await reimport(sampleContentV2());
  const v = await loadReading(client, "901@9-1-1", "m1");
  expect(v!.orientation.map((c) => c.kind)).toEqual([
    "about",
    "map",
    "time",
    "path",
  ]);
  expect(v!.orientation[0]).toMatchObject({
    kind: "about",
    place: "一谷",
    today: { label: "整篇讀完・約 2 分鐘", pages: "第9冊 第1～2頁" },
  });
  expect(v!.orientation[1]).toMatchObject({
    kind: "map",
    title: "在哪裡寫的・寄到哪裡",
    sendTo: ["南條時光"],
  });
  expect(v!.orientation[3]).toEqual({
    kind: "path",
    stations: [{ label: "測試段一", pages: "第9冊 第1～2頁" }],
  });
});

test("reading view from v1 content has only data-free cards", async () => {
  const v = await loadReading(client, "901@9-1-1", "m1");
  expect(v!.orientation.map((c) => c.kind)).toEqual(["about", "path"]);
});

test("progress card follows the member's completions", async () => {
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: "902@9-2-1",
      paragraphIds: ["9-2-1", "9-2-2"],
    },
  });
  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(v!.orientation.map((c) => c.kind)).toEqual(["about", "progress"]);
  expect(v!.orientation[1]).toEqual({
    kind: "progress",
    total: 2,
    current: 2,
    done: [true, false],
    previous: {
      title: "第 1 段",
      labels: ["測試段二"],
      lastLabel: "測試段二",
      lastSummary: "測試段落摘要，見〔9:2～3〕。",
    },
    todayLabels: ["測試段二"],
  });
});

test("other gosho of the same time link to their first unread reading", async () => {
  const content = sampleContentV2();
  content.gosho[1]!.written = {
    text: "文永10年6月",
    sortDate: "1273-06-01",
    precision: "month",
    leapMonth: false,
  };
  await reimport(content);
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: "902@9-2-1",
      paragraphIds: ["9-2-1", "9-2-2"],
    },
  });
  const v = await loadReading(client, "901@9-1-1", "m1");
  const time = v!.orientation.find((c) => c.kind === "time");
  expect(time && time.kind === "time" && time.rows).toContainEqual({
    date: "1273.6",
    text: "〈測試篇二〉",
    kind: "gosho",
    href: "/r/902/9-3-1",
  });
});

test("a retired reading shows only the gosho's facts", async () => {
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: "902@9-3-1",
      paragraphIds: ["9-3-1", "9-3-2"],
    },
  });
  const recut = sampleContentRecut();
  recut.gosho[1]!.recipient = "測試對象二";
  recut.gosho[1]!.age = "測試歲二";
  await importContent(client, recut, { allowUnapproved: true, force: false });
  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(v!.orientation).toEqual([
    {
      kind: "about",
      number: null,
      recipient: "測試對象二",
      written: null,
      age: "測試歲二",
      place: null,
      today: null,
    },
  ]);
});

test("a gosho with figures comes with its cards and the pages they mention", async () => {
  const content = sampleContentV3();
  await reimport(content);

  const v = await loadReading(client, "901@9-1-1", "m1");
  expect(v!.gosho.figures).toEqual(content.gosho[0]!.figures);
  const page = content.entityPages.find(({ name }) => name === "南條時光")!;
  expect(v!.entities).toContainEqual({
    kind: page.kind,
    name: page.name,
    line: page.line,
    facts: page.facts,
    headword: page.headword,
  });
  expect(v!.entities.map(({ name }) => name)).not.toContain("上野");
});

test("a gosho without figures keeps its background text", async () => {
  await reimport(sampleContentV3());
  const v = await loadReading(client, "902@9-3-1", "m1");
  expect(v!.gosho.figures).toBeNull();
  expect(v!.entities).toEqual([]);
  expect(v!.gosho.background).toContain("測試時代背景");
});

test("a reading of a split gosho keeps its own cards apart from the shared ones", async () => {
  await reimport(sampleContentSplitFigures());
  const ownEntry = "測試詞條乙";
  const tabs = (cards: FigureCard[] | null) => cards?.map(({ tab }) => tab);
  const drawings = (view: ReadingView) =>
    Object.keys(picturesInBlocks(cardsOnPage(view).flatMap(blocksInCard)));

  const first = (await loadReading(client, "902@9-2-1", "m1"))!;
  expect(tabs(first.gosho.figures)).toEqual(["背景"]);
  expect(first.reading.figures).toEqual([]);
  expect(first.dictionary).not.toHaveProperty(ownEntry);
  expect(drawings(first)).toEqual([]);

  const second = (await loadReading(client, "902@9-3-1", "m1"))!;
  expect(tabs(second.gosho.figures)).toEqual(["背景"]);
  expect(tabs(second.reading.figures)).toEqual(["問答"]);
  expect(second.dictionary).toHaveProperty(ownEntry);
  expect(drawings(second)).toEqual(["full-moon"]);
});

test("a split gosho whose cards all belong to readings keeps its background text", async () => {
  const content = sampleContentSplitFigures();
  const gosho = content.gosho.find(({ figures }) =>
    figures?.some(({ reading }) => reading),
  )!;
  const ownReading = gosho.figures!.find(({ reading }) => reading)!.reading;
  gosho.figures = gosho.figures!.map((card) => ({
    ...card,
    reading: ownReading,
  }));
  await reimport(content);

  const first = (await loadReading(client, "902@9-2-1", "m1"))!;
  expect(first.gosho.figures).toBeNull();
  expect(first.gosho.background).not.toBe("");
});

test("a gosho read in one go has no cards of its own reading", async () => {
  await reimport(sampleContentV3());
  const v = await loadReading(client, "901@9-1-1", "m1");
  expect(v!.reading.figures).toEqual([]);
  expect(v!.gosho.figures).toHaveLength(3);
});

test("dictionary covers everything a card or the pages it mentions can open", async () => {
  const openable = {
    cardTerm: "圖卡上的詞條",
    cardSource: "圖卡出處的詞條",
    extraItemSource: "其他內容出處的詞條",
    entityHeadword: "人物頁的詞條",
    entityFactsSource: "人物頁正文的詞條",
  };
  const content = sampleContentV3();
  const [card] = content.gosho[0]!.figures!;
  card!.blocks.push({
    type: "facts",
    heading: null,
    partial: false,
    rows: [
      {
        label: "測試",
        text: "測試",
        term: openable.cardTerm,
        sources: [`〔詞典：${openable.cardSource}〕`],
      },
    ],
  });
  card!.extraItems = [
    { text: "測試", sources: [`〔詞典：${openable.extraItemSource}〕`] },
  ];
  const page = content.entityPages.find(({ name }) => name === "南條時光")!;
  page.headword = openable.entityHeadword;
  page.facts += `〔詞典：${openable.entityFactsSource}〕`;
  for (const headword of Object.values(openable))
    content.dictionary.push({
      headword,
      entryHeadword: headword,
      body: "測試詞典內容",
      url: "https://example.com/dictionary/figures",
    });
  await reimport(content);

  const v = await loadReading(client, "901@9-1-1", "m1");
  expect(Object.keys(v!.dictionary)).toEqual(
    expect.arrayContaining(Object.values(openable)),
  );
});
