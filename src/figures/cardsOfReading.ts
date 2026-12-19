import type { FigureCard } from "~/gosho-db/content";

import { blocksInCard } from "./refs";

export type CardsOfReading = { shared: FigureCard[]; own: FigureCard[] };

export function cardsOfReading(
  cards: FigureCard[],
  readingId: string,
): CardsOfReading {
  return {
    shared: cards.filter(({ reading }) => reading === null),
    own: cards.filter(({ reading }) => reading === readingId),
  };
}

export function ownCardsHeading(own: FigureCard[]): string {
  const isEveryCardQa = own.every((card) =>
    blocksInCard(card).some(({ type }) => type === "qa"),
  );
  return isEveryCardQa ? "這一段的問答" : "這一段的圖卡";
}
