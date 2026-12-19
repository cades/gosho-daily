import { writtenYear } from "~/notify/templates/copy";

export type DateParts = {
  year: number;
  month: number | null;
  day: number | null;
  leap: boolean;
};

type Written = {
  sortDate: string | null;
  precision: string;
  leapMonth: boolean;
};

const DATE = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/;
const DIGITS = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

export function parseDate(text: string): DateParts {
  const match = DATE.exec(text);
  if (!match) throw new Error(`Not a date: ${text}`);
  const [, year, month, day] = match;
  return {
    year: Number(year),
    month: month ? Number(month) : null,
    day: day ? Number(day) : null,
    leap: false,
  };
}

export function toYearFraction(d: DateParts): number {
  return d.year + ((d.month ?? 1) - 1) / 12 + ((d.day ?? 1) - 1) / 365;
}

const SORT_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function writtenParts(w: Written): DateParts | null {
  if (w.sortDate === null || w.precision === "unknown") return null;
  if (!SORT_DATE.test(w.sortDate)) return null;
  const full = parseDate(w.sortDate);
  if (w.precision === "day") return { ...full, leap: w.leapMonth };
  if (w.precision === "month") return { ...full, day: null, leap: w.leapMonth };
  return { year: full.year, month: null, day: null, leap: false };
}

function chineseNumber(n: number): string {
  if (n < 10) return DIGITS[n]!;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${tens === 1 ? "" : DIGITS[tens]}十${ones === 0 ? "" : DIGITS[ones]}`;
}

function eraYear(text: string): string {
  return (writtenYear(text) ?? "").replace(/\d+/g, (digits) =>
    chineseNumber(Number(digits)),
  );
}

export function westernDate(d: DateParts): string {
  let text = `${d.year} 年`;
  if (d.month !== null) text += `${d.leap ? "閏 " : " "}${d.month} 月`;
  if (d.day !== null) text += ` ${d.day} 日`;
  return text;
}

export function formatWritten(
  w: Written & { text: string },
): { western: string | null; era: string } | null {
  const era = eraYear(w.text);
  const parts = writtenParts(w);
  if (parts) return { western: westernDate(parts), era };
  return era ? { western: null, era } : null;
}

export function formatDateShort(d: DateParts): string {
  const month = d.month === null ? "" : `.${d.leap ? "閏" : ""}${d.month}`;
  const day = d.day === null ? "" : `.${d.day}`;
  return `${d.year}${month}${day}`;
}

const DICTIONARY_SOURCE = /^詞典：(.+)$/;
const PAGE_SOURCE = /^(\d+):(\d+(?:～\d+)?)$/;

export function sourceLabel(source: string): string {
  const entry = DICTIONARY_SOURCE.exec(source);
  if (entry) return `大詞典「${entry[1]}」`;
  const page = PAGE_SOURCE.exec(source);
  if (page) return `第 ${page[1]} 冊第 ${page[2]} 頁`;
  return source;
}
