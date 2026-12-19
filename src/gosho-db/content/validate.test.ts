import { describe, expect, test } from "vitest";

import type { ContentFile } from "./format";
import {
  sampleContent,
  sampleContentRecut,
  sampleContentV2,
  sampleContentV3,
} from "./sample";
import { validateContent } from "./validate";

function breakSample(name: string): ContentFile {
  const content =
    name.includes("question") ||
    name.startsWith("a fill") ||
    name.startsWith("a choice")
      ? sampleContentV2()
      : sampleContent();
  const [one, two] = content.gosho;
  switch (name) {
    case "a reading skips a paragraph":
      two!.readings[1]!.firstParagraphId = "9-3-2";
      break;
    case "two readings overlap":
      two!.readings[1]!.firstParagraphId = "9-2-2";
      break;
    case "a term points past the end of the text":
      one!.terms[0]!.occurrences[0]!.end = 999;
      break;
    case "an outline item names an unknown paragraph":
      one!.outline[0]!.firstParagraphId = "9-9-9";
      break;
    case "a reading uses another gosho's paragraph":
      one!.readings[0]!.lastParagraphId = "9-2-1";
      break;
    case "a route lists an unknown reading":
      content.routes[0]!.readingIds.push("999@0-0-0");
      break;
    case "two paragraphs share an id":
      content.paragraphs[1]!.id = content.paragraphs[0]!.id;
      break;
    case "a question lists an unknown reading":
      content.questions[0]!.readingIds.push("999@0-0-0");
      break;
    case "a choice answer is out of range":
      Object.assign(content.questions[0]!, { answerIndex: 2 });
      break;
    case "a fill has more blanks than answers":
      content.questions[1]!.stem = "【　】與【　】";
      break;
    case "a fill has fewer blanks than answers":
      Object.assign(content.questions[1]!, { answers: ["外道", "內道"] });
      break;
    case "two questions share an id":
      content.questions[1]!.id = content.questions[0]!.id;
      break;
    default:
      throw new Error(`unknown break: ${name}`);
  }
  return content;
}

describe("validateContent", () => {
  test("sample content passes when unapproved content is allowed", () => {
    expect(validateContent(sampleContent(), { allowUnapproved: true })).toEqual(
      [],
    );
  });

  test("recut sample content passes when unapproved content is allowed", () => {
    expect(
      validateContent(sampleContentRecut(), { allowUnapproved: true }),
    ).toEqual([]);
  });

  test("official import refuses unapproved gosho and inference tags", () => {
    const issues = validateContent(sampleContent(), { allowUnapproved: false });
    const codes = issues.map((i) => i.code);
    expect(codes).toContain("UNAPPROVED_GOSHO");
    expect(codes).toContain("INFERENCE_TAG");
    expect(issues.every((i) => i.goshoId === "902")).toBe(true);
  });

  const reviewImport = { allowUnapproved: false, includeReview: true };

  function withoutInferenceTag(content: ContentFile): ContentFile {
    content.gosho[1]!.summary = "測試概要，見〔9:2〕。";
    return content;
  }

  test("review import accepts gosho under review", () => {
    expect(
      validateContent(withoutInferenceTag(sampleContent()), reviewImport),
    ).toEqual([]);
  });

  test("review import still refuses inference tags", () => {
    expect(
      validateContent(sampleContent(), reviewImport).map((i) => i.code),
    ).toEqual(["INFERENCE_TAG"]);
  });

  test("review import still refuses drafts", () => {
    const content = withoutInferenceTag(sampleContent());
    content.gosho[1]!.status = "draft";
    expect(validateContent(content, reviewImport).map((i) => i.code)).toEqual([
      "UNAPPROVED_GOSHO",
    ]);
  });

  test("empty content is refused", () => {
    const empty = {
      ...sampleContent(),
      gosho: [],
      paragraphs: [],
      dictionary: [],
      routes: [],
    };
    expect(
      validateContent(empty, { allowUnapproved: true }).map((i) => i.code),
    ).toEqual(["EMPTY_CONTENT"]);
  });

  test("a gosho without readings is a coverage issue", () => {
    const content = sampleContent();
    content.gosho[0]!.readings = [];
    expect(
      validateContent(content, { allowUnapproved: true }).map((i) => i.code),
    ).toContain("READING_COVERAGE");
  });

  test("readings that stop before the last paragraph are a coverage issue", () => {
    const content = sampleContent();
    content.gosho[1]!.readings.pop();
    expect(
      validateContent(content, { allowUnapproved: true }).map((i) => i.code),
    ).toContain("READING_COVERAGE");
  });

  test.each([
    ["a reading skips a paragraph", "READING_COVERAGE"],
    ["two readings overlap", "READING_COVERAGE"],
    ["a term points past the end of the text", "OFFSET_OUT_OF_RANGE"],
    ["an outline item names an unknown paragraph", "UNKNOWN_PARAGRAPH"],
    ["a reading uses another gosho's paragraph", "PARAGRAPH_OTHER_GOSHO"],
    ["a route lists an unknown reading", "UNKNOWN_READING_IN_ROUTE"],
    ["two paragraphs share an id", "DUPLICATE_ID"],
    ["a question lists an unknown reading", "UNKNOWN_READING_IN_QUESTION"],
    ["a choice answer is out of range", "BAD_QUESTION"],
    ["a fill has more blanks than answers", "BAD_QUESTION"],
    ["a fill has fewer blanks than answers", "BAD_QUESTION"],
    ["two questions share an id", "DUPLICATE_ID"],
  ])("%s → %s", (name, code) => {
    expect(
      validateContent(breakSample(name), { allowUnapproved: true }).map(
        (i) => i.code,
      ),
    ).toContain(code);
  });

  describe("orientation places", () => {
    const codes = (content: ContentFile) =>
      validateContent(content, { allowUnapproved: true }).map((i) => i.code);

    test("the v2 sample passes", () => {
      expect(codes(sampleContentV2())).toEqual([]);
    });

    test("writtenAt naming a place that is not exported is UNKNOWN_PLACE", () => {
      const content = sampleContentV2();
      content.gosho[0]!.writtenAt = { place: "佐渡", source: "詞典：測試" };
      expect(codes(content)).toEqual(["UNKNOWN_PLACE"]);
    });

    test("an event or a home naming an unknown place is UNKNOWN_PLACE", () => {
      const content = sampleContentV2();
      content.events[0]!.place = "龍口";
      content.people[0]!.homes[0]!.place = "鎌倉";
      expect(codes(content)).toEqual(["UNKNOWN_PLACE", "UNKNOWN_PLACE"]);
    });
  });

  describe("figures and entity pages", () => {
    const codes = (content: ContentFile) =>
      validateContent(content, { allowUnapproved: true }).map((i) => i.code);

    test("the v3 sample passes", () => {
      expect(codes(sampleContentV3())).toEqual([]);
    });

    test("a card naming a section the background does not have", () => {
      const content = sampleContentV3();
      content.gosho[0]!.figures![0]!.sections.push("沒有的小節");
      expect(validateContent(content, { allowUnapproved: true })).toMatchObject(
        [{ code: "FIGURE_SECTIONS", goshoId: "901" }],
      );
    });

    test("a background section no card covers", () => {
      const content = sampleContentV3();
      content.gosho[0]!.background += "\n\n### 新的小節\n\n測試。";
      expect(codes(content)).toEqual(["FIGURE_SECTIONS"]);
    });

    test("a covered section that appears twice in the background", () => {
      const content = sampleContentV3();
      content.gosho[0]!.background += "\n\n### 測試背景\n\n測試。";
      expect(codes(content)).toEqual(["FIGURE_SECTIONS"]);
    });

    test("two cards may share a section", () => {
      const content = sampleContentV3();
      const [first, second] = content.gosho[0]!.figures!;
      second!.sections.push(...first!.sections);
      expect(codes(content)).toEqual([]);
    });

    test("a card may belong to a reading of its own gosho", () => {
      const content = sampleContentV3();
      content.gosho[0]!.figures![0]!.reading = "901@9-1-1";
      expect(codes(content)).toEqual([]);
    });

    test.each(["902@9-3-1", "901@9-9-9"])(
      "a card that belongs to %s, not a reading of its gosho, is FIGURE_READING",
      (reading) => {
        const content = sampleContentV3();
        content.gosho[0]!.figures![0]!.reading = reading;
        expect(
          validateContent(content, { allowUnapproved: true }),
        ).toMatchObject([{ code: "FIGURE_READING", goshoId: "901" }]);
      },
    );

    test("a gosho without figures may have any background", () => {
      const content = sampleContentV3();
      content.gosho[0]!.figures = null;
      content.gosho[0]!.background += "\n\n### 測試背景\n\n測試。";
      expect(codes(content)).toEqual([]);
    });

    test("a gosho list may point at a gosho that is not in the file", () => {
      const content = sampleContentV3();
      for (const card of content.gosho[0]!.figures!) {
        for (const block of card.blocks) {
          if (block.type !== "gosho_list") continue;
          block.items[0]!.goshoId = "999";
          block.byPlace!.groups[0]!.goshoIds = ["999"];
        }
      }
      expect(codes(content)).toEqual([]);
    });

    function blocksOf<T extends FigureBlockType>(
      content: ContentFile,
      type: T,
    ): FigureBlockOf<T>[] {
      return content.gosho[0]!.figures!.flatMap((card) => card.blocks).filter(
        (block): block is FigureBlockOf<T> => block.type === type,
      );
    }

    const zoomedTimeline = (content: ContentFile) =>
      blocksOf(content, "timeline").find(({ zoom }) => zoom)!;

    test.each<[string, (block: FigureBlockOf<"timeline">) => void]>([
      [
        "a timeline that is not drawn as one line",
        ({ items }) => items.push(items[0]!),
      ],
      [
        "a timeline that does not say how long passed",
        ({ items }) => (items[1]!.gap = null),
      ],
      [
        "a start that says how long passed",
        ({ zoom }) => (zoom!.items[0]!.elapsed = "一天"),
      ],
      [
        "a later point that does not say how long passed",
        ({ zoom }) => (zoom!.items[1]!.elapsed = null),
      ],
      [
        "points that do not run from start to end",
        ({ zoom }) => (zoom!.items[2]!.at = 0.9),
      ],
      ["points out of order", ({ zoom }) => (zoom!.items[1]!.at = 1)],
      ["an end without its text", ({ zoom }) => (zoom!.items[2]!.text = null)],
      [
        "a start without its time",
        ({ zoom }) =>
          Object.assign(zoom!.items[0]!, { date: null, label: null }),
      ],
    ])("a zoom with %s is TIMELINE_ZOOM", (_, edit) => {
      const content = sampleContentV3();
      edit(zoomedTimeline(content));
      expect(validateContent(content, { allowUnapproved: true })).toMatchObject(
        [{ code: "TIMELINE_ZOOM", goshoId: "901" }],
      );
    });

    type PlaceGroup = NonNullable<
      FigureBlockOf<"gosho_list">["byPlace"]
    >["groups"][number];

    test.each<[string, (groups: PlaceGroup[]) => void]>([
      [
        "only one place",
        (groups) => groups[0]!.goshoIds.push(...groups.pop()!.goshoIds),
      ],
      [
        "no period at all",
        (groups) =>
          groups.forEach((group) =>
            Object.assign(group, { from: null, to: null }),
          ),
      ],
      ["half a period", (groups) => (groups[1]!.to = null)],
      [
        "a period that ends before it starts",
        (groups) => (groups[1]!.to = "1270"),
      ],
      ["a gosho in no group", (groups) => (groups[0]!.goshoIds = ["999"])],
      [
        "a gosho in two groups",
        (groups) => groups[0]!.goshoIds.push(...groups[1]!.goshoIds),
      ],
    ])("a gosho list by place with %s is GOSHO_LIST_PLACES", (_, edit) => {
      const content = sampleContentV3();
      edit(blocksOf(content, "gosho_list")[0]!.byPlace!.groups);
      expect(validateContent(content, { allowUnapproved: true })).toMatchObject(
        [{ code: "GOSHO_LIST_PLACES", goshoId: "901" }],
      );
    });

    test("a period may end in the month it starts", () => {
      const content = sampleContentV3();
      Object.assign(blocksOf(content, "gosho_list")[0]!.byPlace!.groups[1]!, {
        from: "1272-04-07",
        to: "1272-04",
      });
      expect(codes(content)).toEqual([]);
    });

    test("the blocks of an entity page are checked too", () => {
      const content = sampleContentV3();
      const block = structuredClone(zoomedTimeline(content));
      block.zoom!.items[2]!.at = 0.9;
      content.entityPages[0]!.blocks.push(block);
      const issues = validateContent(content, { allowUnapproved: true });
      expect(issues).toMatchObject([{ code: "TIMELINE_ZOOM" }]);
      expect(issues[0]!.message).toContain(content.entityPages[0]!.name);
    });

    const missing = { kind: "person", name: "查無此人" } as const;

    test.each<[string, (content: ContentFile) => void]>([
      [
        "a person on a card",
        (content) => {
          for (const block of content.gosho[0]!.figures![0]!.blocks) {
            if (block.type === "people")
              block.groups[0]!.people[0]!.page = missing;
          }
        },
      ],
      [
        "the event of a card",
        (content) => {
          content.gosho[0]!.figures![1]!.event!.page = missing;
        },
      ],
      [
        "a tree node in an event block",
        (content) => {
          for (const block of content.gosho[0]!.figures![1]!.eventBlocks) {
            if (block.type === "tree") block.nodes[0]!.page = missing;
          }
        },
      ],
      [
        "a related name of an entity page",
        (content) => {
          content.entityPages[0]!.related.push(missing);
        },
      ],
      [
        "a block on an entity page",
        (content) => {
          const tree = content.gosho[0]!.figures![1]!.eventBlocks.find(
            (block) => block.type === "tree",
          )!;
          content.entityPages[0]!.blocks.push({
            ...tree,
            nodes: [{ ...tree.nodes[0]!, page: missing }],
          });
        },
      ],
    ])("%s pointing at a missing page is UNKNOWN_ENTITY_PAGE", (_, edit) => {
      const content = sampleContentV3();
      edit(content);
      expect(codes(content)).toEqual(["UNKNOWN_ENTITY_PAGE"]);
    });

    test("the same name with another kind is a different page", () => {
      const content = sampleContentV3();
      const page = content.entityPages[0]!;
      content.entityPages.push({ ...page, kind: "event" });
      expect(codes(content)).toEqual([]);
      content.entityPages.push({ ...page });
      expect(codes(content)).toEqual(["DUPLICATE_ID"]);
    });

    test("review import refuses inference tags on cards and entity pages", () => {
      const content = withoutInferenceTag(sampleContentV3());
      expect(validateContent(content, reviewImport)).toEqual([]);

      content.gosho[0]!.figures![0]!.title += "〔推論〕";
      content.entityPages[0]!.facts += "〔推論〕";
      const issues = validateContent(content, reviewImport);
      expect(issues).toMatchObject([
        { code: "INFERENCE_TAG", goshoId: "901" },
        { code: "INFERENCE_TAG" },
      ]);
      expect(issues[1]!.message).toContain(content.entityPages[0]!.name);
    });
  });
});
