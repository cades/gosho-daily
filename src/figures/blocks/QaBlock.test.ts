import { describe, expect, test } from "vitest";

import type { FigureBlockOf } from "~/gosho-db/content";

import { readAloud, renderBlock } from "./renderBlock";

type QaBlock = FigureBlockOf<"qa">;
type Item = QaBlock["items"][number];

const FIRST: Item = {
  label: "第一問",
  asker: null,
  question: "這部經為什麼最殊勝？",
  answerer: null,
  answer: "因為說的是成佛的道理。",
  sources: ["〔2:2〕", "〔2:3〕"],
};
const FOLLOW_UP: Item = {
  label: "第二問",
  asker: "客人",
  question: "測試問句？",
  answerer: "主人",
  answer: "經文說得很清楚。",
  sources: ["〔2:4〕"],
};

const qa = (...items: Item[]): QaBlock => ({
  type: "qa",
  heading: null,
  items,
});

const SHEET_CLOSE_BUTTONS = /(關閉)+$/;
const heard = (block: QaBlock) =>
  readAloud(block).replace(SHEET_CLOSE_BUTTONS, "");

describe("questions and answers", () => {
  test("reads the label, then the question, then the answer", () => {
    expect(heard(qa(FIRST))).toBe(
      "第一問，問：「這部經為什麼最殊勝？」，答：「因為說的是成佛的道理。」，第2冊 第2～3頁",
    );
  });

  test("names who asks and who answers when the text does", () => {
    expect(heard(qa(FOLLOW_UP))).toBe(
      "第二問，客人：「測試問句？」，主人：「經文說得很清楚。」，第2冊 第4頁",
    );
  });

  test("reads every question and answer in the order of the text", () => {
    const both = heard(qa(FIRST, FOLLOW_UP));
    expect(both.indexOf("第一問")).toBeLessThan(both.indexOf("第二問"));
    expect(both.indexOf("因為說的是")).toBeLessThan(both.indexOf("測試問句"));
  });

  test("shows the pages of the question and the answer beside the label", () => {
    const html = renderBlock(qa(FIRST));
    expect(html).toMatch(
      /第一問.*?<span aria-hidden="true">・第2冊 第2～3頁<\/span>/,
    );
  });

  test.each([
    [["〔2:2〕", "〔2:2〕"], "第2冊 第2頁"],
    [["〔2:2～3〕"], "第2冊 第2～3頁"],
    [["〔2:3〕", "〔2:2〕"], "第2冊 第2～3頁"],
  ])("pages %j are shown as %s", (sources, pages) => {
    expect(heard(qa({ ...FIRST, sources }))).toMatch(new RegExp(`，${pages}$`));
  });

  test("without a page there is no page line to read", () => {
    expect(heard(qa({ ...FIRST, sources: [] }))).toMatch(/」$/);
  });

  test("the answer stands out as the letter's own", () => {
    const badges = [
      ...renderBlock(qa(FIRST)).matchAll(
        /<span class="([^"]*rounded px-1\.5[^"]*)"/g,
      ),
    ].map(([, classes]) => classes);
    expect(badges).toHaveLength(2);
    expect(badges[0]).not.toContain("accent");
    expect(badges[1]).toContain("bg-accent");
  });
});
