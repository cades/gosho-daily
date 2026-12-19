import { describe, expect, it } from "vitest";

import { choiceFeedback, segmentExamText, sourceLine } from "./quizText";

describe("segmentExamText", () => {
  it("turns a bracket into a blank when blanks is on", () => {
    expect(segmentExamText("學佛法，還成【　】。", { blanks: true })).toEqual([
      { kind: "text", text: "學佛法，還成", underline: false },
      { kind: "blank", index: 0, underline: false },
      { kind: "text", text: "。", underline: false },
    ]);
  });

  it("numbers several blanks in order", () => {
    expect(
      segmentExamText("【Ａ】與【　年　月　日】", { blanks: true }),
    ).toEqual([
      { kind: "blank", index: 0, underline: false },
      { kind: "text", text: "與", underline: false },
      { kind: "blank", index: 1, underline: false },
    ]);
  });

  it("marks underlined text", () => {
    expect(segmentExamText("劃<u>寂光之都</u>線", { blanks: true })).toEqual([
      { kind: "text", text: "劃", underline: false },
      { kind: "text", text: "寂光之都", underline: true },
      { kind: "text", text: "線", underline: false },
    ]);
  });

  it("carries underline onto a blank inside <u>", () => {
    expect(segmentExamText("<u>【Ａ】</u>", { blanks: true })).toEqual([
      { kind: "blank", index: 0, underline: true },
    ]);
  });

  it("keeps brackets as text when blanks is off", () => {
    expect(segmentExamText("甲【　】乙", { blanks: false })).toEqual([
      { kind: "text", text: "甲【　】乙", underline: false },
    ]);
  });

  it("preserves newlines in text", () => {
    expect(segmentExamText("答：\n【　】", { blanks: true })).toEqual([
      { kind: "text", text: "答：\n", underline: false },
      { kind: "blank", index: 0, underline: false },
    ]);
  });

  it("leaves unknown tags as plain text", () => {
    expect(segmentExamText("a<b>c", { blanks: true })).toEqual([
      { kind: "text", text: "a<b>c", underline: false },
    ]);
  });
});

describe("choiceFeedback", () => {
  const options = ["多寶如來", "彌勒菩薩"];

  it("confirms a correct pick", () => {
    expect(choiceFeedback(options, 0, 0)).toBe("答對了");
  });

  it("reveals the correct option on a wrong pick", () => {
    expect(choiceFeedback(options, 0, 1)).toBe("正確答案是「多寶如來」");
  });
});

describe("sourceLine", () => {
  it("formats year and exam", () => {
    expect(sourceLine(2026, "教學部員任用考試")).toBe(
      "出自 2026 年教學部員任用考試",
    );
  });
});
