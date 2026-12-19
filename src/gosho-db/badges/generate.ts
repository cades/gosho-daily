import type { BadgeFile } from "./format";
import { PERIODS, yearRoute } from "./periods";
import { volumeName } from "./volumes";

export type BadgeSource = {
  gosho: {
    id: string;
    title: string;
    volume: number;
    readings: readonly unknown[];
  }[];
  routes: { id: string; title: string }[];
};

type Badge = BadgeFile["badges"][number];

export class BadgeSourceError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Cannot generate badges.json:\n${issues.join("\n")}`);
    this.name = "BadgeSourceError";
    this.issues = issues;
  }
}

export const LONG_TITLE_OVERRIDES: Record<string, string> = {
  "039": "觀心本尊抄",
  "315": "總勘文抄",
};

const LONG_GOSHO_MIN_READINGS = 3;

const ROUTE_BADGE_TITLES: [routeId: string, title: string][] = [
  ["start", "入門"],
  ["sado", "佐渡時期精選"],
  ["atsuhara", "熱原法難"],
  ["five-major", "御書五大部"],
  ["ten-major", "御書十大部"],
  ["shijo", "寫給四條金吾夫婦"],
  ["nanjo", "寫給南條家"],
  ["women", "寫給女性門下"],
  ["ikegami", "寫給池上兄弟"],
  ["toki", "寫給富木常忍"],
  ["long-shijo", "寫給四條金吾 37 篇"],
];

const COUNT_BADGES: Badge[] = [
  {
    id: "first-reading",
    title: "第一步",
    description: "讀完第一段",
    criteria: { type: "readings", count: 1 },
  },
  ...[10, 30, 100, 300].map(
    (count): Badge => ({
      id: `readings-${count}`,
      title: `${count} 段`,
      description: `讀完 ${count} 段`,
      criteria: { type: "readings", count },
    }),
  ),
  {
    id: "first-gosho",
    title: "第一篇",
    description: "讀完第一篇御書",
    criteria: { type: "gosho", count: 1 },
  },
  ...[50, 100].map(
    (count): Badge => ({
      id: `gosho-${count}`,
      title: `${count} 篇`,
      description: `讀完 ${count} 篇御書`,
      criteria: { type: "gosho", count },
    }),
  ),
  {
    id: "first-route",
    title: "第一條路",
    description: "走完第一條學習路線",
    criteria: { type: "routes", count: 1 },
  },
  {
    id: "five-routes",
    title: "五條路",
    description: "走完 5 條學習路線",
    criteria: { type: "routes", count: 5 },
  },
  {
    id: "first-note",
    title: "第一則筆記",
    description: "寫下第一則筆記",
    criteria: { type: "notes", count: 1 },
  },
  {
    id: "ten-notes",
    title: "十則筆記",
    description: "寫滿 10 則筆記",
    criteria: { type: "notes", count: 10 },
  },
  {
    id: "notes-50",
    title: "50 則筆記",
    description: "寫滿 50 則筆記",
    criteria: { type: "notes", count: 50 },
  },
];

const PRACTICE_BADGES: Badge[] = [
  {
    id: "rings-full",
    title: "三圈全滿",
    description: "信・行・學三個圈在同一天都畫滿",
    criteria: { type: "ringsFullDays", count: 1 },
  },
  {
    id: "extra-reading",
    title: "再讀一段",
    description: "同一天讀了兩段以上",
    criteria: { type: "extraReadingDays", count: 1 },
  },
  ...[30, 100].map(
    (count): Badge => ({
      id: `gongyo-${count}`,
      title: `勤行 ${count} 天`,
      description: `勤行打勾累計 ${count} 天`,
      criteria: { type: "gongyoDays", count },
    }),
  ),
  ...[30, 100].map(
    (count): Badge => ({
      id: `goal-${count}`,
      title: `挑戰 ${count} 天`,
      description: `寫下挑戰累計 ${count} 天`,
      criteria: { type: "goalDays", count },
    }),
  ),
];

function volumeBadges(source: BadgeSource): Badge[] {
  const volumes = [...new Set(source.gosho.map((g) => g.volume))].sort(
    (a, b) => a - b,
  );
  return [
    ...volumes.map(
      (volume): Badge => ({
        id: `volume-${volume}`,
        title: volumeName(volume),
        description: `讀完《御書文白並列本》${volumeName(volume)}的 {total} 篇`,
        criteria: { type: "volume", volume },
      }),
    ),
    {
      id: "all-gosho",
      title: "全部讀完",
      description: "讀完全部 {total} 篇",
      criteria: { type: "allGosho" },
    },
  ];
}

function routeBadges(source: BadgeSource): Badge[] {
  const routeTitles = new Map(source.routes.map((r) => [r.id, r.title]));
  // A personal copy may carry only some of these routes (or none, when its
  // content was fetched from the official site), so badges follow the routes
  // that are there.
  return ROUTE_BADGE_TITLES.filter(([routeId]) =>
    routeTitles.has(routeId),
  ).map(([routeId, title]) => ({
    id: `route-${routeId}`,
    title,
    description: `走完「${routeTitles.get(routeId)}」`,
    criteria: { type: "route", routeId },
  }));
}

function periodBadges(source: BadgeSource): Badge[] {
  return PERIODS.flatMap(({ key, title }) => {
    const years = source.routes.filter(
      (route) => yearRoute(route.id)?.period === key,
    );
    if (years.length === 0) return [];
    return [
      ...years.map(
        (route): Badge => ({
          id: `route-${route.id}`,
          title: route.title,
          description: `走完「${route.title}」`,
          criteria: { type: "route", routeId: route.id },
        }),
      ),
      {
        id: `period-${key}`,
        title,
        description: `走完${title}的 ${years.length} 條年份路線，共 {total} 段`,
        criteria: {
          type: "routeSet",
          routeIds: years.map((route) => route.id),
        },
      },
    ];
  });
}

function longGoshoBadges(source: BadgeSource): Badge[] {
  return source.gosho
    .filter((g) => g.readings.length >= LONG_GOSHO_MIN_READINGS)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((g) => {
      const title = LONG_TITLE_OVERRIDES[g.id] ?? g.title;
      return {
        id: `long-${g.id}`,
        title,
        description: `讀完〈${title}〉全部 {total} 段`,
        criteria: { type: "goshoSet", goshoIds: [g.id] },
      };
    });
}

export function generateBadgeFile(source: BadgeSource): BadgeFile {
  return {
    schemaVersion: 1,
    badges: [
      ...volumeBadges(source),
      ...routeBadges(source),
      ...periodBadges(source),
      ...longGoshoBadges(source),
      ...COUNT_BADGES,
      ...PRACTICE_BADGES,
    ],
  };
}
