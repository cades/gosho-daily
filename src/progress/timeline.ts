import { isCovered } from "~/progress/coverage";

const SORT_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function timelinePosition(
  sortDate: string | null,
  precision: string,
): number | null {
  if (sortDate === null || precision === "unknown") return null;
  const match = SORT_DATE.exec(sortDate);
  if (!match) return null;
  const [, year, month, day] = match;
  return Number(year) + (Number(month) - 1) / 12 + (Number(day) - 1) / 372;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function sortTimeline<
  T extends { sortDate: string | null; number: string | null; id: string },
>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      compareText(a.sortDate ?? "", b.sortDate ?? "") ||
      compareText(a.number ?? "", b.number ?? "") ||
      compareText(a.id, b.id),
  );
}

export type GoshoProgress = "none" | "partial" | "done";

export function goshoProgress(
  readings: { paragraphIds: string[] }[],
  done: ReadonlySet<string>,
): GoshoProgress {
  if (readings.length === 0) return "none";
  const covered = readings.filter((r) => isCovered(r.paragraphIds, done));
  if (covered.length === readings.length) return "done";
  const touched = readings.some((r) =>
    r.paragraphIds.some((id) => done.has(id)),
  );
  return touched ? "partial" : "none";
}

export function firstUnreadReading<T extends { paragraphIds: string[] }>(
  readingsBySeq: T[],
  done: ReadonlySet<string>,
): T | undefined {
  return (
    readingsBySeq.find((r) => !isCovered(r.paragraphIds, done)) ??
    readingsBySeq[0]
  );
}
