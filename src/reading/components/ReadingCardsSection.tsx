import { FigureDeck } from "~/figures/FigureDeck";
import { FigureSheets } from "~/figures/FigureSheets";
import { ownCardsHeading } from "~/figures/cardsOfReading";
import type { ReadingView } from "~/reading/load";

import { NotesProvenance } from "./NotesProvenance";

export function ReadingCardsSection({
  readingId,
  cards,
  background,
  entities,
  gosho,
}: {
  readingId: string;
  cards: ReadingView["reading"]["figures"];
  background: string;
  entities: ReadingView["entities"];
  gosho: Pick<ReadingView["gosho"], "notesBy" | "notesSources">;
}) {
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="reading-cards-heading" className="mt-10">
      <h2 id="reading-cards-heading" className="font-serif text-lg font-bold">
        {ownCardsHeading(cards)}
      </h2>
      <div className="mt-4">
        <FigureSheets entities={entities}>
          <FigureDeck
            deck="reading"
            readingId={readingId}
            cards={cards}
            background={background}
          />
        </FigureSheets>
      </div>
      <NotesProvenance gosho={gosho} />
    </section>
  );
}
