import type { FigureBlockOf } from "~/gosho-db/content";

import { CurrentTag } from "../CurrentTag";
import { BlockHeading } from "./BlockHeading";
import { MarkedSpan } from "./MarkedSpan";
import { ZoomedSpan } from "./ZoomedSpan";
import { ElapsedGap, whenOf } from "./moments";
import { wholeWordsClass } from "./styles";

type Item = FigureBlockOf<"timeline">["items"][number];

const LONGEST_TEXT_ON_SPAN = 20;

type SpanEnds = [Item, Item & { gap: string }];

function hasTwoEnds(items: Item[]): items is SpanEnds {
  return items.length === 2 && items[1]!.gap !== null;
}

function isSpan(items: Item[]): items is SpanEnds {
  return (
    hasTwoEnds(items) &&
    items.every(({ text }) => text.length <= LONGEST_TEXT_ON_SPAN)
  );
}

function Span({ from, to }: { from: Item; to: Item & { gap: string } }) {
  return (
    <ol className="grid grid-cols-2 gap-x-4">
      <li>
        <p className="font-serif text-[0.9375rem] font-bold leading-[1.375rem]">
          {whenOf(from)}
        </p>
        <span
          aria-hidden="true"
          className="relative my-2 -mr-2 block h-[3px] rounded-full bg-muted-foreground before:absolute before:-top-[5px] before:left-0 before:size-[13px] before:rounded-full before:border-[2.5px] before:border-muted-foreground before:bg-card"
        />
        <p className={`text-sm leading-[1.5] ${wholeWordsClass}`}>
          {from.text}
        </p>
      </li>
      <li className="relative text-right">
        <p className="font-serif text-[0.9375rem] font-bold leading-[1.375rem]">
          {whenOf(to)}
        </p>
        <span
          aria-hidden="true"
          className="relative my-2 -ml-2 block h-[3px] rounded-full bg-muted-foreground after:absolute after:-top-[6px] after:right-0 after:size-[15px] after:rounded-full after:bg-accent"
        />
        <p className="absolute -left-2 top-[31.5px] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-card px-3 font-serif text-[0.9375rem] font-bold leading-normal">
          <ElapsedGap text={to.gap} />
        </p>
        <p className={`text-sm leading-[1.5] ${wholeWordsClass}`}>{to.text}</p>
      </li>
    </ol>
  );
}

function Point({
  item,
  gap,
  isLast,
  thisGosho,
}: {
  item: Item;
  gap: string | null;
  isLast: boolean;
  thisGosho: string;
}) {
  return (
    <li
      className="relative pl-6"
      aria-current={item.current ? "true" : undefined}
    >
      {!isLast && (
        <span
          aria-hidden="true"
          className="absolute -bottom-2 left-[5px] top-2 w-0.5 bg-figure-line"
        />
      )}
      {gap && (
        <p className="relative -ml-6 flex items-center gap-2.5 pb-2 font-serif text-sm font-bold leading-5 before:-mb-2 before:ml-[5px] before:h-7 before:border-l-2 before:border-dotted before:border-accent">
          <ElapsedGap text={gap} />
        </p>
      )}
      <div
        className={`relative grid grid-cols-[minmax(0,5.375rem)_minmax(0,1fr)] gap-2 before:absolute before:-left-6 before:top-[5px] before:size-3 before:rounded-full before:border-[2.5px] ${
          item.current
            ? "before:border-accent before:bg-accent"
            : "before:border-ring-xue before:bg-card"
        }`}
      >
        <p className="text-[0.8125rem] leading-[1.375rem] tabular-nums text-muted-foreground">
          {whenOf(item)}
        </p>
        <p className="text-pretty text-sm leading-[1.375rem]">
          {item.text !== thisGosho && item.text}
          {item.current && (
            <span className={item.text === thisGosho ? "" : "ml-1.5"}>
              <CurrentTag>{thisGosho}</CurrentTag>
            </span>
          )}
        </p>
      </div>
    </li>
  );
}

function TimelineBody({
  block: { items, zoom },
  thisGosho,
}: {
  block: FigureBlockOf<"timeline">;
  thisGosho: string;
}) {
  if (zoom && hasTwoEnds(items))
    return <ZoomedSpan from={items[0]} to={items[1]} zoom={zoom} />;
  const letter = items.find(
    ({ current, text }) => current && text === thisGosho,
  );
  const events = items.filter((item) => item !== letter);
  if (isSpan(events) && !events.some(({ current }) => current))
    return letter ? (
      <MarkedSpan from={events[0]} current={letter} to={events[1]} />
    ) : (
      <Span from={events[0]} to={events[1]} />
    );
  return (
    <ol className="space-y-2">
      {items.map((item, index) => (
        <Point
          key={index}
          item={item}
          gap={letter && items[index - 1] === letter ? null : item.gap}
          isLast={index === items.length - 1}
          thisGosho={thisGosho}
        />
      ))}
    </ol>
  );
}

export function TimelineBlock({
  block,
  thisGosho,
}: {
  block: FigureBlockOf<"timeline">;
  thisGosho: string;
}) {
  return (
    <div>
      <BlockHeading text={block.heading} />
      <TimelineBody block={block} thisGosho={thisGosho} />
    </div>
  );
}
