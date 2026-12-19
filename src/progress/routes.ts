import { isCovered } from "~/progress/coverage";

export function routeProgress(
  items: { paragraphIds: string[]; retired: boolean }[],
  done: ReadonlySet<string>,
): { done: number; total: number } {
  const live = items.filter((item) => !item.retired);
  return {
    done: live.filter((item) => isCovered(item.paragraphIds, done)).length,
    total: live.length,
  };
}
