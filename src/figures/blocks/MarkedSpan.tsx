import { parseDate, toYearFraction } from "~/orientation/dates";

import type { FigureBlockOf } from "~/gosho-db/content";

import { CurrentTag } from "../CurrentTag";
import { whenOf } from "./moments";
import { wholeWordsClass } from "./styles";

type Item = FigureBlockOf<"timeline">["items"][number];

const HALF_LABEL = "3.75rem";

const endDotClass =
  "absolute top-1/2 size-[13px] -translate-y-1/2 rounded-full border-[2.5px] border-muted-foreground bg-card";

function timeOf({ date }: Item): number {
  return toYearFraction(parseDate(date!));
}

function percentAlong(from: Item, current: Item, to: Item): number {
  const start = timeOf(from);
  return ((timeOf(current) - start) / (timeOf(to) - start)) * 100;
}

export function MarkedSpan({
  from,
  current,
  to,
}: {
  from: Item;
  current: Item;
  to: Item & { gap: string };
}) {
  const at = percentAlong(from, current, to);
  return (
    <div>
      <div aria-hidden="true" className="font-serif text-[0.9375rem] font-bold">
        <div className="flex items-baseline justify-between gap-2 leading-[1.375rem]">
          <span>{whenOf(from)}</span>
          <span className="text-sm">{to.gap}</span>
          <span>{whenOf(to)}</span>
        </div>
        <div className="relative my-2 h-[3px] rounded-full bg-muted-foreground">
          <span className={`${endDotClass} left-0`} />
          <span className={`${endDotClass} right-0`} />
          <span
            style={{ left: `clamp(1.25rem, ${at}%, calc(100% - 1.25rem))` }}
            className="absolute top-1/2 size-[15px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
          />
        </div>
        <div className="relative h-5">
          <span
            style={{
              left: `clamp(${HALF_LABEL}, ${at}%, calc(100% - ${HALF_LABEL}))`,
            }}
            className="absolute flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap font-sans text-[0.8125rem] font-normal leading-5"
          >
            <CurrentTag>{current.text}</CurrentTag>
            {whenOf(current)}
          </span>
        </div>
      </div>
      <ol className="mt-1.5 grid grid-cols-2 gap-x-4">
        <li className={`text-sm leading-[1.5] ${wholeWordsClass}`}>
          <span className="sr-only">{whenOf(from)}</span>
          {from.text}
        </li>
        <li className="sr-only" aria-current="true">
          {whenOf(current)}
          {current.text}
        </li>
        <li className={`text-right text-sm leading-[1.5] ${wholeWordsClass}`}>
          <span className="sr-only">
            {whenOf(to)}（從{whenOf(from)}算起{to.gap}）
          </span>
          {to.text}
        </li>
      </ol>
    </div>
  );
}
