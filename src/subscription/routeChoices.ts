import { routeProgress } from "~/progress/routes";

import {
  SUPPLEMENT_VOLUME,
  SUPPLEMENT_VOLUME_NAME,
  yearRoute,
} from "~/gosho-db/badges";

export type RouteChoice = {
  id: string;
  title: string;
  description: string;
  total: number;
  done: number;
};

export type RouteGroupKey =
  | "start"
  | "people"
  | "years"
  | "major"
  | "volumes"
  | "other";

export type RouteGroup = {
  key: RouteGroupKey;
  title: string;
  routes: RouteChoice[];
  volumes: { volume: number; routes: RouteChoice[] }[];
};

const PEOPLE_ROUTE_IDS = new Set([
  "sado",
  "shijo",
  "nanjo",
  "women",
  "ikegami",
  "toki",
  "atsuhara",
]);
const MAJOR_ROUTE_IDS = new Set(["five-major", "ten-major"]);
const VOLUME_ROUTE_ID = /^v(\d+)-\d+$/;
const GROUP_ORDER: RouteGroupKey[] = [
  "start",
  "people",
  "years",
  "major",
  "volumes",
  "other",
];
const FIXED_TITLES: Record<Exclude<RouteGroupKey, "volumes">, string> = {
  start: "從這裡開始",
  people: "人物與時期",
  years: "依年份讀（佐渡、身延時期）",
  major: "大部與長篇",
  other: "其他路線",
};

export function toRouteChoices(
  routes: {
    id: string;
    title: string;
    description: string;
    items: { paragraphIds: string[]; retired: boolean }[];
  }[],
  done: ReadonlySet<string>,
): RouteChoice[] {
  return routes
    .map(({ id, title, description, items }) => ({
      id,
      title,
      description,
      ...routeProgress(items, done),
    }))
    .filter((route) => route.total > 0);
}

function volumeOf(routeId: string): number | null {
  const match = VOLUME_ROUTE_ID.exec(routeId);
  return match ? Number(match[1]) : null;
}

function groupKeyOf(routeId: string): RouteGroupKey {
  if (routeId === "start") return "start";
  if (PEOPLE_ROUTE_IDS.has(routeId)) return "people";
  if (yearRoute(routeId)) return "years";
  if (MAJOR_ROUTE_IDS.has(routeId) || routeId.startsWith("long-")) {
    return "major";
  }
  if (volumeOf(routeId) !== null) return "volumes";
  return "other";
}

function volumesTitle(volumes: number[]): string {
  const numbered = volumes.filter((v) => v !== SUPPLEMENT_VOLUME);
  const names: string[] = [];
  if (numbered.length > 0) {
    const first = Math.min(...numbered);
    const last = Math.max(...numbered);
    names.push(first === last ? `第 ${first} 冊` : `第 ${first}～${last} 冊`);
  }
  if (volumes.includes(SUPPLEMENT_VOLUME)) names.push(SUPPLEMENT_VOLUME_NAME);
  return `依冊序讀（${names.join("與")}）`;
}

function byVolume(
  routes: RouteChoice[],
): { volume: number; routes: RouteChoice[] }[] {
  const volumes = new Map<number, RouteChoice[]>();
  for (const route of routes) {
    const volume = volumeOf(route.id)!;
    volumes.set(volume, [...(volumes.get(volume) ?? []), route]);
  }
  return [...volumes].map(([volume, inVolume]) => ({
    volume,
    routes: inVolume,
  }));
}

export function groupRoutes(routes: RouteChoice[]): RouteGroup[] {
  return GROUP_ORDER.flatMap((key): RouteGroup[] => {
    const inGroup = routes.filter((route) => groupKeyOf(route.id) === key);
    if (inGroup.length === 0) return [];
    if (key === "volumes") {
      const volumes = byVolume(inGroup);
      return [
        {
          key,
          title: volumesTitle(volumes.map(({ volume }) => volume)),
          routes: inGroup,
          volumes,
        },
      ];
    }
    return [{ key, title: FIXED_TITLES[key], routes: inGroup, volumes: [] }];
  });
}

export function defaultRouteId(
  routes: RouteChoice[],
  currentRouteId: string | null,
): string | null {
  if (routes.some((route) => route.id === currentRouteId)) {
    return currentRouteId;
  }
  const unfinished = routes.find((route) => route.done < route.total);
  return (unfinished ?? routes[0])?.id ?? null;
}

export function routeCountLabel(route: RouteChoice): string {
  if (route.done >= route.total) return "讀完了";
  if (route.done === 0) return `共 ${route.total} 段`;
  return `還有 ${route.total - route.done} 段`;
}
