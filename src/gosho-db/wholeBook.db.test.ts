import { afterAll, beforeAll, expect, test } from "vitest";
import { loadBadgeFacts } from "~/badges/facts";
import { loadEntity } from "~/entities/load";
import { loadTimeline } from "~/progress/loadTimeline";
import { loadReading } from "~/reading/load";
import { loadRoutesForPick } from "~/schedule/deliver";
import { runTick } from "~/schedule/tick";
import { loadRouteChoices } from "~/subscription/loadRouteChoices";

import { createGoshoClient } from "./index";
import { startTestDatabase } from "./testing";
import type { TestDatabase } from "./testing";

// The real book has over 450 gosho and can have about 100 routes. D1 allows
// 100 parameters in one query, so these loaders must work past that.
const SIZE = 120;
const numbers = Array.from({ length: SIZE }, (_, i) => i + 1);
const pad = (n: number) => String(n).padStart(3, "0");
const goshoId = (n: number) => `g${pad(n)}`;
const paragraphId = (n: number, order: number) => `${goshoId(n)}-p${pad(order)}`;
const readingId = (n: number, seq: number) => `${goshoId(n)}@${seq}`;
const headword = (n: number) => `詞${pad(n)}`;

let database: TestDatabase;

beforeAll(async () => {
  database = await startTestDatabase();
  const { client } = database;
  await client.gosho.createMany({
    data: numbers.map((n) => ({
      id: goshoId(n),
      title: `測試篇${pad(n)}`,
      volume: 1,
      firstPage: n,
      lastPage: n,
      writtenText: "",
      writtenPrecision: "unknown",
      writtenLeapMonth: false,
      age: "",
      recipient: "",
      summary: "",
      background: "",
      outline: [],
      terms:
        n === 1
          ? numbers.map((t) => ({ headword: headword(t), occurrences: [] }))
          : [],
      sutraQuotes: [],
      links: [],
      status: "APPROVED" as const,
    })),
  });
  // Stored last paragraph first, so that only sorting puts them in order.
  const paragraphs = [
    ...numbers.map((order) => ({ n: 1, order })),
    ...numbers.slice(1).map((n) => ({ n, order: 1 })),
  ].reverse();
  await client.paragraph.createMany({
    data: paragraphs.map(({ n, order }) => ({
      id: paragraphId(n, order),
      goshoId: goshoId(n),
      order,
      volume: 1,
      page: n,
      pages: [n],
      classical: "假字",
      vernacular: "假字",
    })),
  });
  // Two readings each, the second stored first.
  await client.reading.createMany({
    data: numbers.flatMap((n) =>
      [2, 1].map((seq) => {
        const ids =
          n === 1 && seq === 1 ? numbers.map((o) => paragraphId(1, o)) : [paragraphId(n, 1)];
        return {
          id: readingId(n, seq),
          goshoId: goshoId(n),
          seq,
          firstParagraphId: ids[0]!,
          lastParagraphId: ids.at(-1)!,
          paragraphIds: ids,
          pageCount: 1,
        };
      }),
    ),
  });
  await client.route.createMany({
    data: numbers.map((n) => ({
      id: `route-${pad(n)}`,
      title: `路線${n}`,
      description: "",
      position: n,
    })),
  });
  await client.routeItem.createMany({
    data: numbers.flatMap((n) =>
      [2, 1].map((seq) => ({
        routeId: `route-${pad(n)}`,
        position: seq,
        readingId: readingId(n, seq),
      })),
    ),
  });
  await client.dictionaryEntry.createMany({
    data: numbers.map((n) => ({
      headword: headword(n),
      entryHeadword: headword(n),
      body: "假字",
      url: "https://example.com",
    })),
  });
  await client.entityPage.create({
    data: { kind: "person", name: "測試人物", received: numbers.map(goshoId) },
  });
});
afterAll(async () => {
  await database.stop();
});

/** A client on the same database that notes each SQL query it sends. */
function recordingClient() {
  const queries: string[] = [];
  const d1 = new Proxy(database.d1, {
    get(target, key) {
      if (key === "prepare")
        return (sql: string) => {
          queries.push(sql);
          return target.prepare(sql);
        };
      const value = Reflect.get(target, key) as unknown;
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  return { client: createGoshoClient(d1), queries };
}

// Cloudflare's free plan allows 50 D1 queries in one request, and finishing a
// reading works out the badge facts more than once.
test("badge facts take few queries however many readings there are", async () => {
  const { client, queries } = recordingClient();
  const facts = await loadBadgeFacts(client, "m1");
  expect(facts.routes.size).toBe(SIZE);
  expect(facts.routes.get("route-120")!.total).toBe(2);
  expect(queries.length).toBeLessThanOrEqual(8);
});

// The tick runs every minute, and the free plan counts the rows it reads.
test("a tick with nobody due does not read the routes", async () => {
  const { client, queries } = recordingClient();
  const dispatch = async () => ({ sent: 0, failed: 0, skipped: 0 });
  expect(await runTick({ client, now: new Date(), dispatch })).toMatchObject({ locked: true });
  expect(queries.filter((sql) => sql.includes("RouteItem"))).toEqual([]);
});

test("every route keeps its readings in order", async () => {
  const routes = await loadRoutesForPick(database.client);
  expect(routes).toHaveLength(SIZE);
  expect(routes.find((route) => route.id === "route-120")!.items).toEqual([
    { readingId: "g120@1", paragraphIds: ["g120-p001"], retired: false },
    { readingId: "g120@2", paragraphIds: ["g120-p001"], retired: false },
  ]);
});

test("every route can be chosen", async () => {
  const choices = await loadRouteChoices(database.client, "m1");
  expect(choices.map((choice) => choice.id)).toEqual(
    numbers.map((n) => `route-${pad(n)}`),
  );
  expect(choices.every((choice) => choice.total > 0)).toBe(true);
});

test("the timeline has every gosho with its readings in order", async () => {
  const { goshos } = await loadTimeline(database.client, "m1");
  expect(goshos).toHaveLength(SIZE);
  expect(
    goshos.find((gosho) => gosho.id === "g120")!.readings.map(({ id }) => id),
  ).toEqual(["g120@1", "g120@2"]);
});

test("a reading opens with over 100 paragraphs and headwords", async () => {
  const view = await loadReading(database.client, "g001@1", "m1");
  expect(view!.paragraphs.map(({ id }) => id)).toEqual(
    numbers.map((order) => paragraphId(1, order)),
  );
  expect(Object.keys(view!.dictionary)).toHaveLength(SIZE);
  expect(view!.goshoIndex).toHaveLength(SIZE);
});

test("an entity page lists every gosho it is linked to", async () => {
  const view = await loadEntity(database.client, { kind: "person", name: "測試人物" });
  expect(view!.works).toHaveLength(SIZE);
  expect(view!.goshoIndex).toHaveLength(SIZE);
});
