import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import { startTestDatabase, truncateAll } from "../testing";
import type { TestDatabase } from "../testing";
import { ImportRefusedError, importContent } from "./import";
import {
  sampleContent,
  sampleContentRecut,
  sampleContentSplitFigures,
  sampleContentV2,
  sampleContentV3,
} from "./sample";

let db: TestDatabase;

beforeAll(async () => {
  db = await startTestDatabase();
});

afterAll(async () => {
  await db.stop();
});

beforeEach(async () => {
  await truncateAll(db.client);
});

const opts = { allowUnapproved: true, force: false };

test("first import creates everything and records a release", async () => {
  const client = db.client;
  const s = await importContent(client, sampleContent(), opts);
  expect(s.gosho.upserted).toBe(2);
  expect(await client.reading.count()).toBe(3);
  expect(
    (await client.reading.findUniqueOrThrow({ where: { id: "902@9-3-1" } }))
      .paragraphIds,
  ).toEqual(["9-3-1", "9-3-2"]);
  expect(await client.contentRelease.count()).toBe(1);
  const release = await client.contentRelease.findFirstOrThrow();
  expect(release.counts).not.toHaveProperty("releaseId");
  expect(release.generatedAt.toISOString()).toBe("2026-11-20T00:00:00.000Z");
});

test("an older or same file is refused unless forced", async () => {
  const client = db.client;
  await importContent(client, sampleContent(), opts);
  await expect(
    importContent(client, sampleContent(), opts),
  ).rejects.toMatchObject({ issues: [{ code: "STALE_FILE" }] });
  await expect(
    importContent(client, sampleContent(), { ...opts, force: true }),
  ).resolves.toBeTruthy();
});

test("validation issues stop the import before anything is written", async () => {
  const client = db.client;
  await expect(
    importContent(client, sampleContent(), {
      allowUnapproved: false,
      force: false,
    }),
  ).rejects.toBeInstanceOf(ImportRefusedError);
  expect(await client.gosho.count()).toBe(0);
});

test("each gosho keeps its review status", async () => {
  const client = db.client;
  await importContent(client, sampleContent(), opts);
  const statuses = await client.gosho.findMany({
    select: { id: true, status: true },
    orderBy: { id: "asc" },
  });
  expect(statuses).toEqual([
    { id: "901", status: "APPROVED" },
    { id: "902", status: "REVIEW" },
  ]);
});

test("a review import is recorded on its release", async () => {
  const client = db.client;
  const content = sampleContent();
  content.gosho[1]!.summary = "測試概要，見〔9:2〕。";
  await importContent(client, content, {
    allowUnapproved: false,
    includeReview: true,
    force: false,
  });
  const release = await client.contentRelease.findFirstOrThrow();
  expect(release).toMatchObject({
    allowUnapproved: false,
    includeReview: true,
  });
});

test("re-cut readings: the dropped reading is retired, user records stay", async () => {
  const client = db.client;
  await importContent(client, sampleContent(), opts);
  await client.completion.create({
    data: {
      memberId: "m1",
      readingId: "902@9-3-1",
      paragraphIds: ["9-3-1", "9-3-2"],
    },
  });
  const s = await importContent(client, sampleContentRecut(), opts);
  expect(s.readings.retired).toBe(1);
  expect(
    (await client.reading.findUniqueOrThrow({ where: { id: "902@9-3-1" } }))
      .retiredAt,
  ).not.toBeNull();
  expect(
    (await client.reading.findUniqueOrThrow({ where: { id: "902@9-2-1" } }))
      .paragraphIds,
  ).toEqual(["9-2-1", "9-2-2", "9-3-1", "9-3-2"]);
  expect(await client.completion.count()).toBe(1);
});

test("already-retired rows are not re-stamped or re-counted", async () => {
  const client = db.client;
  await importContent(client, sampleContent(), opts);
  await importContent(client, sampleContentRecut(), opts);
  const stamp = (
    await client.reading.findUniqueOrThrow({ where: { id: "902@9-3-1" } })
  ).retiredAt;
  const again = await importContent(client, sampleContentRecut(), {
    ...opts,
    force: true,
    now: new Date("2030-01-01T00:00:00Z"),
  });
  expect(again.readings.retired).toBe(0);
  expect(again.routes.retired).toBe(0);
  expect(
    (await client.reading.findUniqueOrThrow({ where: { id: "902@9-3-1" } }))
      .retiredAt,
  ).toEqual(stamp);
});

test("a reading that comes back is revived", async () => {
  const client = db.client;
  await importContent(client, sampleContent(), opts);
  await importContent(client, sampleContentRecut(), opts);
  const s = await importContent(client, sampleContent(), {
    ...opts,
    force: true,
  });
  expect(s.readings.revived).toBe(1);
  expect(s.readings.retired).toBe(0);
  expect(
    (await client.reading.findUniqueOrThrow({ where: { id: "902@9-3-1" } }))
      .retiredAt,
  ).toBeNull();
  expect(
    (await client.route.findUniqueOrThrow({ where: { id: "sample-2" } }))
      .retiredAt,
  ).toBeNull();
});

test("routes missing from the file are retired, paragraphs are kept", async () => {
  const client = db.client;
  await importContent(client, sampleContent(), opts);
  const paragraphs = await client.paragraph.count();
  const s = await importContent(client, sampleContentRecut(), opts);
  expect(s.routes.retired).toBe(1);
  expect(
    (await client.route.findUniqueOrThrow({ where: { id: "sample-2" } }))
      .retiredAt,
  ).not.toBeNull();
  expect(await client.paragraph.count()).toBe(paragraphs);
});

test("dictionary rows are replaced as a whole", async () => {
  const client = db.client;
  const first = sampleContent();
  await importContent(client, first, opts);
  const before = await client.dictionaryEntry.count();
  expect(before).toBe(first.dictionary.length);
  const second = sampleContentRecut();
  second.dictionary = second.dictionary.slice(1);
  await importContent(client, second, opts);
  expect(await client.dictionaryEntry.count()).toBe(before - 1);
});

test("changed paragraph text is updated in place", async () => {
  const client = db.client;
  await importContent(client, sampleContent(), opts);
  const recut = sampleContentRecut();
  recut.paragraphs[0]!.vernacular += "更新後";
  await importContent(client, recut, opts);
  expect(
    (
      await client.paragraph.findUniqueOrThrow({
        where: { id: recut.paragraphs[0]!.id },
      })
    ).vernacular,
  ).toBe(recut.paragraphs[0]!.vernacular);
});

test("imports places, events and people and replaces them on reimport", async () => {
  const client = db.client;
  const content = sampleContentV2();
  await importContent(client, content, opts);
  expect(await client.place.findMany({ orderBy: { name: "asc" } })).toEqual([
    {
      name: "一谷",
      aliases: [],
      lon: 138.36,
      lat: 38.04,
      scale: "point",
      stays: [{ from: "1272-04", to: "1274-03", source: "詞典：一谷" }],
    },
    {
      name: "上野",
      aliases: [],
      lon: 138.58,
      lat: 35.29,
      scale: "point",
      stays: [],
    },
  ]);
  expect(await client.event.findMany()).toEqual([
    {
      name: "佐渡流罪",
      label: "佐渡流罪",
      date: "1271-10-10",
      dateEnd: "1274-03-13",
      place: null,
      withDaishonin: true,
      source: "詞典：佐渡流罪",
    },
  ]);
  expect(await client.person.findMany()).toEqual([
    {
      name: "南條時光",
      homes: [{ place: "上野", source: "詞典：南條時光", from: "", to: "" }],
    },
  ]);
  const gosho = await client.gosho.findUniqueOrThrow({ where: { id: "901" } });
  expect(gosho).toMatchObject({
    writtenAtPlace: "一谷",
    writtenAtSource: "詞典：如說修行抄",
    recipientPeople: ["南條時光"],
  });
  expect((await client.contentRelease.findFirstOrThrow()).schemaVersion).toBe(
    2,
  );

  const minobu = {
    name: "身延",
    aliases: [],
    coords: [138.43, 35.38] as [number, number],
    scale: "point" as const,
    stays: [{ from: "1274-05", to: "1282-09", source: "詞典：身延" }],
  };
  await importContent(
    client,
    {
      ...content,
      generatedAt: "2026-11-22T08:00:00+08:00",
      places: [minobu],
      events: [],
      people: [],
      gosho: content.gosho.map((g) => ({
        ...g,
        writtenAt: g.writtenAt && { place: "身延", source: "詞典：測試" },
        recipientPeople: [],
      })),
    },
    opts,
  );
  expect((await client.place.findMany()).map((p) => p.name)).toEqual(["身延"]);
  expect(await client.event.count()).toBe(0);
  expect(await client.person.count()).toBe(0);
});

test("a v1 file after a v2 release is refused unless forced", async () => {
  const client = db.client;
  await importContent(client, sampleContentV2(), opts);
  const newerV1 = {
    ...sampleContent(),
    generatedAt: "2026-11-22T08:00:00+08:00",
  };

  await expect(importContent(client, newerV1, opts)).rejects.toMatchObject({
    issues: [{ code: "OLDER_SCHEMA" }],
  });
  expect(await client.place.count()).toBeGreaterThan(0);
  expect(await client.contentRelease.count()).toBe(1);
});

test("a forced v1 import after v2 clears orientation data", async () => {
  const client = db.client;
  await importContent(client, sampleContentV2(), opts);
  await importContent(
    client,
    { ...sampleContent(), generatedAt: "2026-11-22T08:00:00+08:00" },
    { ...opts, force: true },
  );
  expect(await client.place.count()).toBe(0);
  expect(await client.event.count()).toBe(0);
  expect(await client.person.count()).toBe(0);
  expect(
    await client.gosho.findUniqueOrThrow({ where: { id: "901" } }),
  ).toMatchObject({
    writtenAtPlace: null,
    writtenAtSource: null,
    recipientPeople: [],
  });
});

test("imports exam questions and their readings", async () => {
  const client = db.client;
  const s = await importContent(client, sampleContentV2(), opts);

  expect(s.examQuestions).toBe(2);
  expect(await client.examQuestion.count()).toBe(2);
  expect(await client.examQuestionReading.count()).toBe(3);

  const choice = await client.examQuestion.findUniqueOrThrow({
    where: { id: "2026-任用/1/1" },
  });
  expect(choice.answerIndex).toBe(0);
  expect(choice.answers).toEqual([]);

  const fill = await client.examQuestion.findUniqueOrThrow({
    where: { id: "2010-三級/1/1" },
  });
  expect(fill.options).toEqual([]);
  expect(fill.answerIndex).toBeNull();
});

test("reimport without questions clears them", async () => {
  const client = db.client;
  await importContent(client, sampleContentV2(), opts);
  await importContent(client, sampleContent(), { ...opts, force: true });

  expect(await client.examQuestion.count()).toBe(0);
  expect(await client.examQuestionReading.count()).toBe(0);
});

const entityPageKey = { kind_name: { kind: "person", name: "南條時光" } };

test("imports figures and entity pages", async () => {
  const client = db.client;
  const content = sampleContentV3();
  const s = await importContent(client, content, opts);
  expect(s.goshoWithFigures).toBe(1);
  expect(s.entityPages).toBe(content.entityPages.length);

  const gosho = await client.gosho.findUniqueOrThrow({ where: { id: "901" } });
  expect(gosho.figures).toEqual(content.gosho[0]!.figures);
  expect(gosho.figureChars).toBe(content.gosho[0]!.figureChars);
  expect(
    await client.gosho.findUniqueOrThrow({ where: { id: "902" } }),
  ).toMatchObject({ figures: null, figureChars: null });

  expect(
    await client.entityPage.findUniqueOrThrow({ where: entityPageKey }),
  ).toEqual(content.entityPages.find((page) => page.name === "南條時光"));
});

test("imports the characters on the cards of each reading", async () => {
  const client = db.client;
  await importContent(client, sampleContentSplitFigures(), opts);
  const counts = await client.reading.findMany({
    where: { goshoId: "902" },
    orderBy: { seq: "asc" },
    select: { id: true, figureChars: true },
  });
  expect(counts).toEqual([
    { id: "902@9-2-1", figureChars: 0 },
    { id: "902@9-3-1", figureChars: 40 },
  ]);

  await importContent(client, sampleContentV3(), { ...opts, force: true });
  expect(
    await client.reading.findUniqueOrThrow({ where: { id: "902@9-3-1" } }),
  ).toMatchObject({ figureChars: null });
});

test("reimport replaces entity pages as a whole", async () => {
  const client = db.client;
  const content = sampleContentV3();
  await importContent(client, content, opts);

  const again = sampleContentV3();
  for (const gosho of again.gosho) {
    gosho.figures = null;
    gosho.figureChars = null;
  }
  const person = again.entityPages.find((page) => page.name === "南條時光")!;
  again.entityPages = [{ ...person, related: [], underReview: false }];
  await importContent(client, again, { ...opts, force: true });

  expect(await client.entityPage.findMany()).toEqual(again.entityPages);
});

test("figures that disappear from the file are cleared to SQL NULL", async () => {
  const client = db.client;
  await importContent(client, sampleContentV3(), opts);
  const without = sampleContentV3();
  without.gosho[0]!.figures = null;
  without.gosho[0]!.figureChars = null;
  await importContent(client, without, { ...opts, force: true });

  const [row] = await client.$queryRaw<{ cleared: number }[]>`
    SELECT "figures" IS NULL AND "figureChars" IS NULL AS cleared
    FROM "Gosho" WHERE "id" = '901'`;
  expect(Number(row?.cleared)).toBe(1);
});

test("a v2 file after a v3 release is refused, and clears figures when forced", async () => {
  const client = db.client;
  await importContent(client, sampleContentV3(), opts);
  const newerV2 = {
    ...sampleContentV2(),
    generatedAt: "2026-12-30T08:00:00+08:00",
  };

  await expect(importContent(client, newerV2, opts)).rejects.toMatchObject({
    issues: [{ code: "OLDER_SCHEMA" }],
  });
  expect(await client.entityPage.count()).toBeGreaterThan(0);

  await importContent(client, newerV2, { ...opts, force: true });
  expect(await client.entityPage.count()).toBe(0);
  expect(
    await client.gosho.findUniqueOrThrow({ where: { id: "901" } }),
  ).toMatchObject({ figures: null, figureChars: null });
  expect(await client.place.count()).toBeGreaterThan(0);
});
