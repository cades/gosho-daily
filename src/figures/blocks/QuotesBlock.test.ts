import { describe, expect, test } from "vitest";

import { renderBlock } from "./renderBlock";

const replyClass = (caption: string) =>
  [
    ...renderBlock({
      type: "quotes",
      heading: null,
      quotes: [
        {
          voice: "speech",
          caption: "問",
          quote: "為什麼？",
          reply: { caption, text: "如此。" },
          sources: [],
        },
      ],
    }).matchAll(/class="([^"]*rounded-\[14px\][^"]*)"/g),
  ].at(-1)![1]!;

describe("the color of an answer", () => {
  test.each([
    "信裡的回答",
    "篇中列出的反駁",
    "大聖人當面回答",
    "主人回答",
    "教他這樣反駁",
    "陳狀的反駁",
  ])("is red when the letter or the Daishonin answers: %s", (caption) => {
    expect(replyClass(caption)).toContain("bg-accent");
  });

  test.each([
    "了性法師說",
    "天台宗回答",
    "日興上人說",
    "日永在信裡回答",
    "佛的回答",
  ])("is not red when someone else answers: %s", (caption) => {
    expect(replyClass(caption)).not.toContain("accent");
  });
});
