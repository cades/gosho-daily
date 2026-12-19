import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { DrawnPictures } from "~/figures/pictures/DrawnPictures";
import { PICTURES } from "~/figures/pictures/pictures";

import type { FigureCard } from "~/gosho-db/content";
import { sampleContentSplitFigures } from "~/gosho-db/content";

import { ReadingCardsSection } from "./ReadingCardsSection";
import { SourceProvider } from "./SourceContext";

const gosho = sampleContentSplitFigures().gosho[1]!;
const ownCards = gosho.figures!.filter(({ reading }) => reading !== null);

let notes: { notesBy: string | null; notesSources: { title: string; url: string }[] } = {
  notesBy: null,
  notesSources: [],
};

const render = (cards: FigureCard[]) =>
  renderToStaticMarkup(
    createElement(
      SourceProvider,
      { dictionary: {}, goshoIndex: [] },
      createElement(
        DrawnPictures,
        { pictures: PICTURES },
        createElement(ReadingCardsSection, {
          readingId: ownCards[0]!.reading!,
          cards,
          background: gosho.background,
          entities: [],
          gosho: notes,
        }),
      ),
    ),
  );

test("a reading without cards of its own gets no section", () => {
  expect(render([])).not.toContain("<section");
});

test("a reading's own cards get a section of their own, open, with a heading", () => {
  const html = render(ownCards);
  expect(html).not.toContain("<details");
  expect(html).toMatch(
    /<h2 id="reading-cards-heading"[^>]*>這一段的問答<\/h2>/,
  );
  expect(html).toContain("第二段的問答");
  expect(html).toContain("測試第二段的問句？");
  expect(html).toContain("看原本的文字和出處");
});

test("cards made with AI say so and link their sources", () => {
  notes = {
    notesBy: "ai",
    notesSources: [{ title: "測試出處", url: "https://cht.sgilibrary.org/letter_detail/1?volumes=1" }],
  };
  try {
    const html = render(ownCards);
    expect(html).toContain("AI 產生，非官方指導");
    expect(html).toContain('href="https://cht.sgilibrary.org/letter_detail/1?volumes=1"');
  } finally {
    notes = { notesBy: null, notesSources: [] };
  }
});
