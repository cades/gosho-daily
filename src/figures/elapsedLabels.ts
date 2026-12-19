import { NARROWEST_CONTENT_WIDTH } from "./narrowestCard";

export const LINE_INSET = 6;

const LINE_WIDTH = NARROWEST_CONTENT_WIDTH - 2 * LINE_INSET;
const CHARACTER_WIDTH = 15;
const SPACE_BETWEEN = 8;

export type ElapsedLabel = {
  elapsed: string;
  at: number;
  row: number;
};

type Extent = { left: number; right: number };

function extentOf(elapsed: string, at: number): Extent {
  const width = elapsed.length * CHARACTER_WIDTH;
  const middle = Math.min(
    Math.max(at * LINE_WIDTH, width / 2),
    LINE_WIDTH - width / 2,
  );
  return { left: middle - width / 2, right: middle + width / 2 };
}

function touches(a: Extent, b: Extent): boolean {
  return a.left < b.right + SPACE_BETWEEN && b.left < a.right + SPACE_BETWEEN;
}

export function elapsedLabels(
  points: { elapsed: string | null; at: number }[],
): ElapsedLabel[] {
  const rows: Extent[][] = [];
  return [...points]
    .reverse()
    .flatMap(({ elapsed, at }) => {
      if (elapsed === null) return [];
      const extent = extentOf(elapsed, at);
      const free = rows.findIndex(
        (taken) => !taken.some((other) => touches(extent, other)),
      );
      const row = free === -1 ? rows.length : free;
      (rows[row] ??= []).push(extent);
      return [{ elapsed, at, row }];
    })
    .reverse();
}
