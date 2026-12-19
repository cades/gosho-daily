import { formatDateShort, parseDate } from "~/orientation/dates";
import type { DateParts } from "~/orientation/dates";

import type { FigureBlockOf } from "~/gosho-db/content";

type FigureDate = Pick<
  FigureBlockOf<"timeline">["items"][number],
  "date" | "leap" | "dateEnd" | "leapEnd"
>;

function formatOne(parts: DateParts): string {
  if (parts.month === null) return `${parts.year} 年`;
  if (parts.day === null)
    return `${parts.year} 年${parts.leap ? "閏 " : " "}${parts.month} 月`;
  return formatDateShort(parts);
}

function formatEnd(end: DateParts, start: DateParts): string {
  if (end.year !== start.year || end.month === null) return formatOne(end);
  if (end.day === null) return `${end.leap ? "閏 " : ""}${end.month} 月`;
  return formatDateShort(end).slice(`${end.year}.`.length);
}

export function formatFigureDate({
  date,
  leap,
  dateEnd,
  leapEnd,
}: FigureDate): string | null {
  if (date === null) return null;
  const start = { ...parseDate(date), leap };
  if (dateEnd === null) return formatOne(start);
  const end = { ...parseDate(dateEnd), leap: leapEnd };
  if (start.month === null && end.month === null)
    return `${start.year}～${end.year} 年`;
  return `${formatOne(start)}～${formatEnd(end, start)}`;
}

const MONTH_LENGTH = "1271-11".length;

export function formatStay(from: string, to: string): string {
  const isDayKnown = Math.min(from.length, to.length) > MONTH_LENGTH;
  const [start, end] = isDayKnown
    ? [from, to]
    : [from.slice(0, MONTH_LENGTH), to.slice(0, MONTH_LENGTH)];
  return formatFigureDate({
    date: start,
    leap: false,
    dateEnd: end === start ? null : end,
    leapEnd: false,
  })!;
}
