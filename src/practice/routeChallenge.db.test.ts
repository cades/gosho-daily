import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { loadRouteChallenge, routeFinishedBy } from "./routeChallenge";

const now = new Date("2026-11-17T12:00:00+08:00");
const ROUTE_ID = "eight";
const STEPS = [1, 2, 3, 4, 5, 6, 7, 8];
const paragraphId = (step: number) => `9-8-${step}`;
const readingId = (step: number) => `901@${paragraphId(step)}`;
const readingTitle = (step: number) => `八段路線第 ${step} 段`;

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
  await seedEightStepRoute();
  await client.subscriber.create({
    data: {
      memberId: "m1",
      onboardedAt: now,
      lastVerifiedAt: now,
      intervalDays: 1,
      currentRouteId: ROUTE_ID,
    },
  });
});

async function seedEightStepRoute() {
  await client.paragraph.createMany({
    data: STEPS.map((step) => ({
      id: paragraphId(step),
      goshoId: "901",
      order: 10 + step,
      volume: 9,
      page: 8,
      pages: [8],
      classical: `文言 ${step}`,
      vernacular: `白話 ${step}`,
    })),
  });
  await client.reading.createMany({
    data: STEPS.map((step) => ({
      id: readingId(step),
      goshoId: "901",
      seq: 10 + step,
      title: readingTitle(step),
      firstParagraphId: paragraphId(step),
      lastParagraphId: paragraphId(step),
      paragraphIds: [paragraphId(step)],
      pageCount: 1,
    })),
  });
  await client.route.create({
    data: {
      id: ROUTE_ID,
      title: "八段路線",
      description: "",
      position: 10,
      items: {
        create: STEPS.map((step) => ({
          position: step,
          readingId: readingId(step),
        })),
      },
    },
  });
}

async function finishSteps(steps: number[]) {
  await client.completion.createMany({
    data: steps.map((step) => ({
      memberId: "m1",
      readingId: readingId(step),
      paragraphIds: [paragraphId(step)],
      completedAt: now,
    })),
  });
}

it("reports progress and a finish estimate for the current route", async () => {
  await finishSteps([1, 2, 3]);

  expect(
    await loadRouteChallenge(client, "m1", { hasOpenReading: true }),
  ).toMatchObject({
    routeId: ROUTE_ID,
    title: "八段路線",
    done: 3,
    total: 8,
    estimate: "約 5 天",
    nextRoute: null,
  });
});

it("names the next reading only when nothing is open", async () => {
  await finishSteps([1, 2, 3]);

  const withOpen = await loadRouteChallenge(client, "m1", {
    hasOpenReading: true,
  });
  const withoutOpen = await loadRouteChallenge(client, "m1", {
    hasOpenReading: false,
  });

  expect(withOpen?.nextTitle).toBeNull();
  expect(withoutOpen?.nextTitle).toBe(readingTitle(4));
});

it("stays quiet about the next reading once the route is finished", async () => {
  await finishSteps(STEPS);

  const challenge = await loadRouteChallenge(client, "m1", {
    hasOpenReading: false,
  });

  expect(challenge).toMatchObject({
    done: 8,
    total: 8,
    estimate: null,
    nextTitle: null,
  });
  expect(await client.route.count({ where: { id: { not: ROUTE_ID } } })).toBe(
    2,
  );
});

async function finishEveryOtherRoute() {
  const readings = await client.reading.findMany({
    where: { routeItems: { some: { routeId: { not: ROUTE_ID } } } },
    select: { id: true, paragraphIds: true },
  });
  await client.completion.createMany({
    data: readings.map((reading) => ({
      memberId: "m1",
      readingId: reading.id,
      paragraphIds: reading.paragraphIds,
      completedAt: now,
    })),
  });
}

it("suggests the next route once the current one is finished", async () => {
  await finishSteps(STEPS);

  const challenge = await loadRouteChallenge(client, "m1", {
    hasOpenReading: false,
  });

  expect(challenge?.nextRoute).toEqual({
    routeId: "sample",
    title: "測試路線",
  });
});

it("suggests nothing when every route is finished", async () => {
  await finishSteps(STEPS);
  await finishEveryOtherRoute();

  const challenge = await loadRouteChallenge(client, "m1", {
    hasOpenReading: false,
  });

  expect(challenge).toMatchObject({ done: 8, total: 8, nextRoute: null });
});

it("tells the completion moment when its reading finished the current route", async () => {
  await finishSteps(STEPS);

  expect(await routeFinishedBy(client, "m1", readingId(8))).toEqual({
    title: "八段路線",
    next: { routeId: "sample", title: "測試路線" },
  });
});

it("finishing the last route leaves nothing to suggest", async () => {
  await finishSteps(STEPS);
  await finishEveryOtherRoute();

  expect(await routeFinishedBy(client, "m1", readingId(8))).toEqual({
    title: "八段路線",
    next: null,
  });
});

it("stays quiet while the current route still has readings left", async () => {
  await finishSteps([1, 2, 3]);

  expect(await routeFinishedBy(client, "m1", readingId(3))).toBeNull();
});

it("stays quiet when the finished reading is not on the current route", async () => {
  await finishSteps(STEPS);
  await finishEveryOtherRoute();

  expect(await routeFinishedBy(client, "m1", "901@9-1-1")).toBeNull();
});

it("returns null without a current route", async () => {
  await client.subscriber.update({
    where: { memberId: "m1" },
    data: { currentRouteId: null },
  });

  expect(
    await loadRouteChallenge(client, "m1", { hasOpenReading: false }),
  ).toBeNull();
});
