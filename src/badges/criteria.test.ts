import { describe, expect, test } from "vitest";

import type { BadgeCriteria } from "~/gosho-db/badges";

import {
  achievement,
  criterionProgress,
  describeBadge,
  isFresh,
  isRepeating,
  repeatStats,
} from "./criteria";
import { buildBadgeFacts } from "./facts";
import type { BadgeContent, MemberRecords } from "./facts";

const readings = [
  { id: "A1", goshoId: "A", seq: 1, paragraphIds: ["a1", "a2"] },
  { id: "A2", goshoId: "A", seq: 2, paragraphIds: ["a3"] },
  { id: "B1", goshoId: "B", seq: 1, paragraphIds: ["b1"] },
  { id: "C1", goshoId: "C", seq: 1, paragraphIds: ["c1"] },
];
const paragraphsOf = (readingId: string) =>
  readings.find((r) => r.id === readingId)!.paragraphIds;
const routeItem = (readingId: string) => ({
  paragraphIds: paragraphsOf(readingId),
  retired: false,
});

const content: BadgeContent = {
  gosho: [
    { id: "A", volume: 1 },
    { id: "B", volume: 1 },
    { id: "C", volume: 2 },
  ],
  readings,
  routes: [
    {
      id: "R",
      items: [
        routeItem("A1"),
        routeItem("A2"),
        { paragraphIds: ["x1"], retired: true },
      ],
    },
    { id: "S", items: [routeItem("B1")] },
  ],
};

const read = (readingId: string, at: string) => ({
  paragraphIds: paragraphsOf(readingId),
  completedAt: new Date(at),
});
const factsOf = (records: Partial<MemberRecords>) =>
  buildBadgeFacts(content, {
    completions: [],
    noteTimes: [],
    practice: [],
    ...records,
  });
const instant = (at: string) =>
  ({ at: new Date(at), precision: "instant" }) as const;
const dayStart = (at: string) =>
  ({ at: new Date(at), precision: "day" }) as const;

test("dates a gosho by the reading that covered its last paragraph", () => {
  const facts = factsOf({
    completions: [
      read("A2", "2026-11-17T01:00:00Z"),
      read("A1", "2026-11-17T02:00:00Z"),
    ],
  });
  expect(achievement({ type: "goshoSet", goshoIds: ["A"] }, facts)).toEqual(
    instant("2026-11-17T02:00:00Z"),
  );
  expect(achievement({ type: "gosho", count: 1 }, facts)).toEqual(
    instant("2026-11-17T02:00:00Z"),
  );
  expect(facts.gosho.get("A")!.nextReadingId).toBeNull();

  const firstOnly = factsOf({
    completions: [read("A1", "2026-11-17T02:00:00Z")],
  });
  expect(firstOnly.gosho.get("A")!.nextReadingId).toBe("A2");
});

test("counts paragraphs read through another reading", () => {
  const facts = factsOf({
    completions: [
      {
        paragraphIds: ["a1", "a2", "a3"],
        completedAt: new Date("2026-11-17T01:00:00Z"),
      },
    ],
  });
  expect(facts.gosho.get("A")!.completedAt).toEqual(
    new Date("2026-11-17T01:00:00Z"),
  );
  expect(
    criterionProgress({ type: "goshoSet", goshoIds: ["A"] }, facts),
  ).toEqual({ done: 2, target: 2, unit: "段" });
});

test("dates a volume by its last gosho and never awards an empty volume", () => {
  const readA = [
    read("A1", "2026-11-17T01:00:00Z"),
    read("A2", "2026-11-17T02:00:00Z"),
  ];
  const onlyA = factsOf({ completions: readA });
  expect(criterionProgress({ type: "volume", volume: 1 }, onlyA)).toEqual({
    done: 1,
    target: 2,
    unit: "篇",
  });
  expect(achievement({ type: "volume", volume: 1 }, onlyA)).toBeNull();
  expect(criterionProgress({ type: "allGosho" }, onlyA).target).toBe(3);

  const withB = factsOf({
    completions: [...readA, read("B1", "2026-11-17T04:00:00Z")],
  });
  expect(achievement({ type: "volume", volume: 1 }, withB)).toEqual(
    instant("2026-11-17T04:00:00Z"),
  );
  expect(achievement({ type: "volume", volume: 3 }, withB)).toBeNull();
  expect(criterionProgress({ type: "volume", volume: 3 }, withB)).toEqual({
    done: 0,
    target: 0,
    unit: "篇",
  });
});

test("leaves retired segments out of a route", () => {
  const firstDone = read("A1", "2026-11-17T01:00:00Z");
  expect(
    criterionProgress(
      { type: "route", routeId: "R" },
      factsOf({ completions: [firstDone] }),
    ),
  ).toEqual({ done: 1, target: 2, unit: "段" });

  const bothDone = factsOf({
    completions: [firstDone, read("A2", "2026-11-17T03:00:00Z")],
  });
  expect(achievement({ type: "route", routeId: "R" }, bothDone)).toEqual(
    instant("2026-11-17T03:00:00Z"),
  );
  expect(achievement({ type: "routes", count: 1 }, bothDone)).toEqual(
    instant("2026-11-17T03:00:00Z"),
  );
});

test("dates a route set by the last of its routes to finish", () => {
  const both = { type: "routeSet", routeIds: ["R", "S"] } as const;
  const routeR = [
    read("A1", "2026-11-17T01:00:00Z"),
    read("A2", "2026-11-17T02:00:00Z"),
  ];
  const onlyR = factsOf({ completions: routeR });
  expect(criterionProgress(both, onlyR)).toEqual({
    done: 2,
    target: 3,
    unit: "段",
  });
  expect(achievement(both, onlyR)).toBeNull();

  const allDone = factsOf({
    completions: [read("B1", "2026-11-16T09:00:00Z"), ...routeR],
  });
  expect(achievement(both, allDone)).toEqual(instant("2026-11-17T02:00:00Z"));
  expect(
    achievement({ type: "routeSet", routeIds: ["R", "missing"] }, allDone),
  ).toBeNull();
});

test("dates count badges by the nth completion and the nth live note", () => {
  const facts = factsOf({
    completions: [
      read("C1", "2026-11-17T05:00:00Z"),
      read("B1", "2026-11-17T03:00:00Z"),
    ],
    noteTimes: [
      new Date("2026-11-17T06:00:00Z"),
      new Date("2026-11-17T01:00:00Z"),
      new Date("2026-11-17T02:00:00Z"),
    ],
  });
  expect(achievement({ type: "readings", count: 2 }, facts)).toEqual(
    instant("2026-11-17T05:00:00Z"),
  );
  expect(achievement({ type: "readings", count: 3 }, facts)).toBeNull();
  expect(achievement({ type: "notes", count: 2 }, facts)).toEqual(
    instant("2026-11-17T02:00:00Z"),
  );
  expect(criterionProgress({ type: "notes", count: 10 }, facts)).toEqual({
    done: 3,
    target: 10,
    unit: "則",
  });
});

test("splits days at Taipei midnight", () => {
  const extra = { type: "extraReadingDays", count: 1 } as const;
  const lastSecondAndMidnight = [
    read("A1", "2026-11-17T15:59:59Z"),
    read("A2", "2026-11-17T16:00:00Z"),
  ];
  const apart = factsOf({ completions: lastSecondAndMidnight });
  expect(achievement(extra, apart)).toBeNull();
  expect(repeatStats(extra, apart)).toEqual({ count: 0, lastDay: null });

  const twiceOnTheEighteenth = factsOf({
    completions: [...lastSecondAndMidnight, read("B1", "2026-11-17T23:00:00Z")],
  });
  expect(achievement(extra, twiceOnTheEighteenth)).toEqual(
    dayStart("2026-11-17T16:00:00.000Z"),
  );
  expect(repeatStats(extra, twiceOnTheEighteenth)).toEqual({
    count: 1,
    lastDay: "2026-11-18",
  });
});

test("needs gongyo, a goal and a reading on the same day for three full rings", () => {
  const facts = factsOf({
    practice: [
      {
        day: "2026-11-18",
        gongyoAt: new Date("2026-11-17T23:00:00Z"),
        goal: "x",
      },
      {
        day: "2026-11-19",
        gongyoAt: new Date("2026-11-18T23:00:00Z"),
        goal: "y",
      },
      {
        day: "2026-11-20",
        gongyoAt: new Date("2026-11-19T23:00:00Z"),
        goal: null,
      },
    ],
    completions: [
      read("A1", "2026-11-18T01:00:00Z"),
      read("B1", "2026-11-20T01:00:00Z"),
    ],
  });
  const ringsFull = { type: "ringsFullDays", count: 1 } as const;
  expect(achievement(ringsFull, facts)).toEqual(
    dayStart("2026-11-17T16:00:00.000Z"),
  );
  expect(repeatStats(ringsFull, facts)).toEqual({
    count: 1,
    lastDay: "2026-11-18",
  });
  expect(achievement({ type: "gongyoDays", count: 3 }, facts)).toEqual(
    dayStart("2026-11-19T16:00:00.000Z"),
  );
  expect(criterionProgress({ type: "goalDays", count: 30 }, facts)).toEqual({
    done: 2,
    target: 30,
    unit: "天",
  });
});

test("tells an achievement of this action from an older one", () => {
  const actionAt = new Date("2026-11-18T08:00:00Z");
  expect(isFresh(instant("2026-11-18T08:00:00Z"), actionAt)).toBe(true);
  expect(isFresh(instant("2026-11-18T07:59:59.999Z"), actionAt)).toBe(false);

  const taipeiNov18 = dayStart("2026-11-17T16:00:00Z");
  expect(isFresh(taipeiNov18, new Date("2026-11-18T15:59:59Z"))).toBe(true);
  expect(isFresh(taipeiNov18, new Date("2026-11-18T16:00:00Z"))).toBe(false);
});

test("fills live totals into descriptions", () => {
  const facts = factsOf({});
  expect(
    describeBadge(
      {
        description: "讀完〈A〉全部 {total} 段",
        criteria: { type: "goshoSet", goshoIds: ["A"] },
      },
      facts,
    ),
  ).toBe("讀完〈A〉全部 2 段");
  expect(
    describeBadge(
      {
        description: "讀完《御書文白並列本》第 1 冊的 {total} 篇",
        criteria: { type: "volume", volume: 1 },
      },
      facts,
    ),
  ).toBe("讀完《御書文白並列本》第 1 冊的 2 篇");
});

test("only the two daily badges repeat", () => {
  expect(isRepeating({ type: "ringsFullDays", count: 1 })).toBe(true);
  expect(isRepeating({ type: "extraReadingDays", count: 1 })).toBe(true);
  expect(isRepeating({ type: "gongyoDays", count: 30 })).toBe(false);
});

describe("progress units", () => {
  test.each<[BadgeCriteria, string]>([
    [{ type: "readings", count: 10 }, "段"],
    [{ type: "route", routeId: "R" }, "段"],
    [{ type: "goshoSet", goshoIds: ["A"] }, "段"],
    [{ type: "gosho", count: 50 }, "篇"],
    [{ type: "volume", volume: 1 }, "篇"],
    [{ type: "allGosho" }, "篇"],
    [{ type: "routes", count: 5 }, "條路線"],
    [{ type: "notes", count: 10 }, "則"],
    [{ type: "ringsFullDays", count: 1 }, "天"],
    [{ type: "extraReadingDays", count: 1 }, "天"],
    [{ type: "gongyoDays", count: 30 }, "天"],
    [{ type: "goalDays", count: 30 }, "天"],
  ])("%o counts in %s", (criteria, unit) => {
    expect(criterionProgress(criteria, factsOf({})).unit).toBe(unit);
  });
});
