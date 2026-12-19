import { isCovered } from "~/progress/coverage";

export type RouteContentsItem = {
  readingId: string;
  goshoId: string;
  goshoTitle: string;
  seq: number;
  title: string | null;
  paragraphIds: string[];
  retired: boolean;
};

export type RouteContentsStep = {
  readingId: string;
  seq: number;
  title: string | null;
  read: boolean;
  current: boolean;
};

export type RouteContentsGroup = {
  goshoId: string;
  goshoTitle: string;
  steps: RouteContentsStep[];
};

export type RouteContents = {
  title: string;
  total: number;
  groups: RouteContentsGroup[];
};

export function groupRouteContents(
  items: RouteContentsItem[],
  done: ReadonlySet<string>,
  inHand: ReadonlySet<string>,
): RouteContentsGroup[] {
  const groups: RouteContentsGroup[] = [];
  for (const item of items.filter((item) => !item.retired)) {
    const step: RouteContentsStep = {
      readingId: item.readingId,
      seq: item.seq,
      title: item.title,
      read: isCovered(item.paragraphIds, done),
      current: inHand.has(item.readingId),
    };
    const last = groups.at(-1);
    if (last?.goshoId === item.goshoId) last.steps.push(step);
    else
      groups.push({
        goshoId: item.goshoId,
        goshoTitle: item.goshoTitle,
        steps: [step],
      });
  }
  return groups;
}
