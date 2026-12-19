import { taipeiDate, taipeiDayRange } from "~/time/taipei";

import type { BadgeCriteria } from "~/gosho-db/badges";

import type { BadgeFacts, DayFacts, GoshoFacts } from "./facts";

export type Achievement = { at: Date; precision: "instant" | "day" };
export type ProgressUnit = "段" | "篇" | "條路線" | "則" | "天";
export type CriterionProgress = {
  done: number;
  target: number;
  unit: ProgressUnit;
};

type Status = CriterionProgress & { achievement: Achievement | null };

type DayCriteria = Extract<
  BadgeCriteria,
  { type: "ringsFullDays" | "extraReadingDays" | "gongyoDays" | "goalDays" }
>;

const DAY_RULES: Record<DayCriteria["type"], (day: DayFacts) => boolean> = {
  ringsFullDays: (day) => day.gongyo && day.goal && day.xueCount >= 1,
  extraReadingDays: (day) => day.xueCount >= 2,
  gongyoDays: (day) => day.gongyo,
  goalDays: (day) => day.goal,
};

function isDayCriteria(criteria: BadgeCriteria): criteria is DayCriteria {
  return Object.hasOwn(DAY_RULES, criteria.type);
}

const instant = (at: Date | null | undefined): Achievement | null =>
  at ? { at, precision: "instant" } : null;

const nth = (chronological: Date[], n: number) => chronological[n - 1];

const completedTimes = (completedAt: (Date | null)[]) =>
  completedAt
    .filter((at) => at !== null)
    .sort((a, b) => a.getTime() - b.getTime());

function whenAllCompleted(gosho: (GoshoFacts | undefined)[]): Date | null {
  const times = completedTimes(gosho.map((g) => g?.completedAt ?? null));
  return times.length > 0 && times.length === gosho.length
    ? times.at(-1)!
    : null;
}

function paragraphsOfGosho(gosho: (GoshoFacts | undefined)[]): Status {
  return {
    done: gosho.reduce((sum, g) => sum + (g?.covered ?? 0), 0),
    target: gosho.reduce((sum, g) => sum + (g?.readingIds.length ?? 0), 0),
    unit: "段",
    achievement: instant(whenAllCompleted(gosho)),
  };
}

function wholeGosho(gosho: GoshoFacts[]): Status {
  return {
    done: gosho.filter((g) => g.completedAt !== null).length,
    target: gosho.length,
    unit: "篇",
    achievement: instant(whenAllCompleted(gosho)),
  };
}

function countStatus(
  chronological: Date[],
  count: number,
  unit: ProgressUnit,
): Status {
  return {
    done: chronological.length,
    target: count,
    unit,
    achievement: instant(nth(chronological, count)),
  };
}

function status(criteria: BadgeCriteria, facts: BadgeFacts): Status {
  if (isDayCriteria(criteria)) {
    const days = facts.days.filter(DAY_RULES[criteria.type]);
    const day = days[criteria.count - 1]?.day;
    return {
      done: days.length,
      target: criteria.count,
      unit: "天",
      achievement: day
        ? { at: taipeiDayRange(day).start, precision: "day" }
        : null,
    };
  }
  const allGosho = [...facts.gosho.values()];
  switch (criteria.type) {
    case "readings":
      return countStatus(facts.completionTimes, criteria.count, "段");
    case "notes":
      return countStatus(facts.noteTimes, criteria.count, "則");
    case "gosho":
      return countStatus(
        completedTimes(allGosho.map((g) => g.completedAt)),
        criteria.count,
        "篇",
      );
    case "routes":
      return countStatus(
        completedTimes([...facts.routes.values()].map((r) => r.completedAt)),
        criteria.count,
        "條路線",
      );
    case "goshoSet":
      return paragraphsOfGosho(
        criteria.goshoIds.map((id) => facts.gosho.get(id)),
      );
    case "volume":
      return wholeGosho(allGosho.filter((g) => g.volume === criteria.volume));
    case "allGosho":
      return wholeGosho(allGosho);
    case "routeSet": {
      const routes = criteria.routeIds.map((id) => facts.routes.get(id));
      const completed = completedTimes(
        routes.map((route) => route?.completedAt ?? null),
      );
      return {
        done: routes.reduce((sum, route) => sum + (route?.covered ?? 0), 0),
        target: routes.reduce((sum, route) => sum + (route?.total ?? 0), 0),
        unit: "段",
        achievement: instant(
          completed.length === routes.length ? completed.at(-1) : null,
        ),
      };
    }
    case "route": {
      const route = facts.routes.get(criteria.routeId);
      return {
        done: route?.covered ?? 0,
        target: route?.total ?? 0,
        unit: "段",
        achievement: instant(route?.completedAt),
      };
    }
  }
}

export function achievement(
  criteria: BadgeCriteria,
  facts: BadgeFacts,
): Achievement | null {
  return status(criteria, facts).achievement;
}

export function isFresh(a: Achievement, actionAt: Date): boolean {
  return a.precision === "instant"
    ? a.at.getTime() >= actionAt.getTime()
    : taipeiDate(a.at) === taipeiDate(actionAt);
}

export function criterionProgress(
  criteria: BadgeCriteria,
  facts: BadgeFacts,
): CriterionProgress {
  const { done, target, unit } = status(criteria, facts);
  return { done, target, unit };
}

export function isRepeating(criteria: BadgeCriteria): boolean {
  return (
    criteria.type === "ringsFullDays" || criteria.type === "extraReadingDays"
  );
}

export function repeatStats(
  criteria: BadgeCriteria,
  facts: BadgeFacts,
): { count: number; lastDay: string | null } {
  if (!isDayCriteria(criteria)) return { count: 0, lastDay: null };
  const days = facts.days.filter(DAY_RULES[criteria.type]);
  return { count: days.length, lastDay: days.at(-1)?.day ?? null };
}

export function describeBadge(
  badge: { description: string; criteria: BadgeCriteria },
  facts: BadgeFacts,
): string {
  return badge.description.replaceAll(
    "{total}",
    String(criterionProgress(badge.criteria, facts).target),
  );
}
