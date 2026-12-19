import { citedHeadwords } from "~/content/sourceTags";

import type {
  EntityRef,
  FigureBlock,
  FigureCard,
} from "~/gosho-db/content";

type Cited = { sources: string[]; term?: string | null };

function citedItems(block: FigureBlock): Cited[] {
  switch (block.type) {
    case "people":
      return block.groups.flatMap((group) => [
        { sources: group.noteSources },
        ...group.people,
      ]);
    case "quotes":
      return block.quotes;
    case "facts":
      return block.rows;
    case "timeline":
      return [...block.items, ...(block.zoom?.items ?? [])];
    case "things":
      return block.items;
    case "gosho_list":
      return [...block.items, ...(block.byPlace?.groups ?? [])];
    case "tree":
      return block.nodes;
    case "picture":
      return block.panels;
    case "qa":
      return block.items;
    case "compare":
      return block.sides;
    case "letter":
    case "text":
    case "flow":
    case "crowd":
      return [block];
  }
}

function headwordsOfItems(items: Cited[]): string[] {
  return items.flatMap(({ term, sources }) => [
    ...(term ? [term] : []),
    ...citedHeadwords(sources),
  ]);
}

export function sourcesInBlocks(blocks: FigureBlock[]): string[] {
  return [
    ...new Set(blocks.flatMap(citedItems).flatMap(({ sources }) => sources)),
  ];
}

export function headwordsInBlocks(blocks: FigureBlock[]): string[] {
  return headwordsOfItems(blocks.flatMap(citedItems));
}

export function blocksInCard(card: FigureCard): FigureBlock[] {
  return [...card.eventBlocks, ...card.blocks];
}

export function headwordsInCard(card: FigureCard): string[] {
  return [
    ...headwordsInBlocks(blocksInCard(card)),
    ...headwordsOfItems(card.extraItems),
  ];
}

export function headwordsInEntity(entity: {
  headword: string | null;
  facts: string;
}): string[] {
  return [
    ...(entity.headword ? [entity.headword] : []),
    ...citedHeadwords([entity.facts]),
  ];
}

export function uniqueEntityRefs(refs: EntityRef[]): EntityRef[] {
  return [
    ...new Map(refs.map((ref) => [`${ref.kind}:${ref.name}`, ref])).values(),
  ];
}
