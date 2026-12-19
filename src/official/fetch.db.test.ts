import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { pickNextReading } from "~/schedule/pickNext";
import { loadPickHistory, loadRoutesForPick } from "~/schedule/deliver";

import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { fetchStep, readFetchState } from "./fetch";
import { NOT_FOUND, fakeGoshoPage } from "./fixtures/page";
import { goshoPageUrl } from "./sgilibrary";

let database: TestDatabase;
beforeAll(async () => {
  database = await startTestDatabase();
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(database.client);
});

const now = new Date("2026-12-19T08:00:00Z");
const noWait = { sleep: async () => {} };

// Volume 1: a blank page 1, one gosho on pages 2–3, another on page 4.
// Volume 2 ends at once. 別冊 has one page. Every other volume is empty.
function fakeSite(): Map<string, string> {
  const page = (volume: string, n: number, over: Partial<Parameters<typeof fakeGoshoPage>[0]>) =>
    [
      goshoPageUrl({ volume, page: n }),
      fakeGoshoPage({
        volume,
        page: n,
        number: "001",
        title: "測試篇甲",
        date: "文永9年3月20日",
        age: "51歲",
        recipient: "測試收信人",
        first: 2,
        last: 3,
        classical: ["文言一", "　　文言二"],
        vernacular: ["白話一", "　　白話二"],
        next: n + 1,
        ...over,
      }),
    ] as const;
  return new Map([
    page("1", 1, { title: "", number: null, first: 1, last: 1, classical: [], vernacular: [] }),
    page("1", 2, {}),
    page("1", 3, { classical: ["文言三"], vernacular: ["白話三", "多一行"] }),
    page("1", 4, { number: "002", title: "測試篇乙", first: 4, last: 4, next: null }),
    page("別冊", 1, { number: "454", title: "測試篇丙", first: 1, last: 1, next: null }),
  ]);
}

function fetcher(site: Map<string, string>, seen: string[] = []) {
  return async (url: string) => {
    seen.push(url);
    return site.get(url) ?? NOT_FOUND;
  };
}

async function fetchAll(site: Map<string, string>, seen: string[] = []) {
  for (let i = 0; i < 20; i++) {
    const result = await fetchStep(database.client, fetcher(site, seen), now, noWait);
    if (result.action === "done") return;
  }
  throw new Error("did not finish");
}

test("fetches the whole book page by page into the database", async () => {
  await fetchAll(fakeSite());
  const { client } = database;

  expect(await client.gosho.findMany({ orderBy: { id: "asc" }, select: { id: true, title: true, volume: true, firstPage: true, lastPage: true, writtenSortDate: true, recipient: true } })).toEqual([
    { id: "001", title: "測試篇甲", volume: 1, firstPage: 2, lastPage: 3, writtenSortDate: "1272-03-20", recipient: "測試收信人" },
    { id: "002", title: "測試篇乙", volume: 1, firstPage: 4, lastPage: 4, writtenSortDate: "1272-03-20", recipient: "測試收信人" },
    { id: "454", title: "測試篇丙", volume: 7, firstPage: 1, lastPage: 1, writtenSortDate: "1272-03-20", recipient: "測試收信人" },
  ]);

  // Page 3's lines do not pair up, so it stays one paragraph.
  expect(
    await client.paragraph.findMany({ where: { goshoId: "001" }, orderBy: { order: "asc" }, select: { id: true, order: true, classical: true, vernacular: true } }),
  ).toEqual([
    { id: "1-2-1", order: 1, classical: "文言一", vernacular: "白話一" },
    { id: "1-2-2", order: 2, classical: "　　文言二", vernacular: "　　白話二" },
    { id: "1-3-1", order: 3, classical: "文言三", vernacular: "白話三\n多一行" },
  ]);

  expect(
    await client.reading.findMany({ where: { goshoId: "001" }, orderBy: { seq: "asc" }, select: { id: true, seq: true, paragraphIds: true } }),
  ).toEqual([
    { id: "001@1-2-1", seq: 1, paragraphIds: ["1-2-1", "1-2-2"] },
    { id: "001@1-3-1", seq: 2, paragraphIds: ["1-3-1"] },
  ]);

  expect(
    await client.routeItem.findMany({ orderBy: [{ routeId: "asc" }, { position: "asc" }], select: { routeId: true, readingId: true } }),
  ).toEqual([
    { routeId: "volume-1", readingId: "001@1-2-1" },
    { routeId: "volume-1", readingId: "001@1-3-1" },
    { routeId: "volume-1", readingId: "002@1-4-1" },
    { routeId: "volume-7", readingId: "454@7-1-1" },
  ]);

  const badges = await client.badgeDefinition.findMany({ select: { id: true } });
  expect(badges.map((b) => b.id)).toEqual(expect.arrayContaining(["volume-1", "volume-7", "first-reading"]));
  expect((await readFetchState(client)).status).toBe("done");
});

test("the fetched book can be read: the scheduler finds the first reading", async () => {
  await fetchAll(fakeSite());
  const pick = pickNextReading({
    routes: await loadRoutesForPick(database.client),
    currentRouteId: "volume-1",
    ...(await loadPickHistory(database.client, "owner")),
  });
  expect(pick).toMatchObject({ routeId: "volume-1", readingId: "001@1-2-1" });
});

test("fetches at most a few pages a run, one request at a time, and goes on where it stopped", async () => {
  const seen: string[] = [];
  const first = await fetchStep(database.client, fetcher(fakeSite(), seen), now, { ...noWait, pagesPerRun: 2 });
  expect(first).toMatchObject({ action: "fetched", pages: 2 });
  expect(seen).toEqual([goshoPageUrl({ volume: "1", page: 1 }), goshoPageUrl({ volume: "1", page: 2 })]);
  await fetchStep(database.client, fetcher(fakeSite(), seen), now, { ...noWait, pagesPerRun: 1 });
  expect(seen.at(-1)).toBe(goshoPageUrl({ volume: "1", page: 3 }));
});

test("a failed request waits before trying the same page again", async () => {
  const failing = async () => {
    throw new Error("HTTP 503");
  };
  expect(await fetchStep(database.client, failing, now, noWait)).toMatchObject({ action: "failed" });
  const soon = new Date(now.getTime() + 60_000);
  expect(await fetchStep(database.client, fetcher(fakeSite()), soon, noWait)).toMatchObject({ action: "waiting" });
  const later = new Date(now.getTime() + 11 * 60_000);
  expect(await fetchStep(database.client, fetcher(fakeSite()), later, { ...noWait, pagesPerRun: 1 })).toMatchObject({ action: "fetched", pages: 1 });
});

test("fetching a page again changes nothing", async () => {
  await fetchAll(fakeSite());
  const before = await database.client.paragraph.count();
  await database.client.setting.delete({ where: { key: "officialFetch" } });
  await fetchAll(fakeSite());
  expect(await database.client.paragraph.count()).toBe(before);
  expect(await database.client.reading.count()).toBe(4);
});
