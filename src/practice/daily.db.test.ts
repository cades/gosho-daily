import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "vitest";

import { loadMemberRecords } from "~/badges/facts";
import type { PrismaClient } from "~/gosho-db";
import { importBadges } from "~/gosho-db/badges";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import {
  StaleDayError,
  listGoals,
  loadToday,
  monthSummary,
  saveGoal,
  setGongyo,
} from "./daily";

let database: TestDatabase;
let client: PrismaClient;

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
});

const complete = (readingId: string, completedAt: string, memberId = "m1") =>
  client.completion.create({
    data: {
      memberId,
      readingId,
      paragraphIds: [],
      completedAt: new Date(completedAt),
    },
  });

test("counts a reading finished at 23:59:59 Taipei on that day and one at 00:00 on the next", async () => {
  await complete("901@9-1-1", "2026-11-17T15:59:59Z");
  await complete("902@9-2-1", "2026-11-17T16:00:00Z");

  const lastSecond = await loadToday(
    client,
    "m1",
    new Date("2026-11-17T15:59:59Z"),
  );
  expect(lastSecond.day).toBe("2026-11-17");
  expect(lastSecond.rings.xueCount).toBe(1);

  const nextDay = await loadToday(
    client,
    "m1",
    new Date("2026-11-17T16:00:01Z"),
  );
  expect(nextDay.day).toBe("2026-11-18");
  expect(nextDay.rings.xueCount).toBe(1);
  expect(nextDay.readToday.map((r) => r.readingId)).toEqual(["902@9-2-1"]);
});

test("does not count a reading first finished on an earlier day", async () => {
  await complete("901@9-1-1", "2026-11-16T05:00:00Z");
  const today = await loadToday(client, "m1", new Date("2026-11-17T05:00:00Z"));
  expect(today.rings.xueCount).toBe(0);
  expect(today.readToday).toEqual([]);
});

test("lists today's readings in completion order with their titles", async () => {
  await complete("902@9-3-1", "2026-11-17T06:00:00Z");
  await complete("901@9-1-1", "2026-11-17T02:00:00Z");
  const today = await loadToday(client, "m1", new Date("2026-11-17T08:00:00Z"));
  expect(today.readToday.map((r) => r.readingId)).toEqual([
    "901@9-1-1",
    "902@9-3-1",
  ]);
  const titles = today.readToday.map((r) => r.title);
  expect(titles.every((t) => t.length > 0)).toBe(true);
});

test("ignores other members' readings", async () => {
  await complete("901@9-1-1", "2026-11-17T02:00:00Z", "m2");
  const today = await loadToday(client, "m1", new Date("2026-11-17T08:00:00Z"));
  expect(today.rings.xueCount).toBe(0);
});

const now = new Date("2026-11-17T04:00:00Z");

test("toggles gongyo on and off", async () => {
  await setGongyo(client, "m1", "2026-11-17", true, now);
  expect((await loadToday(client, "m1", now)).rings.xin).toBe(true);
  await setGongyo(client, "m1", "2026-11-17", false, now);
  expect((await loadToday(client, "m1", now)).rings.xin).toBe(false);
});

test("treats a blank goal as no goal", async () => {
  await saveGoal(client, "m1", "2026-11-17", "  \n ", now);
  const today = await loadToday(client, "m1", now);
  expect(today.rings.xing).toBe(false);
  expect(today.goal).toBeNull();
});

test("keeps line breaks inside a goal", async () => {
  await saveGoal(client, "m1", "2026-11-17", "a\nb", now);
  const today = await loadToday(client, "m1", now);
  expect(today.goal).toBe("a\nb");
  expect(today.rings.xing).toBe(true);
});

test("refuses to write to a day that is no longer today", async () => {
  await expect(
    setGongyo(client, "m1", "2026-11-16", true, now),
  ).rejects.toBeInstanceOf(StaleDayError);
  await expect(
    saveGoal(client, "m1", "2026-11-16", "x", now),
  ).rejects.toBeInstanceOf(StaleDayError);
  expect(await client.dailyPractice.count()).toBe(0);
});

test("summarises only what was done this month", async () => {
  await setGongyo(
    client,
    "m1",
    "2026-11-03",
    true,
    new Date("2026-11-03T01:00:00Z"),
  );
  await setGongyo(client, "m1", "2026-11-17", true, now);
  await setGongyo(
    client,
    "m1",
    "2026-10-31",
    true,
    new Date("2026-10-31T01:00:00Z"),
  );
  await saveGoal(client, "m1", "2026-11-17", "g", now);
  await complete("901@9-1-1", "2026-10-31T16:00:00Z");
  await complete("902@9-2-1", "2026-11-10T02:00:00Z");
  await complete("902@9-3-1", "2026-11-30T15:59:59Z");
  await complete("901@9-1-1", "2026-11-30T16:00:00Z", "m2");

  expect(monthSummary(await loadMemberRecords(client, "m1"), now)).toEqual({
    gongyoDays: 2,
    goals: 1,
    readings: 3,
  });
});

test("lists goals newest first and skips empty days", async () => {
  await saveGoal(client, "m1", "2026-11-17", "late", now);
  await client.dailyPractice.create({
    data: { memberId: "m1", day: "2026-11-10", goal: "early" },
  });
  await client.dailyPractice.create({
    data: { memberId: "m1", day: "2026-11-12", goal: null, gongyoAt: now },
  });
  expect(await listGoals(client, "m1")).toEqual([
    { day: "2026-11-17", goal: "late" },
    { day: "2026-11-10", goal: "early" },
  ]);
});

describe("practice badges", () => {
  const today = "2026-11-17";
  const ids = (badges: { id: string }[]) => badges.map((b) => b.id);

  beforeEach(async () => {
    await importBadges(client, {
      schemaVersion: 1,
      badges: [
        {
          id: "gongyo-1",
          title: "勤行 1 天",
          description: "早晨勤行 1 天",
          criteria: { type: "gongyoDays", count: 1 },
        },
        {
          id: "rings-full",
          title: "三圈全滿",
          description: "一天裡信・行・學三圈都滿",
          criteria: { type: "ringsFullDays", count: 1 },
        },
      ],
    });
  });

  test("stamps a practice badge in the same transaction as the tick", async () => {
    const { newBadges, badgeEventId } = await setGongyo(
      client,
      "m1",
      today,
      true,
      now,
    );
    expect(ids(newBadges)).toEqual(["gongyo-1"]);
    expect(newBadges[0]!.awardedAt).toEqual(now);
    const events = await client.notificationEvent.findMany({
      where: { type: "BADGE" },
    });
    expect(events.map((e) => e.id)).toEqual([badgeEventId]);
  });

  test("stamps three full rings when the goal completes the day", async () => {
    await setGongyo(client, "m1", today, true, now);
    await complete("901@9-1-1", "2026-11-17T02:00:00Z");
    const { newBadges } = await saveGoal(client, "m1", today, "x", now);
    expect(ids(newBadges)).toEqual(["rings-full"]);
  });

  test("stamps nothing on a stale day", async () => {
    await expect(
      setGongyo(client, "m1", "2026-11-16", true, now),
    ).rejects.toBeInstanceOf(StaleDayError);
    expect(await client.badgeAward.count()).toBe(0);
    expect(await client.notificationEvent.count()).toBe(0);
    expect(await client.dailyPractice.count()).toBe(0);
  });

  test("keeps the badge after gongyo is unticked", async () => {
    await setGongyo(client, "m1", today, true, now);
    await setGongyo(client, "m1", today, false, now);
    expect(
      await client.badgeAward.findUnique({
        where: { memberId_badgeId: { memberId: "m1", badgeId: "gongyo-1" } },
      }),
    ).not.toBeNull();
    expect((await loadToday(client, "m1", now)).rings.xin).toBe(false);
  });
});
