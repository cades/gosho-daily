import Link from "next/link";
import type { OrientationCard, TimeRow } from "~/orientation/build";

import { LifeBar } from "./LifeBar";
import { Sources } from "./Sources";

type Time = Extract<OrientationCard, { kind: "time" }>;

const DOT_CLASS: Record<TimeRow["kind"], string> = {
  event: "h-2.5 w-2.5 border-2 border-muted-foreground bg-card",
  stay: "h-2.5 w-2.5 border-2 border-muted-foreground bg-card",
  gosho: "h-2.5 w-2.5 border-2 border-ring-xue bg-card",
  current: "h-3.5 w-3.5 bg-accent",
};

function RowText({ row }: { row: TimeRow }) {
  if (row.kind === "gosho" && row.href)
    return (
      <Link
        href={row.href}
        className="underline decoration-border underline-offset-4 hover:decoration-foreground"
      >
        {row.text}
      </Link>
    );
  if (row.kind === "current")
    return (
      <>
        <span className="font-bold">{row.text}</span>
        <span className="ml-1.5 whitespace-nowrap rounded bg-accent px-1.5 py-0.5 align-middle text-xs text-accent-foreground">
          本篇
        </span>
      </>
    );
  return <>{row.text}</>;
}

export function TimeCard({ card }: { card: Time }) {
  return (
    <div className="mt-1">
      <LifeBar band={card.band} marker={card.marker} />
      <ol className="mt-3 text-sm">
        {card.rows.map((row, index) => (
          <li
            key={index}
            className="relative grid grid-cols-[0.875rem_5.25rem_1fr] items-start gap-x-2 pb-1.5 last:pb-0"
          >
            {index < card.rows.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute left-[6px] top-3 h-full w-0.5 bg-border"
              />
            )}
            <span className="relative flex h-5 items-center justify-center">
              <span
                aria-hidden="true"
                className={`rounded-full ${DOT_CLASS[row.kind]}`}
              />
            </span>
            <span className="whitespace-nowrap leading-5 tabular-nums text-muted-foreground">
              {row.date}
              {row.dateNote && (
                <span className="block text-xs">{row.dateNote}</span>
              )}
            </span>
            <span className="leading-5">
              <RowText row={row} />
              {row.note && (
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {row.note}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
      {card.moreThisYear > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          這一年還寫了 {card.moreThisYear} 篇
        </p>
      )}
      <Sources sources={card.sources} />
    </div>
  );
}
