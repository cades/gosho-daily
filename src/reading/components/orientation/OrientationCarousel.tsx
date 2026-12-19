"use client";

import { useRef, useState } from "react";
import type { OrientationCard } from "~/orientation/build";

import { AboutCard } from "./AboutCard";
import { MapCard } from "./MapCard";
import { PathCard } from "./PathCard";
import { ProgressCard } from "./ProgressCard";
import { TimeCard } from "./TimeCard";

const CARD_TITLES = {
  about: "這一篇",
  progress: "讀到哪裡",
  time: "那段時間",
  path: "本篇架構",
} as const;

function titleOf(card: OrientationCard): string {
  return card.kind === "map" ? card.title : CARD_TITLES[card.kind];
}

function CardBody({ card }: { card: OrientationCard }) {
  switch (card.kind) {
    case "about":
      return <AboutCard card={card} />;
    case "progress":
      return <ProgressCard card={card} />;
    case "map":
      return <MapCard card={card} />;
    case "time":
      return <TimeCard card={card} />;
    case "path":
      return <PathCard card={card} />;
  }
}

export function OrientationCarousel({ cards }: { cards: OrientationCard[] }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  if (cards.length === 0) return null;

  const onScroll = () => {
    const list = listRef.current;
    const first = list?.firstElementChild as HTMLElement | null;
    if (!list || !first) return;
    const step =
      first.offsetWidth + parseFloat(getComputedStyle(list).columnGap);
    setActive(Math.min(cards.length - 1, Math.round(list.scrollLeft / step)));
  };

  return (
    <section className="mt-5">
      <div
        ref={listRef}
        role="region"
        aria-roledescription="輪播"
        aria-label="這篇的定位"
        tabIndex={0}
        onScroll={onScroll}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring-xue sm:-mx-6 sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((card, index) => (
          <article
            key={card.kind}
            role="group"
            aria-roledescription="圖卡"
            aria-label={`第 ${index + 1} 張，共 ${cards.length} 張：${titleOf(card)}`}
            className="w-[300px] max-w-[calc(100vw-3rem)] shrink-0 snap-start rounded-xl border border-border bg-card p-4"
          >
            <header className="flex items-baseline justify-between gap-2">
              <h2 className="font-serif text-base font-bold">
                {titleOf(card)}
              </h2>
              {card.kind === "about" && card.number && (
                <span className="text-xs text-muted-foreground">
                  編號 {card.number}
                </span>
              )}
            </header>
            <CardBody card={card} />
          </article>
        ))}
      </div>
      {cards.length > 1 && (
        <div aria-hidden="true" className="mt-3 flex justify-center gap-1.5">
          {cards.map((card, index) => (
            <span
              key={card.kind}
              className={`h-1.5 w-1.5 rounded-full ${
                index === active ? "bg-foreground" : "bg-border"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
