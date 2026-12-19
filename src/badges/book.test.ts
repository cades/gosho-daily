import { describe, expect, it } from "vitest";
import { addDays } from "~/time/taipei";

import {
  type BadgeEntry,
  buildBadgeEntries,
  collapsedLong,
  nearlyThere,
  stampTotals,
} from "./book";
import type { BadgeFacts, DayFacts, GoshoFacts } from "./facts";

const entry = ({
  id,
  position = 0,
  done = 0,
  target = 1,
  earnedOn = null,
}: {
  id: string;
  position?: number;
  done?: number;
  target?: number;
  earnedOn?: string | null;
}): BadgeEntry => ({
  id,
  title: id,
  description: "",
  position,
  series: "long",
  face: { shape: "ticket", lines: [id], parts: target },
  earnedOn,
  progress: { done, target, unit: "段" },
  remaining: null,
  progressLine: null,
  repeat: null,
  nextReadingId: null,
});

const ids = (entries: BadgeEntry[]) => entries.map((e) => e.id);

const noFacts: BadgeFacts = {
  completionTimes: [],
  noteTimes: [],
  gosho: new Map(),
  routes: new Map(),
  days: [],
};
const factsWith = (facts: Partial<BadgeFacts>): BadgeFacts => ({
  ...noFacts,
  ...facts,
});
const minutes = (n: number) =>
  Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 10, 1, 0, i)));
const daysEndingOn = (
  lastDay: string,
  n: number,
  day: (i: number) => Omit<DayFacts, "day">,
): DayFacts[] =>
  Array.from({ length: n }, (_, i) => ({
    day: addDays(lastDay, i - n + 1),
    ...day(i),
  }));
const goshoFacts = (
  readingIds: string[],
  covered: number,
  completedAt: Date | null = null,
): GoshoFacts => ({
  volume: 1,
  readingIds,
  covered,
  completedAt,
  nextReadingId: readingIds[covered] ?? null,
});
const definition = (
  id: string,
  criteria: unknown,
  { title = id, description = "", position = 0 } = {},
) => ({ id, title, description, position, criteria });

describe("nearlyThere", () => {
  it("picks the closest badges, ties broken by ratio then page order", () => {
    const untouched = [
      entry({
        id: "E",
        position: 4,
        done: 3,
        target: 4,
        earnedOn: "2026.12.01",
      }),
      entry({ id: "F", position: 5, done: 0, target: 1 }),
      entry({ id: "G", position: 6, done: 0, target: 30 }),
    ];
    const entries = [
      entry({ id: "A", position: 0, done: 15, target: 17 }),
      entry({ id: "B", position: 1, done: 50, target: 53 }),
      entry({ id: "C", position: 2, done: 5, target: 9 }),
      entry({ id: "D", position: 3, done: 2, target: 4 }),
      ...untouched,
    ];

    expect(ids(nearlyThere(entries, 3))).toEqual(["A", "D", "B"]);
    expect(ids(nearlyThere(entries, 2))).toEqual(["A", "D"]);
    expect(nearlyThere(untouched, 3)).toEqual([]);
    expect(
      ids(
        nearlyThere(
          [
            entry({ id: "half", position: 0, done: 2, target: 4 }),
            entry({ id: "most", position: 1, done: 15, target: 17 }),
          ],
          2,
        ),
      ),
    ).toEqual(["most", "half"]);
    expect(
      ids(
        nearlyThere(
          [
            entry({ id: "later", position: 9, done: 1, target: 3 }),
            entry({ id: "earlier", position: 8, done: 1, target: 3 }),
          ],
          2,
        ),
      ),
    ).toEqual(["earlier", "later"]);
  });
});

describe("collapsedLong", () => {
  const longEntries = (touch: (n: number) => Partial<BadgeEntry>) =>
    Array.from({ length: 34 }, (_, i) => {
      const n = i + 1;
      return {
        ...entry({ id: `long-${n}`, position: i, target: 3 }),
        ...touch(n),
      };
    });
  const earned = { earnedOn: "2026.12.15" };

  it("collapses the long series to its first six in book order, whatever has been read", () => {
    const firstSix = [1, 2, 3, 4, 5, 6].map((n) => `long-${n}`);

    const quiet = collapsedLong(longEntries(() => ({})));
    expect(ids(quiet.shown)).toEqual(firstSix);
    expect(quiet.hidden).toBe(28);

    const someDone = collapsedLong(
      longEntries((n) => {
        if (n === 10 || n === 20) return earned;
        if (n === 30) return { progress: { done: 1, target: 3, unit: "段" } };
        return {};
      }),
    );
    expect(ids(someDone.shown)).toEqual(firstSix);
    expect(someDone.hidden).toBe(28);
  });
});

describe("buildBadgeEntries", () => {
  it("writes progress lines that only talk about what was done", () => {
    const facts = factsWith({
      completionTimes: minutes(15),
      noteTimes: minutes(3),
      gosho: new Map([
        ["g1", goshoFacts(["g1-1"], 1, new Date("2026-11-01T00:00:00Z"))],
        ["g2", goshoFacts(["g2-1"], 0)],
      ]),
      routes: new Map(
        [1, 2, 3, 4].map((n) => [
          `r${n}`,
          {
            total: 1,
            covered: 1,
            completedAt: new Date("2026-11-02T00:00:00Z"),
          },
        ]),
      ),
      days: daysEndingOn("2026-11-30", 20, (i) => ({
        gongyo: true,
        goal: i < 5,
        xueCount: 0,
      })),
    });
    const entries = buildBadgeEntries(
      [
        definition("readings-17", { type: "readings", count: 17 }),
        definition("gosho-3", { type: "gosho", count: 3 }),
        definition("routes-5", { type: "routes", count: 5 }),
        definition("notes-10", { type: "notes", count: 10 }),
        definition("gongyo-30", { type: "gongyoDays", count: 30 }),
        definition("goal-30", { type: "goalDays", count: 30 }),
        definition("rings-full", { type: "ringsFullDays", count: 1 }),
        definition("first-reading", { type: "readings", count: 1 }),
      ],
      [
        {
          badgeId: "first-reading",
          awardedAt: new Date("2026-11-01T00:00:00Z"),
        },
      ],
      facts,
    );

    expect(
      Object.fromEntries(
        entries.map((e) => [e.id, [e.remaining, e.progressLine]]),
      ),
    ).toEqual({
      "readings-17": ["再 2 段", "讀過 15 段，再 2 段就蓋到了"],
      "gosho-3": ["再 2 篇", "讀完 1 篇，再 2 篇就蓋到了"],
      "routes-5": ["再 1 條路線", "走完 4 條路線，再 1 條路線就蓋到了"],
      "notes-10": ["再 7 則", "寫了 3 則筆記，再 7 則就蓋到了"],
      "gongyo-30": ["再 10 天", "勤行 20 天，再 10 天就蓋到了"],
      "goal-30": ["再 25 天", "寫下挑戰 5 天，再 25 天就蓋到了"],
      "rings-full": [null, null],
      "first-reading": [null, null],
    });
  });

  it("builds entries with dates, repeat counts and the next reading", () => {
    const facts = factsWith({
      gosho: new Map([
        ["kaimoku", goshoFacts(["k-1", "k-2", "k-3"], 2)],
        ["senji", goshoFacts(["s-1", "s-2", "s-3"], 1)],
      ]),
      days: daysEndingOn("2027-01-30", 12, () => ({
        gongyo: true,
        goal: true,
        xueCount: 1,
      })),
    });
    const entries = buildBadgeEntries(
      [
        definition(
          "rings-full",
          { type: "ringsFullDays", count: 1 },
          { title: "三圈全滿", position: 0 },
        ),
        definition(
          "long-kaimoku",
          { type: "goshoSet", goshoIds: ["kaimoku"] },
          { title: "開目抄", position: 1 },
        ),
        definition(
          "long-senji",
          { type: "goshoSet", goshoIds: ["senji"] },
          {
            title: "撰時抄",
            description: "讀完〈撰時抄〉全部 {total} 段",
            position: 2,
          },
        ),
        definition("broken", { type: "unknown" }, { position: 3 }),
        definition(
          "first-reading",
          { type: "readings", count: 1 },
          { title: "第一步", position: 4 },
        ),
      ],
      [
        { badgeId: "rings-full", awardedAt: new Date("2026-11-17T16:30:00Z") },
        {
          badgeId: "long-kaimoku",
          awardedAt: new Date("2026-12-15T04:00:00Z"),
        },
      ],
      facts,
    );

    expect(ids(entries)).toEqual([
      "rings-full",
      "long-kaimoku",
      "long-senji",
      "first-reading",
    ]);
    const [ringsFull, kaimoku, senji, firstReading] = entries;
    expect(ringsFull).toMatchObject({
      series: "practice",
      earnedOn: "2026.11.18",
      repeat: { count: 12, lastOn: "2027.01.30" },
    });
    expect(kaimoku).toMatchObject({
      earnedOn: "2026.12.15",
      progress: { done: 2, target: 3, unit: "段" },
      remaining: null,
      progressLine: null,
      nextReadingId: null,
    });
    expect(senji).toEqual({
      id: "long-senji",
      title: "撰時抄",
      description: "讀完〈撰時抄〉全部 3 段",
      position: 2,
      series: "long",
      face: { shape: "ticket", lines: ["撰時抄"], parts: 3 },
      earnedOn: null,
      progress: { done: 1, target: 3, unit: "段" },
      remaining: "再 2 段",
      progressLine: "讀過 1 段，再 2 段就蓋到了",
      repeat: null,
      nextReadingId: "s-2",
    });
    expect(firstReading).toMatchObject({
      series: "count",
      earnedOn: null,
      repeat: null,
      nextReadingId: null,
    });
  });
});

describe("stampTotals", () => {
  it("counts each earned badge once and each repeat day as a stamp", () => {
    const repeating = (id: string, count: number): BadgeEntry => ({
      ...entry({ id, earnedOn: "2026.11.17" }),
      repeat: { count, lastOn: "2026.12.19" },
    });
    expect(
      stampTotals([
        repeating("rings", 6),
        repeating("again", 3),
        entry({ id: "once", earnedOn: "2026.11.20" }),
        entry({ id: "open", done: 1, target: 3 }),
        { ...entry({ id: "open-repeat" }), repeat: { count: 0, lastOn: null } },
      ]),
    ).toEqual({ kinds: 3, stamps: 10 });
  });

  it("counts an earned repeating badge at least once", () => {
    expect(
      stampTotals([
        {
          ...entry({ id: "rings", earnedOn: "2026.11.17" }),
          repeat: { count: 0, lastOn: null },
        },
      ]),
    ).toEqual({ kinds: 1, stamps: 1 });
  });

  it("is zero before any badge", () => {
    expect(stampTotals([entry({ id: "open" })])).toEqual({
      kinds: 0,
      stamps: 0,
    });
  });
});
