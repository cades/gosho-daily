import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SourceProvider } from "~/reading/components/SourceContext";
import type { DictionaryEntryView, EntityBrief } from "~/reading/load";

import type { FigureBlock, FigureCard } from "~/gosho-db/content";

import { FigureCard as Card } from "../FigureCard";
import { FigureSheets } from "../FigureSheets";
import { DrawnPictures } from "../pictures/DrawnPictures";
import { PICTURES } from "../pictures/pictures";
import { FigureBlocks } from "./index";

type Dictionary = Record<string, DictionaryEntryView[]>;

function renderFigure(
  figure: ReactNode,
  entities: EntityBrief[] = [],
  dictionary: Dictionary = {},
): string {
  return renderToStaticMarkup(
    <SourceProvider dictionary={dictionary} goshoIndex={[]}>
      <DrawnPictures pictures={PICTURES}>
        <FigureSheets entities={entities}>{figure}</FigureSheets>
      </DrawnPictures>
    </SourceProvider>,
  );
}

export function renderBlocks(
  blocks: FigureBlock[],
  entities?: EntityBrief[],
  dictionary?: Dictionary,
): string {
  return renderFigure(<FigureBlocks blocks={blocks} />, entities, dictionary);
}

export function renderBlock(block: FigureBlock): string {
  return renderBlocks([block]);
}

export function renderCard(card: FigureCard): string {
  return renderFigure(
    <Card card={card} onOpenSections={() => undefined} className="" />,
  );
}

export function readAloud(block: FigureBlock): string {
  return renderBlock(block)
    .replace(/<svg[^]*?<\/svg>/g, "")
    .replace(/<(\w+)[^>]*aria-hidden="true"[^>]*>[^<]*<\/\1>/g, "")
    .replace(/<[^>]+>/g, "");
}
