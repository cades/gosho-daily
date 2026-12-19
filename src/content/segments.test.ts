import { expect, test } from "vitest";

import { segmentText } from "./segments";

test("a term partly inside a sutra quote is split at the boundary", () => {
  expect(
    segmentText("ABCDEFG", [
      { kind: "sutra", index: 0, start: 2, end: 5 },
      { kind: "term", headword: "DEF", start: 3, end: 6 },
    ]),
  ).toEqual([
    { text: "AB" },
    { text: "C", sutraIndex: 0 },
    { text: "DE", sutraIndex: 0, term: "DEF" },
    { text: "F", term: "DEF" },
    { text: "G" },
  ]);
});

test("UTF-16 offsets keep surrogate pairs whole", () => {
  expect(
    segmentText("𠮟責之", [
      { kind: "term", headword: "𠮟責", start: 0, end: 3 },
    ]),
  ).toEqual([{ text: "𠮟責", term: "𠮟責" }, { text: "之" }]);
});

test("marks outside the text are dropped", () => {
  expect(
    segmentText("AB", [{ kind: "term", headword: "X", start: 1, end: 9 }]),
  ).toEqual([{ text: "AB" }]);
});

test("empty and inverted marks are dropped", () => {
  expect(
    segmentText("AB", [
      { kind: "term", headword: "X", start: 1, end: 1 },
      { kind: "sutra", index: 0, start: 2, end: 0 },
    ]),
  ).toEqual([{ text: "AB" }]);
});

test("empty text has no segments", () =>
  expect(segmentText("", [])).toEqual([]));
