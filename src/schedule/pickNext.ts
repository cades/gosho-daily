import { isCovered } from "~/progress/coverage";

export type RouteForPick = {
  id: string;
  position: number;
  retired: boolean;
  items: { readingId: string; paragraphIds: string[]; retired: boolean }[];
};

export function pickNextReading(input: {
  routes: RouteForPick[];
  currentRouteId: string | null;
  done: ReadonlySet<string>;
}): { routeId: string; readingId: string; routeChanged: boolean } | null {
  const sorted = input.routes
    .filter((route) => !route.retired)
    .sort((a, b) => a.position - b.position);
  const current = input.routes.find(
    (route) => route.id === input.currentRouteId,
  );
  const searchOrder = current
    ? [
        ...sorted.filter((route) => route.id === current.id),
        ...sorted.filter((route) => route.position > current.position),
        ...sorted.filter((route) => route.position < current.position),
      ]
    : sorted;

  for (const route of searchOrder) {
    const item = route.items.find(
      (candidate) =>
        !candidate.retired && !isCovered(candidate.paragraphIds, input.done),
    );
    if (item) {
      return {
        routeId: route.id,
        readingId: item.readingId,
        routeChanged: current ? route.id !== current.id : false,
      };
    }
  }
  return null;
}
