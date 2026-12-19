import type { OrientationCard } from "~/orientation/build";

import { Markdown } from "../Markdown";

type Progress = Extract<OrientationCard, { kind: "progress" }>;

const MAX_SQUARES = 24;

function Squares({ card }: { card: Progress }) {
  if (card.total > MAX_SQUARES) {
    const read = card.done.filter(Boolean).length;
    return (
      <div className="relative mt-2 h-2.5 rounded-full bg-border">
        <div
          className="h-full rounded-full bg-ring-xue"
          style={{ width: `${(read / card.total) * 100}%` }}
        />
        <div
          className="absolute -top-0.5 h-3.5 w-1.5 -translate-x-1/2 rounded-full bg-accent"
          style={{ left: `${((card.current - 0.5) / card.total) * 100}%` }}
        />
      </div>
    );
  }
  return (
    <div
      className="mt-2 grid gap-0.5"
      style={{ gridTemplateColumns: `repeat(${card.total}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: card.total }, (_, index) => {
        const seq = index + 1;
        const color =
          seq === card.current
            ? "bg-accent"
            : card.done[index]
              ? "bg-ring-xue"
              : "bg-border";
        return <span key={seq} className={`h-2.5 rounded-sm ${color}`} />;
      })}
    </div>
  );
}

export function ProgressCard({ card }: { card: Progress }) {
  const [first, ...rest] = card.todayLabels;
  return (
    <div className="mt-2 text-sm">
      <p className="text-xs text-muted-foreground">
        全篇 {card.total} 段，今天第 {card.current} 段
      </p>
      <Squares card={card} />
      {card.previous && (
        <div className="mt-4 border-l-2 border-border pl-3">
          <p className="text-muted-foreground">
            前一段〈{card.previous.title}〉：{card.previous.labels.join(" → ")}
          </p>
          <p className="mt-2 font-serif font-bold">
            結尾「{card.previous.lastLabel}」
          </p>
          <div className="mt-1 line-clamp-3 text-muted-foreground">
            <Markdown text={card.previous.lastSummary} />
          </div>
        </div>
      )}
      {first && (
        <p className="mt-4 leading-relaxed">
          今天從
          <span className="font-bold text-accent">「{first}」</span>
          開始
          {rest.length > 0 && `：${[first, ...rest].join(" → ")}`}
        </p>
      )}
    </div>
  );
}
