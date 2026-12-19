"use client";

import { useEffect, useRef, useState } from "react";
import { FigureCard } from "~/figures/FigureCard";
import {
  DECK_CARD_WIDTH,
  DeckFrame,
  SINGLE_CARD_WIDTH,
} from "~/figures/FigureDeck";
import { FigureSheets, useFigureSheets } from "~/figures/FigureSheets";
import { sectionsOfCard, splitSections } from "~/figures/sections";
import type { EntityBrief } from "~/reading/load";

import type { FigureCard as FigureCardData } from "~/gosho-db/content";

import { overflowingText } from "./overflow";

export type PreviewGosho = {
  id: string;
  title: string;
  background: string;
  figures: FigureCardData[];
};

export type CardMeasure = {
  gosho: string;
  card: number;
  title: string;
  width: number;
  height: number;
  overflow: string | null;
};

type Measures = { cards: CardMeasure[]; pageHeight: number };

function measure(root: HTMLElement): Measures {
  const cards = [...root.querySelectorAll<HTMLElement>("[data-gosho]")].map(
    (frame) => {
      const article = frame.querySelector("article")!;
      const { width, height } = article.getBoundingClientRect();
      return {
        gosho: frame.dataset.gosho!,
        card: Number(frame.dataset.card),
        title: article.querySelector("h4")!.textContent,
        width: Math.round(width),
        height: Math.ceil(height),
        overflow: overflowingText(article),
      };
    },
  );
  return { cards, pageHeight: document.documentElement.scrollHeight };
}

function Cards({ gosho, width }: { gosho: PreviewGosho[]; width: number }) {
  const { openSections } = useFigureSheets();
  return gosho.flatMap(({ id, background, figures }) => {
    const sections = splitSections(background);
    const isDeck = figures.length > 1;
    return figures.map((card, index) => {
      const preview = (
        <FigureCard
          card={card}
          onOpenSections={() =>
            openSections({
              card,
              sections: sectionsOfCard(sections, card, index === 0),
            })
          }
          className={isDeck ? DECK_CARD_WIDTH : SINGLE_CARD_WIDTH}
        />
      );
      return (
        <div
          key={`${id}-${index}`}
          data-gosho={id}
          data-card={index + 1}
          style={{ width }}
          className={isDeck ? "px-4 sm:px-6" : "px-4"}
        >
          <p className="mb-1 text-xs text-muted-foreground">
            {id}・第 {index + 1} 張
            {card.reading && `・只在 ${card.reading} 顯示`}
          </p>
          {isDeck ? (
            <DeckFrame>
              <div className="px-4">{preview}</div>
            </DeckFrame>
          ) : (
            preview
          )}
        </div>
      );
    });
  });
}

export function FigurePreview({
  gosho,
  entities,
  width,
}: {
  gosho: PreviewGosho[];
  entities: EntityBrief[];
  width: number;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const [measures, setMeasures] = useState<Measures | null>(null);

  useEffect(() => {
    let current = true;
    void document.fonts.ready.then(() => {
      if (current && rootRef.current) setMeasures(measure(rootRef.current));
    });
    return () => {
      current = false;
    };
  }, [gosho, width]);

  return (
    <main ref={rootRef} className="py-4">
      <FigureSheets entities={entities}>
        <div className="flex flex-wrap items-start gap-y-5">
          <Cards gosho={gosho} width={width} />
        </div>
      </FigureSheets>
      {measures && (
        <pre id="figure-heights" hidden>
          {JSON.stringify(measures)}
        </pre>
      )}
    </main>
  );
}
