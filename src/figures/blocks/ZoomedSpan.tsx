import type { CSSProperties } from "react";

import type { FigureBlockOf, TimelineZoom } from "~/gosho-db/content";

import { LINE_INSET, elapsedLabels } from "../elapsedLabels";
import { ElapsedGap, whenOf } from "./moments";
import { wholeWordsClass } from "./styles";

type Item = FigureBlockOf<"timeline">["items"][number];
type ZoomItem = TimelineZoom["items"][number];

const LABEL_ROW_HEIGHT = 22;
const CAPTION_HEIGHT = 34;

const bigWordsClass =
  "font-serif text-[0.9375rem] font-bold leading-[1.375rem]";

function SpanEnd({ item, children }: { item: Item; children?: string }) {
  return (
    <>
      <p className={`${bigWordsClass} ${wholeWordsClass}`}>
        {children && (
          <span className="sr-only">
            <ElapsedGap text={children} />
          </span>
        )}
        {item.text}
      </p>
      <p className="text-xs leading-[1.125rem] text-muted-foreground">
        {whenOf(item)}
      </p>
    </>
  );
}

function ZoomEnd({ item }: { item: ZoomItem }) {
  return (
    <>
      <p className={`text-sm leading-[1.375rem] ${wholeWordsClass}`}>
        {whenOf(item)}
      </p>
      <p
        className={`text-[0.8125rem] leading-[1.125rem] text-muted-foreground ${wholeWordsClass}`}
      >
        {item.text}
      </p>
    </>
  );
}

function LongLine({ gap }: { gap: string }) {
  return (
    <div className="relative grid h-[22px] place-items-center">
      <span className="absolute inset-x-0 h-[3px] bg-muted-foreground" />
      <span className="absolute -left-1.5 size-3 rounded-full border-[2.5px] border-muted-foreground bg-card" />
      <span className="absolute right-0 h-[9px] w-[5px] bg-accent" />
      <span className={`relative bg-card px-3 ${bigWordsClass}`}>{gap}</span>
    </div>
  );
}

function labelPosition(elapsed: string, at: number): CSSProperties {
  if (at === 1) return { right: -LINE_INSET };
  const half = `${elapsed.length / 2}em`;
  return {
    left: `clamp(${half}, ${at * 100}%, calc(100% - ${half}))`,
    translate: "-50%",
  };
}

function Fan({ items }: { items: ZoomItem[] }) {
  const labels = elapsedLabels(items);
  const labelRows = Math.max(...labels.map(({ row }) => row)) + 1;
  return (
    <div
      className="relative -mt-1.5"
      style={{ height: CAPTION_HEIGHT + labelRows * LABEL_ROW_HEIGHT + 8 }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full fill-figure-fill/90"
      >
        <path d="M98.2,0H100V100H0Z" />
      </svg>
      <span className="absolute right-1.5 top-[15px] text-xs leading-[1.125rem] text-foreground/75">
        把最後一小段放大
      </span>
      {labels.map(({ elapsed, at, row }) => (
        <span
          key={elapsed}
          style={{
            bottom: row * LABEL_ROW_HEIGHT + 8,
            ...labelPosition(elapsed, at),
          }}
          className={`absolute whitespace-nowrap ${bigWordsClass}`}
        >
          {elapsed}
        </span>
      ))}
    </div>
  );
}

function ShortLine({ items }: { items: ZoomItem[] }) {
  return (
    <div className="relative -mt-1.5 h-4">
      <span className="absolute inset-x-0 top-1.5 h-[5px] bg-accent" />
      {items.map(({ at }) => (
        <span
          key={at}
          style={{ left: `${at * 100}%` }}
          className={`absolute top-[8.5px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-accent ${
            at === 1 ? "size-3.5 bg-accent" : "size-[13px] bg-card"
          }`}
        />
      ))}
    </div>
  );
}

function MiddlePoints({ items }: { items: ZoomItem[] }) {
  const explained = items.filter((item) => item.text || whenOf(item));
  if (explained.length === 0) return null;
  return (
    <ul className="mt-1.5 space-y-0.5 text-[0.8125rem] leading-[1.125rem] text-muted-foreground">
      {explained.map((item) => (
        <li key={item.at}>
          <b className="mr-1.5 font-serif text-foreground">{item.elapsed}</b>
          {[whenOf(item), item.text].filter(Boolean).join("　")}
        </li>
      ))}
    </ul>
  );
}

export function ZoomedSpan({
  from,
  to,
  zoom: { items },
}: {
  from: Item;
  to: Item & { gap: string };
  zoom: TimelineZoom;
}) {
  const start = items[0]!;
  const end = items.at(-1)!;
  return (
    <div>
      <ol className="flex items-end justify-between gap-4">
        <li>
          <SpanEnd item={from} />
        </li>
        <li className="text-right">
          <SpanEnd item={to}>{to.gap}</SpanEnd>
        </li>
      </ol>
      <div
        aria-hidden="true"
        className="mt-1"
        style={{ marginInline: LINE_INSET }}
      >
        <LongLine gap={to.gap} />
        <Fan items={items} />
        <ShortLine items={items} />
      </div>
      <p className="sr-only">
        把最後一小段放大：從{whenOf(start)}算起，
        {items.flatMap(({ elapsed }) => elapsed ?? []).join("、")}
      </p>
      <ol className="mt-1 grid grid-cols-[minmax(0,1fr)_fit-content(56%)] gap-3">
        <li>
          <ZoomEnd item={start} />
        </li>
        <li className="text-right">
          <ZoomEnd item={end} />
        </li>
      </ol>
      <MiddlePoints items={items.slice(1, -1)} />
    </div>
  );
}
