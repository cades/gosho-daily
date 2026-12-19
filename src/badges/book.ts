import { taipeiDayRange } from "~/time/taipei";

import {
  type BadgeCriteria,
  badgeCriteriaSchema,
} from "~/gosho-db/badges";

import {
  type CriterionProgress,
  criterionProgress,
  describeBadge,
  isRepeating,
  repeatStats,
} from "./criteria";
import {
  type BadgeSeries,
  type StampFace,
  badgeSeries,
  stampDate,
  stampFace,
} from "./faces";
import type { BadgeFacts } from "./facts";

export type BadgeEntry = {
  id: string;
  title: string;
  description: string;
  position: number;
  series: BadgeSeries;
  face: StampFace;
  earnedOn: string | null;
  progress: CriterionProgress;
  remaining: string | null;
  progressLine: string | null;
  repeat: { count: number; lastOn: string | null } | null;
  nextReadingId: string | null;
};

export const SERIES_SECTIONS: readonly {
  series: BadgeSeries;
  title: string;
  subtitle: string;
}[] = [
  { series: "practice", title: "信・行・學", subtitle: "每天的三個圈" },
  { series: "count", title: "累計", subtitle: "一路累積下來" },
  { series: "route", title: "路線", subtitle: "走完一條主題路線" },
  { series: "long", title: "長篇", subtitle: "讀完一篇拆成 3 段以上的御書" },
  { series: "volume", title: "冊", subtitle: "讀完一整冊" },
];

const COLLAPSED_LONG_COUNT = 6;

const DAY_DOINGS: Partial<Record<BadgeCriteria["type"], string>> = {
  gongyoDays: "勤行",
  goalDays: "寫下挑戰",
};

const toGo = ({ done, target }: CriterionProgress) => target - done;

function progressLine(
  criteria: BadgeCriteria,
  progress: CriterionProgress,
): string | null {
  const { done, unit } = progress;
  const left = toGo(progress);
  switch (unit) {
    case "段":
      return `讀過 ${done} 段，再 ${left} 段就蓋到了`;
    case "篇":
      return `讀完 ${done} 篇，再 ${left} 篇就蓋到了`;
    case "條路線":
      return `走完 ${done} 條路線，再 ${left} 條路線就蓋到了`;
    case "則":
      return `寫了 ${done} 則筆記，再 ${left} 則就蓋到了`;
    case "天": {
      const doing = DAY_DOINGS[criteria.type];
      return doing ? `${doing} ${done} 天，再 ${left} 天就蓋到了` : null;
    }
  }
}

const isPartial = ({ done, target }: CriterionProgress) =>
  done > 0 && done < target;

function nextReadingOf(
  criteria: BadgeCriteria,
  facts: BadgeFacts,
): string | null {
  if (criteria.type !== "goshoSet") return null;
  return (
    criteria.goshoIds
      .map((id) => facts.gosho.get(id)?.nextReadingId)
      .find((readingId) => readingId != null) ?? null
  );
}

function repeatOf(
  criteria: BadgeCriteria,
  facts: BadgeFacts,
): BadgeEntry["repeat"] {
  if (!isRepeating(criteria)) return null;
  const { count, lastDay } = repeatStats(criteria, facts);
  return {
    count,
    lastOn: lastDay ? stampDate(taipeiDayRange(lastDay).start) : null,
  };
}

export function buildBadgeEntries(
  definitions: {
    id: string;
    title: string;
    description: string;
    position: number;
    criteria: unknown;
  }[],
  awards: { badgeId: string; awardedAt: Date }[],
  facts: BadgeFacts,
): BadgeEntry[] {
  const awardedAt = new Map(awards.map((a) => [a.badgeId, a.awardedAt]));
  return definitions.flatMap((definition) => {
    const parsed = badgeCriteriaSchema.safeParse(definition.criteria);
    if (!parsed.success) return [];
    const badge = { ...definition, criteria: parsed.data };
    const progress = criterionProgress(badge.criteria, facts);
    const earnedAt = awardedAt.get(badge.id);
    const open = earnedAt === undefined;
    const partial = open && isPartial(progress);
    return [
      {
        id: badge.id,
        title: badge.title,
        description: describeBadge(badge, facts),
        position: badge.position,
        series: badgeSeries(badge.criteria),
        face: stampFace(badge, progress.target),
        earnedOn: open ? null : stampDate(earnedAt),
        progress,
        remaining: partial ? `再 ${toGo(progress)} ${progress.unit}` : null,
        progressLine: partial ? progressLine(badge.criteria, progress) : null,
        repeat: repeatOf(badge.criteria, facts),
        nextReadingId: open ? nextReadingOf(badge.criteria, facts) : null,
      },
    ];
  });
}

const ratio = (entry: BadgeEntry) =>
  entry.progress.done / entry.progress.target;

export function nearlyThere(
  entries: BadgeEntry[],
  limit: number,
): BadgeEntry[] {
  return entries
    .filter((entry) => entry.earnedOn === null && isPartial(entry.progress))
    .sort(
      (a, b) =>
        toGo(a.progress) - toGo(b.progress) ||
        ratio(b) - ratio(a) ||
        a.position - b.position,
    )
    .slice(0, limit);
}

export function collapsedLong(entries: BadgeEntry[]): {
  shown: BadgeEntry[];
  hidden: number;
} {
  const long = entries.filter((entry) => entry.series === "long");
  const shown = long.slice(0, COLLAPSED_LONG_COUNT);
  return { shown, hidden: long.length - shown.length };
}

/**
 * How many kinds of badge are earned, and how many stamps that makes:
 * a badge you can earn again (such as 三圈全滿) counts once per day earned.
 */
export function stampTotals(entries: BadgeEntry[]): {
  kinds: number;
  stamps: number;
} {
  const earned = entries.filter((entry) => entry.earnedOn !== null);
  return {
    kinds: earned.length,
    stamps: earned.reduce(
      (sum, entry) => sum + Math.max(1, entry.repeat?.count ?? 1),
      0,
    ),
  };
}
