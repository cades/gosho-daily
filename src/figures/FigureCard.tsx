"use client";

import { ChevronRight } from "lucide-react";
import { useId } from "react";
import type { Ref } from "react";

import type { FigureCard as FigureCardData } from "~/gosho-db/content";

import { FigureBlocks } from "./blocks";
import { THIS_GOSHO } from "./thisGosho";

const TIMING_LINES = {
  before: (thisGosho: string) => `${thisGosho}寫在這件事之前`,
  sameYear: (thisGosho: string) => `跟${thisGosho}同一年`,
  during: (thisGosho: string) => `卡上有些事發生在${thisGosho}之後`,
} as const;

function OwnWordsDivider({ thisGosho }: { thisGosho: string }) {
  return (
    <div className="flex items-center gap-2.5 text-xs leading-[1.125rem] text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
      {`${thisGosho}裡`}
    </div>
  );
}

export function FigureCard({
  card,
  position,
  onOpenSections,
  className,
  ref,
}: {
  card: FigureCardData;
  position?: { index: number; total: number };
  onOpenSections: () => void;
  className: string;
  ref?: Ref<HTMLElement>;
}) {
  const titleId = useId();
  const { event, eventBlocks, blocks } = card;
  const thisGosho = THIS_GOSHO[card.form];
  const slideProps = position
    ? {
        role: "group",
        "aria-roledescription": "圖卡",
        "aria-label": `第 ${position.index + 1} 張，共 ${position.total} 張：${card.title}`,
      }
    : { "aria-labelledby": titleId };
  return (
    <article
      ref={ref}
      {...slideProps}
      className={`flex flex-col rounded-xl border border-border bg-card px-4 pb-1 pt-4 ${className}`}
    >
      <h4
        id={titleId}
        tabIndex={-1}
        className="break-keep font-serif [overflow-wrap:anywhere] text-balance text-[1.0625rem] font-bold leading-[1.4] outline-none"
      >
        {card.title}
      </h4>
      {event && (
        <p className="text-[0.8125rem] leading-5 text-muted-foreground">
          {event.dateLine}
        </p>
      )}
      {event?.letterTiming && (
        <p className="text-[0.8125rem] leading-5 text-muted-foreground">
          {TIMING_LINES[event.letterTiming](thisGosho)}
        </p>
      )}
      <div className="mt-3 flex flex-1 flex-col gap-3.5">
        <FigureBlocks blocks={eventBlocks} thisGosho={thisGosho} />
        {eventBlocks.length > 0 && blocks.length > 0 && (
          <OwnWordsDivider thisGosho={thisGosho} />
        )}
        <FigureBlocks blocks={blocks} thisGosho={thisGosho} />
      </div>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOpenSections}
        className="mt-3.5 flex min-h-11 w-full items-center justify-between border-t border-border text-sm text-muted-foreground hover:text-foreground"
      >
        看原本的文字和出處
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </article>
  );
}
