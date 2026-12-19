import { writtenParts } from "~/orientation/dates";

export type Period = { from: string; to: string };
type Written = Parameters<typeof writtenParts>[0];
type Dated = { written: Written };

type YearColumn = { year: number; squares: { duringExile: boolean }[] };

const FIRST_YEAR = 1255;
const LAST_YEAR = 1282;
const FIRST_DAY_OF_YEAR = "-01-01";
const LAST_DAY_OF_YEAR = "-12-31";

const firstDay = (date: string): string =>
  date + FIRST_DAY_OF_YEAR.slice(date.length - 4);
const lastDay = (date: string): string =>
  date + LAST_DAY_OF_YEAR.slice(date.length - 4);

function possibleDates(written: Written): Period | null {
  const parts = writtenParts(written);
  if (!parts) return null;
  const known = [parts.year, parts.month, parts.day]
    .filter((part) => part !== null)
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0"))
    .join("-");
  return { from: firstDay(known), to: lastDay(known) };
}

export function isWrittenDuring(written: Written, period: Period): boolean {
  const dates = possibleDates(written);
  return (
    dates !== null &&
    dates.from >= firstDay(period.from) &&
    dates.to <= lastDay(period.to)
  );
}

function yearOf({ written }: Dated): number | null {
  return writtenParts(written)?.year ?? null;
}

export function squaresByYear(
  items: Dated[],
  exile: Period | null,
): { columns: YearColumn[]; duringExile: number; undated: number } {
  const dated = items.flatMap((item) => {
    const year = yearOf(item);
    const duringExile = exile !== null && isWrittenDuring(item.written, exile);
    return year === null ? [] : [{ year, duringExile }];
  });
  const years = dated.map(({ year }) => year);
  const first = Math.min(FIRST_YEAR, ...years);
  const last = Math.max(LAST_YEAR, ...years);
  return {
    columns: Array.from({ length: last - first + 1 }, (_, index) => ({
      year: first + index,
      squares: dated
        .filter(({ year }) => year === first + index)
        .map(({ duringExile }) => ({ duringExile })),
    })),
    duringExile: dated.filter(({ duringExile }) => duringExile).length,
    undated: items.length - dated.length,
  };
}

export function groupByYear<T extends Dated>(
  items: T[],
): { label: string; items: T[] }[] {
  const years = new Map<number | null, T[]>();
  for (const item of items) {
    const year = yearOf(item);
    years.set(year, [...(years.get(year) ?? []), item]);
  }
  return [...years]
    .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
    .map(([year, items]) => ({
      label: year === null ? "年份不詳" : `${year} 年`,
      items,
    }));
}
