import { recipientBesideTitle } from "~/orientation/recipient";

import type { GoshoItem } from "./GoshoRow";
import { NARROWEST_CONTENT_WIDTH } from "./narrowestCard";

const MOST_ROWS = 6;
const MOST_ROWS_OF_A_PLACE = 3;
const TALLEST_ROWS = 336;

const LONGEST_RECIPIENT_BESIDE = 7;
const ROW_GAP = 8;
const DATE_AND_GAP = 84;
const SHORTEST_ROW = 44;
const ROW_PADDING = 12;
const TITLE = { size: 15, line: 20.6 };
const NOTE = { size: 13, line: 18 };
const RECIPIENT = { size: 12, line: 16.5 };
const CURRENT_TAG_CHARACTERS = 3;

function heightOf(
  characters: number,
  { size, line }: { size: number; line: number },
  width: number,
): number {
  return Math.ceil((characters * size) / width) * line;
}

export function recipientOf({ title, recipient }: GoshoItem): string {
  const name = recipientBesideTitle(title, recipient);
  return name ? `給${name}` : "";
}

function titleCharacters({ title, current }: GoshoItem): number {
  return title.length + 2 + (current ? CURRENT_TAG_CHARACTERS : 0);
}

function widthBesideDate(hasDate: boolean): number {
  return NARROWEST_CONTENT_WIDTH - (hasDate ? DATE_AND_GAP : 0) - ROW_GAP;
}

export function recipientFitsBeside(
  item: GoshoItem,
  hasDate: boolean,
): boolean {
  const { length } = recipientOf(item);
  return (
    length <= LONGEST_RECIPIENT_BESIDE &&
    titleCharacters(item) * TITLE.size + length * RECIPIENT.size <=
      widthBesideDate(hasDate)
  );
}

function rowHeight(item: GoshoItem, hasDate: boolean): number {
  const { length } = recipientOf(item);
  const isBeside = recipientFitsBeside(item, hasDate);
  const width =
    widthBesideDate(hasDate) - (isBeside ? length * RECIPIENT.size : 0);
  return Math.max(
    SHORTEST_ROW,
    ROW_PADDING +
      heightOf(titleCharacters(item), TITLE, width) +
      (isBeside ? 0 : heightOf(length, RECIPIENT, width)) +
      heightOf(item.note?.length ?? 0, NOTE, width),
  );
}

function currentFirst(items: GoshoItem[]): GoshoItem[] {
  return [
    ...items.filter(({ current }) => current),
    ...items.filter(({ current }) => !current),
  ];
}

function byTurns(groups: GoshoItem[][]): GoshoItem[] {
  const queues = groups.map(currentFirst);
  const longest = Math.max(...queues.map(({ length }) => length));
  return currentFirst(
    Array.from({ length: longest }, (_, turn) =>
      queues.flatMap((queue) => queue[turn] ?? []),
    ).flat(),
  );
}

export function rowsOnCard(
  groups: GoshoItem[][],
  { hasDates = true }: { hasDates?: boolean } = {},
): GoshoItem[][] {
  const mostOfAGroup = groups.length > 1 ? MOST_ROWS_OF_A_PLACE : MOST_ROWS;
  const shown = new Set<GoshoItem>();
  let height = 0;
  for (const item of byTurns(groups)) {
    const group = groups.find((items) => items.includes(item))!;
    if (group.filter((own) => shown.has(own)).length === mostOfAGroup) continue;
    height += rowHeight(item, hasDates);
    if (shown.size > 0 && height > TALLEST_ROWS) break;
    shown.add(item);
    if (shown.size === MOST_ROWS) break;
  }
  return groups.map((group) => group.filter((item) => shown.has(item)));
}
