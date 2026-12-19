import { describe, expect, test } from "vitest";

import type { FigureBlock, FigureCard } from "./figures";
import { ContentFormatError, parseContentFile } from "./format";
import type { ContentFile } from "./format";
import {
  sampleContent,
  sampleContentSplitFigures,
  sampleContentV2,
  sampleContentV3,
} from "./sample";
import { validateContent } from "./validate";

function firstCard(content: ContentFile): FigureCard {
  return content.gosho[0]!.figures![0]!;
}

function allBlocks(content: ContentFile): FigureBlock[] {
  return content.gosho
    .flatMap((gosho) => gosho.figures ?? [])
    .flatMap((card) => [...card.eventBlocks, ...card.blocks]);
}

function blockOf<T extends FigureBlock["type"]>(
  content: ContentFile,
  type: T,
): Extract<FigureBlock, { type: T }> {
  return allBlocks(content).find(
    (block): block is Extract<FigureBlock, { type: T }> => block.type === type,
  )!;
}

function zoomedTimeline(
  content: ContentFile,
): Extract<FigureBlock, { type: "timeline" }> {
  return allBlocks(content)
    .filter((block) => block.type === "timeline")
    .find(({ zoom }) => zoom)!;
}

describe("figures in the content file", () => {
  test("a v3 file survives a round trip unchanged", () => {
    expect(parseContentFile(sampleContentV3())).toEqual(sampleContentV3());
  });

  test.each(["before", "sameYear", "during", null] as const)(
    "a card may say its event happened %s relative to the letter",
    (letterTiming) => {
      const content = sampleContentV3();
      const card = content.gosho
        .flatMap((gosho) => gosho.figures ?? [])
        .find(({ event }) => event)!;
      card.event!.letterTiming = letterTiming;
      expect(parseContentFile(content)).toEqual(content);
    },
  );

  test.each(["letter", "work", "chart"] as const)(
    "a card may belong to a gosho that is a %s",
    (form) => {
      const content = sampleContentV3();
      Object.assign(firstCard(content), { form });
      expect(firstCard(parseContentFile(content))).toMatchObject({ form });
    },
  );

  test("a card from before the form was exported counts as a letter's", () => {
    const content = sampleContentV3();
    Reflect.deleteProperty(firstCard(content), "form");
    expect(firstCard(parseContentFile(content))).toMatchObject({
      form: "letter",
    });
  });

  test("a card from before cards were bound to a reading shows on every reading", () => {
    const content = sampleContentV3();
    Reflect.deleteProperty(firstCard(content), "reading");
    expect(firstCard(parseContentFile(content))).toMatchObject({
      reading: null,
    });
  });

  test("a card may be bound to one reading", () => {
    const content = sampleContentV3();
    firstCard(content).reading = "901@9-1-1";
    expect(parseContentFile(content)).toEqual(content);
  });

  test("a gosho read over several days counts the characters on each day's own cards", () => {
    const content = sampleContentSplitFigures();
    expect(parseContentFile(content)).toEqual(content);
    expect(
      validateContent(content, { allowUnapproved: true, includeReview: true }),
    ).toEqual([]);
  });

  test("a reading from before its own cards were counted has no count", () => {
    const content = sampleContentSplitFigures();
    Reflect.deleteProperty(content.gosho[1]!.readings[1]!, "figureChars");
    expect(parseContentFile(content).gosho[1]!.readings[1]).toMatchObject({
      figureChars: null,
    });
  });

  test("the v3 sample draws every kind of block", () => {
    expect(
      [...new Set(allBlocks(sampleContentV3()).map((b) => b.type))].sort(),
    ).toEqual([
      "compare",
      "crowd",
      "facts",
      "flow",
      "gosho_list",
      "letter",
      "people",
      "picture",
      "qa",
      "quotes",
      "text",
      "things",
      "timeline",
      "tree",
    ]);
  });

  test.each([
    ["v1", sampleContent()],
    ["v2", sampleContentV2()],
  ])("a %s file has no figures and no entity pages", (_, content) => {
    const { entityPages, gosho, ...rest } = content;
    void entityPages;
    const parsed = parseContentFile({
      ...rest,
      gosho: gosho.map(({ figures, figureChars, ...own }) => {
        void figures;
        void figureChars;
        return own;
      }),
    });
    expect(parsed.entityPages).toEqual([]);
    for (const own of parsed.gosho) {
      expect(own).toMatchObject({ figures: null, figureChars: null });
    }
  });

  test("an export from before the zoom and the place groups still reads", () => {
    const content = sampleContentV3();
    for (const block of allBlocks(content)) {
      if (block.type === "timeline") Reflect.deleteProperty(block, "zoom");
      if (block.type === "gosho_list") Reflect.deleteProperty(block, "byPlace");
    }
    const parsed = parseContentFile(content);
    expect(blockOf(parsed, "timeline").zoom).toBeNull();
    expect(blockOf(parsed, "gosho_list").byPlace).toBeNull();
  });

  test("an export from before the tone and the letter's own place still reads", () => {
    const content = sampleContentV3();
    for (const block of allBlocks(content)) {
      if (block.type === "tree")
        block.nodes.forEach((node) => Reflect.deleteProperty(node, "tone"));
      if (block.type === "timeline")
        block.items.forEach((item) => Reflect.deleteProperty(item, "current"));
    }
    const parsed = parseContentFile(content);
    expect(blockOf(parsed, "tree").nodes[0]!.tone).toBeNull();
    expect(blockOf(parsed, "timeline").items[0]!.current).toBe(false);
  });

  test.each<[string, (content: ContentFile) => object]>([
    ["a card", (c) => firstCard(c)],
    ["a block", (c) => blockOf(c, "text")],
    ["a person", (c) => blockOf(c, "people").groups[0]!.people[0]!],
    ["a timeline item", (c) => blockOf(c, "timeline").items[0]!],
    ["an item of a timeline's zoom", (c) => zoomedTimeline(c).zoom!.items[0]!],
    [
      "a place group of a gosho list",
      (c) => blockOf(c, "gosho_list").byPlace!.groups[0]!,
    ],
    ["a panel of a picture", (c) => blockOf(c, "picture").panels[0]!],
    ["a question and its answer", (c) => blockOf(c, "qa").items[0]!],
    ["an extra item", (c) => c.gosho[0]!.figures![1]!.extraItems[0]!],
    ["an entity page", (c) => c.entityPages[0]!],
  ])("an unknown key on %s is refused", (_, pick) => {
    const content = sampleContentV3();
    Object.assign(pick(content), { colour: "red" });
    expect(() => parseContentFile(content)).toThrow(ContentFormatError);
    expect(() => parseContentFile(content)).toThrow(/colour/);
  });

  test("a missing key is refused instead of filled in", () => {
    const content = sampleContentV3();
    Reflect.deleteProperty(blockOf(content, "things"), "partial");
    expect(() => parseContentFile(content)).toThrow(/partial/);
  });

  test("an unknown kind of block is refused", () => {
    const content = sampleContentV3();
    Object.assign(blockOf(content, "text"), { type: "map" });
    expect(() => parseContentFile(content)).toThrow(ContentFormatError);
  });

  test("a picture nobody drew is refused", () => {
    const content = sampleContentV3();
    Object.assign(blockOf(content, "picture").panels[0]!, { drawing: "moon" });
    expect(() => parseContentFile(content)).toThrow(/drawing/);
  });

  test.each([
    [0, false],
    [1, true],
    [3, true],
    [4, false],
  ])("a picture of %i panels is accepted: %s", (count, isAccepted) => {
    const content = sampleContentV3();
    const picture = blockOf(content, "picture");
    picture.panels = Array.from({ length: count }, () => picture.panels[0]!);
    const parse = () => parseContentFile(content);
    if (isAccepted) expect(parse()).toEqual(content);
    else expect(parse).toThrow(ContentFormatError);
  });

  test.each([
    [0, false],
    [1, true],
    [4, true],
    [5, false],
  ])(
    "%i questions and answers on a block are accepted: %s",
    (count, isAccepted) => {
      const content = sampleContentV3();
      const qa = blockOf(content, "qa");
      qa.items = Array.from({ length: count }, () => qa.items[0]!);
      const parse = () => parseContentFile(content);
      if (isAccepted) expect(parse()).toEqual(content);
      else expect(parse).toThrow(ContentFormatError);
    },
  );

  test.each(["question", "answer"] as const)(
    "a question and answer without its %s is refused",
    (key) => {
      const content = sampleContentV3();
      blockOf(content, "qa").items[0]![key] = "";
      expect(() => parseContentFile(content)).toThrow(ContentFormatError);
    },
  );

  test("figures without any card are refused", () => {
    const content = sampleContentV3();
    content.gosho[0]!.figures = [];
    expect(() => parseContentFile(content)).toThrow(ContentFormatError);
  });

  test.each(["0774", "1281-07", "1280-02-30"])(
    "a timeline accepts the lunar date %s",
    (date) => {
      const content = sampleContentV3();
      blockOf(content, "timeline").items[0]!.date = date;
      expect(() => parseContentFile(content)).not.toThrow();
    },
  );

  test.each(["774", "1281-13", "1281-00", "1281-07-31", "1281-07-00", ""])(
    "a timeline refuses the date %j",
    (date) => {
      const content = sampleContentV3();
      blockOf(content, "timeline").items[0]!.date = date;
      expect(() => parseContentFile(content)).toThrow(ContentFormatError);
    },
  );
});
