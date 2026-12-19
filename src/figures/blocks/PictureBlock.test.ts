import { describe, expect, test } from "vitest";

import { PICTURE_DRAWINGS } from "~/gosho-db/content";
import type { FigureBlockOf } from "~/gosho-db/content";

import { picturesInBlocks } from "../pictures/picturesInBlocks";
import { readAloud, renderBlock, renderBlocks } from "./renderBlock";

type PictureBlock = FigureBlockOf<"picture">;
type Panel = PictureBlock["panels"][number];

const CLOUDED: Panel = {
  drawing: "clouded-mirror",
  caption: "「測試暗面」",
  meaning: "測試心甲",
  term: null,
  sources: [],
};
const POLISHED: Panel = {
  drawing: "polished-mirror",
  caption: "「測試亮面」",
  meaning: "「測試詞丙的鏡」",
  term: "測試詞丙",
  sources: [],
};

const pictures = (
  panels: Panel[],
  between: string | null = null,
): PictureBlock => ({ type: "picture", heading: null, panels, between });

const ARROW_HEAD = 'viewBox="0 0 8 12"';

describe("pictures of what a letter describes", () => {
  test("every drawing is its own decorative picture", () => {
    const drawings = PICTURE_DRAWINGS.map(
      (drawing) =>
        /<svg aria-hidden="true" viewBox="0 0 120 120"[^]*?<\/svg>/.exec(
          renderBlock(pictures([{ ...CLOUDED, drawing }])),
        )![0],
    );
    expect(new Set(drawings).size).toBe(PICTURE_DRAWINGS.length);
  });

  test("a page gets only the drawings its blocks show", () => {
    const text = {
      type: "text",
      heading: null,
      text: "「測試圖」",
      sources: [],
    } as const;
    expect(
      Object.keys(
        picturesInBlocks([text, pictures([CLOUDED, POLISHED, CLOUDED])]),
      ),
    ).toEqual(["clouded-mirror", "polished-mirror"]);
  });

  test("reads from the left picture through the change to the right one", () => {
    expect(readAloud(pictures([CLOUDED, POLISHED], "經測試之後"))).toMatch(
      /^「測試暗面」測試心甲經測試之後，變成「測試亮面」「測試詞丙的鏡」/,
    );
  });

  test("a change through three pictures is said once and leads to each", () => {
    expect(
      readAloud(pictures([CLOUDED, CLOUDED, POLISHED], "經測試之後")),
    ).toMatch(
      /^「測試暗面」測試心甲經測試之後，變成「測試暗面」測試心甲，變成「測試亮面」「測試詞丙的鏡」/,
    );
  });

  test.each([2, 3])(
    "%i pictures have one arrow when a change is told and none otherwise",
    (count) => {
      const panels = [CLOUDED, POLISHED, POLISHED].slice(0, count);
      const arrowsIn = (block: PictureBlock) =>
        renderBlock(block).split(ARROW_HEAD).length - 1;
      expect(arrowsIn(pictures(panels, "經測試之後"))).toBe(1);
      expect(arrowsIn(pictures(panels))).toBe(0);
      expect(readAloud(pictures(panels))).not.toContain("變成");
    },
  );

  const buttonsIn = (html: string) =>
    [
      ...html.matchAll(/<button[^>]*aria-haspopup="dialog"[^]*?<\/button>/g),
    ].map(([button]) => button);
  const withEntry = (block: PictureBlock) =>
    renderBlocks([block], [], {
      測試詞丙: [
        { entryHeadword: "測試詞丙", body: "說明", url: "", label: "" },
      ],
    });

  test("only a picture whose term has an entry opens it", () => {
    const block = pictures([CLOUDED, POLISHED]);
    expect(buttonsIn(renderBlock(block))).toEqual([]);

    const buttons = buttonsIn(withEntry(block));
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toContain("測試亮面");
  });

  test.each([
    ["the meaning when it holds the term", "「測試詞丙的鏡」", "測試詞"],
    ["the caption otherwise", "測試心乙", "測試亮"],
  ])("marks %s", (_, meaning, marked) => {
    const [button] = buttonsIn(withEntry(pictures([{ ...POLISHED, meaning }])));
    const underlined = button!.split("decoration-dotted");
    expect(underlined).toHaveLength(2);
    expect(underlined[1]!.replace(/^[^>]*>(<[^>]*>)*「?/, "")).toMatch(
      new RegExp(`^${marked}`),
    );
  });
});
