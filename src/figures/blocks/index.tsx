"use client";

import type { FigureBlock } from "~/gosho-db/content";

import { THIS_GOSHO } from "../thisGosho";
import { CompareBlock } from "./CompareBlock";
import { CrowdBlock } from "./CrowdBlock";
import { FactsBlock } from "./FactsBlock";
import { FlowBlock } from "./FlowBlock";
import { GoshoListBlock } from "./GoshoListBlock";
import { LetterBlock } from "./LetterBlock";
import { PeopleBlock } from "./PeopleBlock";
import { PictureBlock } from "./PictureBlock";
import { QaBlock } from "./QaBlock";
import { QuotesBlock } from "./QuotesBlock";
import { TextBlock } from "./TextBlock";
import { ThingsBlock } from "./ThingsBlock";
import { TimelineBlock } from "./TimelineBlock";
import { TreeBlock } from "./TreeBlock";

function Block({
  block,
  previous,
  thisGosho,
}: {
  block: FigureBlock;
  previous: FigureBlock | undefined;
  thisGosho: string;
}) {
  switch (block.type) {
    case "letter":
      return <LetterBlock block={block} />;
    case "people":
      return (
        <PeopleBlock
          block={block}
          isBelowLetter={previous?.type === "letter" && previous.quote !== null}
        />
      );
    case "quotes":
      return <QuotesBlock block={block} />;
    case "facts":
      return <FactsBlock block={block} />;
    case "timeline":
      return <TimelineBlock block={block} thisGosho={thisGosho} />;
    case "things":
      return <ThingsBlock block={block} />;
    case "gosho_list":
      return <GoshoListBlock block={block} />;
    case "tree":
      return <TreeBlock block={block} />;
    case "compare":
      return <CompareBlock block={block} />;
    case "text":
      return <TextBlock block={block} />;
    case "flow":
      return <FlowBlock block={block} />;
    case "crowd":
      return <CrowdBlock block={block} />;
    case "picture":
      return <PictureBlock block={block} />;
    case "qa":
      return <QaBlock block={block} />;
  }
}

export function FigureBlocks({
  blocks,
  thisGosho = THIS_GOSHO.letter,
}: {
  blocks: FigureBlock[];
  thisGosho?: string;
}) {
  return blocks.map((block, index) => (
    <Block
      key={index}
      block={block}
      previous={blocks[index - 1]}
      thisGosho={thisGosho}
    />
  ));
}
