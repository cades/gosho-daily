import { parseDate, westernDate, writtenParts } from "~/orientation/dates";
import type { DateParts } from "~/orientation/dates";

import type { GoshoItem } from "./GoshoRow";
import { NARROWEST_CONTENT_WIDTH } from "./narrowestCard";

export const STRIP_INSET = 7;

const STRIP_WIDTH = NARROWEST_CONTENT_WIDTH - 2 * STRIP_INSET;
const CHARACTER_WIDTH = 13;
const NAME_PADDING = 8;
const DAYS_IN_A_MONTH = 30;
const HALF_A_YEAR = 6;

type Place = { label: string; from: string | null; to: string | null };
type Letter = Pick<GoshoItem, "goshoId" | "written" | "current">;
type Moment = { month: number; parts: DateParts };
type Stay = { place: number; label: string; start: Moment; end: Moment };

export type StripSegment = {
  place: number;
  label: string;
  name: string | null;
  from: number;
  to: number;
};
export type StripDot = { goshoId: string; current: boolean; at: number };
export type PlaceStrip = {
  start: string;
  end: string;
  segments: StripSegment[];
  dots: StripDot[];
};

export function shortPlaceName(label: string): string {
  return label.replace(/(?<=..)三昧堂$/, "");
}

function startOf({ year, month, day }: DateParts): number {
  return year * 12 + (month ?? 1) - 1 + ((day ?? 1) - 1) / DAYS_IN_A_MONTH;
}

function lengthOf({ month, day }: DateParts): number {
  if (month === null) return 12;
  return day === null ? 1 : 1 / DAYS_IN_A_MONTH;
}

export function letterMonth(parts: DateParts): number {
  if (parts.month === null) return startOf(parts) + HALF_A_YEAR;
  if (parts.leap) return startOf({ ...parts, day: null }) + 1;
  return startOf(parts) + (parts.day === null ? 0.5 : 0);
}

function staysOf(places: Place[]): Stay[] {
  const stays = places.flatMap(({ label, from, to }, place) =>
    from === null || to === null
      ? []
      : [{ place, label, from: parseDate(from), to: parseDate(to) }],
  );
  const starts = stays.map(({ from }) => startOf(from));
  return stays.map(({ place, label, from, to }) => {
    const start = startOf(from);
    const latestEnd = startOf(to) + lengthOf(to);
    const nextStart = starts.find(
      (next) => next > start && next >= startOf(to) && next < latestEnd,
    );
    return {
      place,
      label,
      start: { month: start, parts: from },
      end: { month: nextStart ?? latestEnd, parts: to },
    };
  });
}

function monthName({ parts }: Moment): string {
  return westernDate({ ...parts, day: null });
}

function nameThatFits(label: string, width: number): string | null {
  return (
    [label, shortPlaceName(label)].find(
      (name) => name.length * CHARACTER_WIDTH + NAME_PADDING <= width,
    ) ?? null
  );
}

export function placeStrip(places: Place[], letters: Letter[]): PlaceStrip {
  const stays = staysOf(places);
  const dated = letters.flatMap(({ goshoId, current, written }) => {
    const parts = writtenParts(written);
    return parts && parts.month !== null
      ? [{ goshoId, current, parts, month: letterMonth(parts) }]
      : [];
  });
  const first = [...stays.map(({ start }) => start), ...dated].reduce((a, b) =>
    b.month < a.month ? b : a,
  );
  const last = [...stays.map(({ end }) => end), ...dated].reduce((a, b) =>
    b.month > a.month ? b : a,
  );
  const positionOf = (month: number) =>
    (month - first.month) / (last.month - first.month);

  const isPartlyCovered = (stay: Stay) =>
    stays.some(
      (other) =>
        other !== stay &&
        other.start.month < stay.end.month &&
        other.end.month > stay.start.month &&
        other.end.month - other.start.month < stay.end.month - stay.start.month,
    );

  return {
    start: monthName(first),
    end: monthName(last),
    segments: stays.map((stay) => {
      const [from, to] = [
        positionOf(stay.start.month),
        positionOf(stay.end.month),
      ];
      return {
        place: stay.place,
        label: stay.label,
        name: isPartlyCovered(stay)
          ? null
          : nameThatFits(stay.label, (to - from) * STRIP_WIDTH),
        from,
        to,
      };
    }),
    dots: dated.map(({ goshoId, current, month }) => ({
      goshoId,
      current,
      at: positionOf(month),
    })),
  };
}
