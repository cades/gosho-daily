import { chineseNumber, taipeiDate } from "~/time/taipei";

import {
  type BadgeCriteria,
  PERIODS,
  type PeriodKey,
  SUPPLEMENT_VOLUME,
  SUPPLEMENT_VOLUME_NAME,
  yearRoute,
} from "~/gosho-db/badges";

export type RouteIcon =
  | "Sprout"
  | "Waves"
  | "Wheat"
  | "Library"
  | "LibraryBig"
  | "MountainSnow"
  | "Mails"
  | "Route";

export type StampFace =
  | { shape: "square"; text: string }
  | { shape: "fan" }
  | { shape: "octagon"; icon: RouteIcon; text: string }
  | { shape: "oval"; columns: string[] }
  | { shape: "ticket"; lines: string[]; parts: number }
  | { shape: "circle"; text: string }
  | { shape: "circle"; number: string; unit: string }
  | { shape: "triple"; text: string };

export type BadgeSeries = "volume" | "route" | "long" | "count" | "practice";

function splitWhenLonger(text: string, maxOnOneLine: number): string[] {
  const chars = [...text];
  if (chars.length <= maxOnOneLine) return [text];
  const firstLength = Math.ceil(chars.length / 2);
  return [
    chars.slice(0, firstLength).join(""),
    chars.slice(firstLength).join(""),
  ];
}

const addressedTo = (name: string) => ({ columns: splitWhenLonger(name, 5) });

export const ROUTE_FACES: Record<
  string,
  { icon: RouteIcon; text: string } | { columns: string[] }
> = {
  start: { icon: "Sprout", text: "入門" },
  sado: { icon: "Waves", text: "佐渡精選" },
  atsuhara: { icon: "Wheat", text: "熱原" },
  "five-major": { icon: "Library", text: "五大部" },
  "ten-major": { icon: "LibraryBig", text: "十大部" },
  shijo: addressedTo("四條金吾夫婦"),
  nanjo: addressedTo("南條家"),
  women: addressedTo("女性門下"),
  ikegami: addressedTo("池上兄弟"),
  toki: addressedTo("富木常忍"),
  "long-shijo": { icon: "Mails", text: "四條金吾" },
};

const PERIOD_ICONS: Record<PeriodKey, RouteIcon> = {
  sado: "Waves",
  minobu: "MountainSnow",
};

const SERIES: Record<BadgeCriteria["type"], BadgeSeries> = {
  volume: "volume",
  allGosho: "volume",
  route: "route",
  routeSet: "route",
  goshoSet: "long",
  readings: "count",
  gosho: "count",
  routes: "count",
  notes: "count",
  ringsFullDays: "practice",
  extraReadingDays: "practice",
  gongyoDays: "practice",
  goalDays: "practice",
};

export function badgeSeries(criteria: BadgeCriteria): BadgeSeries {
  return SERIES[criteria.type];
}

const COUNT_UNITS = {
  readings: "段",
  gosho: "篇",
  routes: "條路線",
  notes: "則筆記",
} as const;

const DAY_COUNT_WORDS: Record<number, string> = { 30: "三十日", 100: "百日" };

function routeFace(routeId: string, title: string): StampFace {
  const year = yearRoute(routeId);
  if (year) {
    return {
      shape: "octagon",
      icon: PERIOD_ICONS[year.period],
      text: year.year,
    };
  }
  const face = ROUTE_FACES[routeId] ?? { icon: "Route", text: title };
  return "columns" in face
    ? { shape: "oval", ...face }
    : { shape: "octagon", ...face };
}

function periodFace(routeIds: string[], title: string): StampFace {
  const period = PERIODS.find(
    ({ key }) => yearRoute(routeIds[0])?.period === key,
  );
  return period
    ? { shape: "octagon", icon: PERIOD_ICONS[period.key], text: period.name }
    : { shape: "octagon", icon: "Route", text: title };
}

function dayCountText(verb: string, count: number, title: string): string {
  const words = DAY_COUNT_WORDS[count];
  return words ? `${verb}${words}` : title;
}

export function stampFace(
  badge: { title: string; criteria: BadgeCriteria },
  target: number,
): StampFace {
  const { title, criteria } = badge;
  switch (criteria.type) {
    case "volume":
      return {
        shape: "square",
        text:
          criteria.volume === SUPPLEMENT_VOLUME
            ? SUPPLEMENT_VOLUME_NAME
            : `第${chineseNumber(criteria.volume)}冊`,
      };
    case "allGosho":
      return { shape: "fan" };
    case "route":
      return routeFace(criteria.routeId, title);
    case "routeSet":
      return periodFace(criteria.routeIds, title);
    case "goshoSet":
      return {
        shape: "ticket",
        lines: splitWhenLonger(title, 6),
        parts: target,
      };
    case "readings":
    case "gosho":
    case "routes":
    case "notes":
      return criteria.count === 1
        ? { shape: "circle", text: title }
        : {
            shape: "circle",
            number: String(criteria.count),
            unit: COUNT_UNITS[criteria.type],
          };
    case "ringsFullDays":
    case "extraReadingDays":
      return { shape: "triple", text: title };
    case "gongyoDays":
      return {
        shape: "triple",
        text: dayCountText("勤行", criteria.count, title),
      };
    case "goalDays":
      return {
        shape: "triple",
        text: dayCountText("挑戰", criteria.count, title),
      };
  }
}

export function stampRotation(id: string): number {
  return (
    ([...id].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7) % 13) - 7
  );
}

export function stampDate(at: Date): string {
  return taipeiDate(at).replaceAll("-", ".");
}
