"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

import type { FigureCard as FigureCardData } from "~/gosho-db/content";

import { FigureCard } from "./FigureCard";
import { useFigureSheets } from "./FigureSheets";
import { activeCardIndex } from "./activeCard";
import { saveDeckPlace, takeDeckPlace } from "./place";
import type { DeckName } from "./place";
import { sectionsOfCard, splitSections } from "./sections";

const JUMP_SETTLES_AFTER_MS = 150;

const DECKS: Record<DeckName, { label: string; opensPreamble: boolean }> = {
  background: { label: "時代背景的圖卡", opensPreamble: true },
  reading: { label: "這一段的圖卡", opensPreamble: false },
};

export const SINGLE_CARD_WIDTH = "w-full max-w-[480px]";
export const DECK_CARD_WIDTH = "w-[min(354px,calc(100cqw-48px))] shrink-0";

export function DeckFrame({ children }: { children: ReactNode }) {
  return <div className="@container -mx-4 sm:-mx-6">{children}</div>;
}

const scrollerClass =
  "relative flex overflow-x-auto px-4 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden";

function smoothUnlessReduced(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

function cardOffsets(strip: HTMLElement): number[] {
  const lefts = [...strip.children].map(
    (card) => (card as HTMLElement).offsetLeft,
  );
  return lefts.map((left) => left - lefts[0]!);
}

function keepTabInView(tab: Element | undefined): void {
  const row = tab?.parentElement;
  if (!(tab instanceof HTMLElement) || !row) return;
  row.scrollTo({
    left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2,
    behavior: smoothUnlessReduced(),
  });
}

export function FigureDeck({
  deck,
  readingId,
  cards,
  background,
}: {
  deck: DeckName;
  readingId: string;
  cards: FigureCardData[];
  background: string;
}) {
  const { openSections } = useFigureSheets();
  const sections = useMemo(() => splitSections(background), [background]);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const jumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [active, setActive] = useState(0);

  const markActive = useCallback((index: number) => {
    if (index === activeRef.current) return;
    activeRef.current = index;
    setActive(index);
    keepTabInView(tabsRef.current?.children[index]);
  }, []);

  useLayoutEffect(() => {
    const strip = stripRef.current;
    const fold = rootRef.current?.closest("details") ?? null;
    const place = takeDeckPlace(deck, readingId);
    if (place) {
      if (fold) fold.open = place.expanded;
      const offset = strip && cardOffsets(strip)[place.cardIndex];
      if (strip && offset) {
        strip.scrollLeft = offset;
        markActive(place.cardIndex);
      }
    }
    return () => {
      if (jumpTimer.current) clearTimeout(jumpTimer.current);
      saveDeckPlace(deck, readingId, {
        cardIndex: activeRef.current,
        expanded: fold?.open ?? true,
      });
    };
  }, [deck, readingId, markActive]);

  const waitForJumpToSettle = () => {
    if (jumpTimer.current) clearTimeout(jumpTimer.current);
    jumpTimer.current = setTimeout(() => {
      jumpTimer.current = null;
    }, JUMP_SETTLES_AFTER_MS);
  };

  const jumpTo = (index: number) => {
    const strip = stripRef.current;
    const offset = strip && cardOffsets(strip)[index];
    if (!strip || offset === undefined || offset === null) return;
    markActive(index);
    waitForJumpToSettle();
    strip.scrollTo({ left: offset, behavior: smoothUnlessReduced() });
  };

  const onScroll = () => {
    const strip = stripRef.current;
    if (!strip) return;
    if (jumpTimer.current) return waitForJumpToSettle();
    markActive(
      activeCardIndex({
        scrollLeft: strip.scrollLeft,
        clientWidth: strip.clientWidth,
        scrollWidth: strip.scrollWidth,
        cardOffsets: cardOffsets(strip),
      }),
    );
  };

  const onArrowKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    jumpTo(Math.max(0, Math.min(cards.length - 1, activeRef.current + step)));
  };

  const openSectionsOf = (card: FigureCardData, index: number) => () =>
    openSections({
      card,
      sections: sectionsOfCard(
        sections,
        card,
        index === 0 && DECKS[deck].opensPreamble,
      ),
    });

  const [onlyCard] = cards;
  if (!onlyCard) return null;
  if (cards.length === 1)
    return (
      <div ref={rootRef}>
        <FigureCard
          card={onlyCard}
          onOpenSections={openSectionsOf(onlyCard, 0)}
          className={SINGLE_CARD_WIDTH}
        />
      </div>
    );

  return (
    <div ref={rootRef}>
      <DeckFrame>
        <div
          ref={tabsRef}
          role="group"
          aria-label="選一張圖卡"
          className={`${scrollerClass} gap-1.5 pb-0.5 pt-0.5`}
        >
          {cards.map((card, index) => (
            <button
              key={card.tab}
              type="button"
              aria-current={index === active ? "true" : undefined}
              onClick={() => {
                jumpTo(index);
                stripRef.current?.children[index]
                  ?.querySelector("h4")
                  ?.focus({ preventScroll: true });
              }}
              className={`min-h-11 shrink-0 rounded-full border px-3.5 text-sm ${
                index === active
                  ? "border-foreground bg-foreground font-semibold text-background"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {card.tab}
            </button>
          ))}
        </div>
        <div
          ref={stripRef}
          role="region"
          aria-roledescription="輪播"
          aria-label={DECKS[deck].label}
          tabIndex={0}
          onScroll={onScroll}
          onKeyDown={onArrowKey}
          className={`${scrollerClass} mt-2.5 snap-x snap-mandatory scroll-px-4 gap-3 pb-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring-xue sm:scroll-px-6`}
        >
          {cards.map((card, index) => (
            <FigureCard
              key={card.tab}
              card={card}
              position={{ index, total: cards.length }}
              onOpenSections={openSectionsOf(card, index)}
              className={`${DECK_CARD_WIDTH} snap-start`}
            />
          ))}
        </div>
      </DeckFrame>
    </div>
  );
}
