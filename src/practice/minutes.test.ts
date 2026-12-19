import { expect, test } from "vitest";

import { readingMinutes } from "./minutes";

const PARAGRAPHS = [
  { classical: "原".repeat(300), vernacular: "白".repeat(1500) },
  { classical: "文".repeat(300), vernacular: "話".repeat(900) },
];

const UNDATED_GOSHO = {
  summary: "",
  background: "",
  figureChars: null,
  writtenPrecision: "unknown",
  writtenAtPlace: null,
};

test("counts the text at 200 characters a minute and half a minute for each of the two cards every reading has", () => {
  expect(
    readingMinutes({
      seq: 1,
      figureChars: null,
      gosho: UNDATED_GOSHO,
      paragraphs: PARAGRAPHS,
    }),
  ).toEqual({ vernacular: 13, both: 16 });
});

test("a known date and a known place each add a card", () => {
  const gosho = {
    ...UNDATED_GOSHO,
    writtenPrecision: "month",
    writtenAtPlace: "身延",
  };
  expect(
    readingMinutes({
      seq: 1,
      figureChars: null,
      gosho,
      paragraphs: PARAGRAPHS,
    }),
  ).toEqual({
    vernacular: 14,
    both: 17,
  });
});

test("the first reading adds the summary and background without their source tags", () => {
  const gosho = {
    ...UNDATED_GOSHO,
    summary: `${"概".repeat(200)}〔1:217～218〕`,
    background: `${"景".repeat(600)}〔詞典：富木常忍〕`,
  };
  expect(
    readingMinutes({
      seq: 1,
      figureChars: null,
      gosho,
      paragraphs: PARAGRAPHS,
    }),
  ).toEqual({
    vernacular: 17,
    both: 20,
  });
});

test("figure cards count the characters on them in place of the background text", () => {
  const gosho = {
    ...UNDATED_GOSHO,
    summary: "概".repeat(200),
    background: "景".repeat(2000),
    figureChars: 600,
  };
  expect(
    readingMinutes({
      seq: 1,
      figureChars: null,
      gosho,
      paragraphs: PARAGRAPHS,
    }),
  ).toEqual({
    vernacular: 17,
    both: 20,
  });
  expect(
    readingMinutes({
      seq: 2,
      figureChars: null,
      gosho,
      paragraphs: PARAGRAPHS,
    }),
  ).toEqual({
    vernacular: 13,
    both: 16,
  });
});

test("the cards that belong to a reading add their characters on its own day", () => {
  const gosho = {
    ...UNDATED_GOSHO,
    summary: "概".repeat(200),
    background: "景".repeat(2000),
    figureChars: 600,
  };
  expect(
    readingMinutes({ seq: 1, figureChars: 400, gosho, paragraphs: PARAGRAPHS }),
  ).toEqual({ vernacular: 19, both: 22 });
  expect(
    readingMinutes({ seq: 2, figureChars: 400, gosho, paragraphs: PARAGRAPHS }),
  ).toEqual({ vernacular: 15, both: 18 });
});

test("later readings leave out the summary and background, which start collapsed", () => {
  const gosho = {
    ...UNDATED_GOSHO,
    summary: "概".repeat(200),
    background: "景".repeat(600),
  };
  expect(
    readingMinutes({
      seq: 2,
      figureChars: null,
      gosho,
      paragraphs: PARAGRAPHS,
    }),
  ).toEqual({
    vernacular: 13,
    both: 16,
  });
});

test("a very short letter still takes the time of its cards", () => {
  expect(
    readingMinutes({
      seq: 1,
      figureChars: null,
      gosho: UNDATED_GOSHO,
      paragraphs: [{ classical: "文", vernacular: "白話" }],
    }),
  ).toEqual({ vernacular: 1, both: 1 });
});
