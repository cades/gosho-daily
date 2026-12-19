import { awardBadges } from "~/badges/evaluate";
import type { AwardResult } from "~/badges/evaluate";
import { taipeiDate, taipeiDayRange, taipeiMonthRange } from "~/time/taipei";

import { type PrismaClient, inSequence } from "~/gosho-db";

import type { DayRings } from "./rings";

export class StaleDayError extends Error {
  constructor(day: string) {
    super(`${day} is no longer today`);
    this.name = "StaleDayError";
  }
}

function assertToday(day: string, now: Date) {
  if (day !== taipeiDate(now)) throw new StaleDayError(day);
}

export async function loadToday(
  client: PrismaClient,
  memberId: string,
  now: Date,
): Promise<{
  day: string;
  rings: DayRings;
  goal: string | null;
  readToday: { readingId: string; title: string }[];
}> {
  const day = taipeiDate(now);
  const { start, end } = taipeiDayRange(day);
  const [practice, completions] = await Promise.all([
    client.dailyPractice.findUnique({
      where: { memberId_day: { memberId, day } },
    }),
    client.completion.findMany({
      where: { memberId, completedAt: { gte: start, lt: end } },
      orderBy: { completedAt: "asc" },
      include: { reading: { include: { gosho: true } } },
    }),
  ]);
  const goal = practice?.goal ?? null;
  return {
    day,
    rings: {
      xin: practice?.gongyoAt != null,
      xing: goal !== null,
      xueCount: completions.length,
    },
    goal,
    readToday: completions.map((c) => ({
      readingId: c.readingId,
      title: c.reading.title ?? c.reading.gosho.title,
    })),
  };
}

async function recordPractice(
  client: PrismaClient,
  memberId: string,
  day: string,
  now: Date,
  change: { gongyoAt: Date | null } | { goal: string | null },
): Promise<AwardResult> {
  assertToday(day, now);
  return inSequence(client, async (tx) => {
    await tx.dailyPractice.upsert({
      where: { memberId_day: { memberId, day } },
      create: { memberId, day, ...change },
      update: change,
    });
    return awardBadges(tx, memberId, now);
  });
}

export async function setGongyo(
  client: PrismaClient,
  memberId: string,
  day: string,
  done: boolean,
  now: Date,
): Promise<AwardResult> {
  return recordPractice(client, memberId, day, now, {
    gongyoAt: done ? now : null,
  });
}

export async function saveGoal(
  client: PrismaClient,
  memberId: string,
  day: string,
  goal: string,
  now: Date,
): Promise<AwardResult> {
  return recordPractice(client, memberId, day, now, {
    goal: goal.trim() === "" ? null : goal,
  });
}

export async function loadMonthSummary(
  client: PrismaClient,
  memberId: string,
  now: Date,
): Promise<{ gongyoDays: number; goals: number; readings: number }> {
  const { firstDay, lastDay } = taipeiMonthRange(now);
  const days = { gte: firstDay, lte: lastDay };
  const [gongyoDays, goals, readings] = await Promise.all([
    client.dailyPractice.count({
      where: { memberId, day: days, gongyoAt: { not: null } },
    }),
    client.dailyPractice.count({
      where: { memberId, day: days, goal: { not: null } },
    }),
    client.completion.count({
      where: {
        memberId,
        completedAt: {
          gte: taipeiDayRange(firstDay).start,
          lt: taipeiDayRange(lastDay).end,
        },
      },
    }),
  ]);
  return { gongyoDays, goals, readings };
}

export async function listGoals(
  client: PrismaClient,
  memberId: string,
): Promise<{ day: string; goal: string }[]> {
  const rows = await client.dailyPractice.findMany({
    where: { memberId, goal: { not: null } },
    orderBy: { day: "desc" },
    select: { day: true, goal: true },
  });
  return rows.map((r) => ({ day: r.day, goal: r.goal! }));
}
