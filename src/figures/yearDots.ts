import { westernDate, writtenParts } from "~/orientation/dates";
import type { DateParts } from "~/orientation/dates";

import type { GoshoItem } from "./GoshoRow";
import { letterMonth } from "./placeStrip";
import type { StripDot } from "./placeStrip";

const FEWEST_DOTS = 4;

type Letter = Pick<GoshoItem, "goshoId" | "written" | "current">;
export type YearDots = { start: string; end: string; dots: StripDot[] };

function isWithinOneYear(all: DateParts[]): boolean {
  return new Set(all.map(({ year }) => year)).size === 1;
}

export function yearDots(letters: Letter[]): YearDots | null {
  const dated = letters.flatMap(({ goshoId, current, written }) => {
    const parts = writtenParts(written);
    return parts
      ? [{ goshoId, current, parts, month: letterMonth(parts) }]
      : [];
  });
  const byMonth = isWithinOneYear(dated.map(({ parts }) => parts));
  const placed = byMonth
    ? dated.filter(({ parts }) => parts.month !== null)
    : dated;
  if (placed.length < FEWEST_DOTS) return null;

  const first = placed.reduce((a, b) => (b.month < a.month ? b : a));
  const last = placed.reduce((a, b) => (b.month > a.month ? b : a));
  const endName = ({ parts }: { parts: DateParts }) =>
    westernDate({ ...parts, month: byMonth ? parts.month : null, day: null });
  const [start, end] = [endName(first), endName(last)];
  if (start === end) return null;
  return {
    start,
    end,
    dots: placed.map(({ goshoId, current, month }) => ({
      goshoId,
      current,
      at: (month - first.month) / (last.month - first.month),
    })),
  };
}
