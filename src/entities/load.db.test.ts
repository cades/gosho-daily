import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { importContent, sampleContentV3 } from "~/gosho-db/content";
import type { ContentFile } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { loadEntity } from "./load";

let database: TestDatabase;
let client: PrismaClient;

const importSample = (change: (content: ContentFile) => void = () => {}) => {
  const content = sampleContentV3();
  change(content);
  return importContent(client, content, {
    allowUnapproved: true,
    force: true,
  });
};

const EXILE = { kind: "event", name: "佐渡流罪" } as const;

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await importSample();
});

test("returns null when no page has that kind and name", async () => {
  expect(await loadEntity(client, { kind: "person", name: "無名" })).toBeNull();
  expect(
    await loadEntity(client, { kind: "place", name: "南條時光" }),
  ).toBeNull();
});

test("a person has the gosho addressed to them, mentions and a home", async () => {
  const view = await loadEntity(client, { kind: "person", name: "南條時光" });
  expect(view).toMatchObject({
    line: "測試的一句身分",
    aliases: ["測試別稱"],
    underReview: true,
    happened: null,
    exile: { from: "1271-10-10", to: "1274-03-13" },
    homes: [{ place: "上野", period: "", source: "〔詞典：南條時光〕" }],
    related: [{ kind: "place", name: "上野" }],
  });
  expect(view!.works.map(({ goshoId }) => goshoId)).toEqual(["901"]);
  expect(view!.works[0]!.recipient).toBe("");
  expect(view!.mentions.map(({ goshoId }) => goshoId)).toEqual(["902"]);
  expect(view!.mapPlaces).toEqual([
    { name: "上野", lonLat: [138.58, 35.29], scale: "point" },
  ]);
});

test("a place has the stays and the people who lived there", async () => {
  const stayed = await loadEntity(client, { kind: "place", name: "一谷" });
  expect(stayed!.stays).toEqual([
    { text: "1272 年 4 月～1274 年 3 月", source: "〔詞典：一谷〕" },
  ]);
  expect(stayed!.residents).toEqual([]);

  const lived = await loadEntity(client, { kind: "place", name: "上野" });
  expect(lived!.stays).toEqual([]);
  expect(lived!.residents).toMatchObject([
    { name: "南條時光", line: "測試的一句身分" },
  ]);
});

test("an event shows the gosho that mention it and the people on its card", async () => {
  const view = await loadEntity(client, EXILE);
  expect(view!.works.map(({ goshoId }) => goshoId)).toEqual(["901"]);
  expect(view!.mentions).toEqual([]);
  expect(view!.blocks.map(({ type }) => type)).toEqual(["crowd", "tree"]);
  expect(view!.blockSources).toEqual(["〔詞典：測試詞條甲〕"]);
  expect(view!.entities.map(({ name }) => name)).toEqual(["南條時光"]);
  expect(view!.underReview).toBe(false);
  expect(view!.happened).toEqual({
    when: "1271 年 10 月 10 日～1274 年 3 月 13 日",
    place: null,
  });
});

test("a place beyond the largest map is neither drawn nor named beside the date", async () => {
  await importSample((content) => {
    content.places.push({
      name: "壹岐",
      aliases: [],
      coords: [129.7, 33.8],
      scale: "area",
      stays: [],
    });
    content.events[0]!.place = "壹岐";
  });
  const view = await loadEntity(client, EXILE);
  expect(view!.mapPlaces).toEqual([]);
  expect(view!.happened!.place).toBeNull();
});

test("an event on the map is named beside the date", async () => {
  await importSample((content) => {
    content.events[0]!.place = "一谷";
  });
  const view = await loadEntity(client, EXILE);
  expect(view!.happened!.place).toBe("一谷");
  expect(view!.mapPlaces.map(({ name }) => name)).toEqual(["一谷"]);
});

test("the dictionary covers the page itself and the people its card opens", async () => {
  const page = await loadEntity(client, EXILE);
  expect(Object.keys(page!.dictionary)).toEqual(
    expect.arrayContaining(["測試詞條甲", "測試詞條乙"]),
  );
});

test("lists leave out gosho that are no longer published", async () => {
  await client.gosho.update({
    where: { id: "901" },
    data: { retiredAt: new Date() },
  });
  const view = await loadEntity(client, { kind: "person", name: "南條時光" });
  expect(view!.works).toEqual([]);
  expect(view!.goshoIndex.map(({ id }) => id)).toEqual(["902"]);
});
