import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import { importContent } from "../content/import";
import { sampleContent } from "../content/sample";
import { startTestDatabase, truncateAll } from "../testing";
import type { TestDatabase } from "../testing";
import type { BadgeFile } from "./format";
import { BadgeReferenceError, importBadges } from "./import";
import { sampleBadges } from "./sample";

const file = sampleBadges();

const tenNotes = file.badges.find((badge) => badge.id === "ten-notes")!;
const withoutTenNotes: BadgeFile = {
  ...file,
  badges: file.badges.filter((badge) => badge !== tenNotes),
};

let db: TestDatabase;

beforeAll(async () => {
  db = await startTestDatabase();
});

afterAll(async () => {
  await db.stop();
});

beforeEach(async () => {
  await truncateAll(db.client);
  await importContent(db.client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
});

test("import creates badges with positions from array order", async () => {
  const client = db.client;
  expect(await importBadges(client, file)).toEqual({ upserted: 8, retired: 0 });
  const rows = await client.badgeDefinition.findMany({
    orderBy: { position: "asc" },
  });
  expect(rows.map((r) => [r.id, r.position])).toEqual(
    file.badges.map((b, i) => [b.id, i]),
  );
  expect(rows.every((r) => r.retiredAt === null)).toBe(true);
});

test("re-import keeps awards of a removed badge", async () => {
  const client = db.client;
  await importBadges(client, file);
  await client.badgeAward.create({
    data: { memberId: "m1", badgeId: "ten-notes" },
  });
  const s = await importBadges(client, withoutTenNotes);
  expect(s.retired).toBe(1);
  expect(await client.badgeAward.count()).toBe(1);
  const retired = await client.badgeDefinition.findUniqueOrThrow({
    where: { id: "ten-notes" },
  });
  expect(retired.retiredAt).not.toBeNull();
});

test("an already retired badge is not re-stamped or re-counted", async () => {
  const client = db.client;
  await importBadges(client, file);
  await importBadges(client, withoutTenNotes);
  const first = await client.badgeDefinition.findUniqueOrThrow({
    where: { id: "ten-notes" },
  });
  const s = await importBadges(client, withoutTenNotes);
  expect(s.retired).toBe(0);
  const second = await client.badgeDefinition.findUniqueOrThrow({
    where: { id: "ten-notes" },
  });
  expect(second.retiredAt).toEqual(first.retiredAt);
});

test("a retired badge that returns to the file is revived and reordered", async () => {
  const client = db.client;
  await importBadges(client, withoutTenNotes);
  await importBadges(client, {
    ...file,
    badges: [tenNotes, ...withoutTenNotes.badges],
  });
  const row = await client.badgeDefinition.findUniqueOrThrow({
    where: { id: "ten-notes" },
  });
  expect(row.retiredAt).toBeNull();
  expect(row.position).toBe(0);
});

test("refuses badges that point at a missing gosho, route, route set or volume", async () => {
  const client = db.client;
  const dangling: BadgeFile = {
    schemaVersion: 1,
    badges: [
      ...file.badges,
      {
        id: "long-999",
        title: "不存在的篇",
        description: "",
        criteria: { type: "goshoSet", goshoIds: ["901", "999"] },
      },
      {
        id: "route-nope",
        title: "不存在的路線",
        description: "",
        criteria: { type: "route", routeId: "nope" },
      },
      {
        id: "period-nope",
        title: "不存在的時期",
        description: "",
        criteria: { type: "routeSet", routeIds: ["sample", "gone"] },
      },
      {
        id: "volume-seven",
        title: "不存在的冊",
        description: "",
        criteria: { type: "volume", volume: 7 },
      },
    ],
  };
  const error = await importBadges(client, dangling).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(BadgeReferenceError);
  const { issues } = error as BadgeReferenceError;
  expect(issues).toHaveLength(4);
  expect(issues[0]).toContain("999");
  expect(issues[1]).toContain("nope");
  expect(issues[2]).toContain('route "gone"');
  expect(issues[3]).toContain("7");
  expect(await client.badgeDefinition.count()).toBe(0);
});
