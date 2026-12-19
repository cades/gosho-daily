import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { createDelivery } from "~/schedule/deliver";
import { pauseSubscription } from "~/subscription/settings";
import { DAY_MS } from "~/time/taipei";

import type { PrismaClient } from "~/gosho-db";
import { importContent, sampleContent } from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { pauseLinkStatus, signAction, verifyAction } from "./links";

const SECRET = "k".repeat(40);
const now = new Date("2026-11-16T12:00:00+08:00");
const plusDays = (date: Date, days: number) =>
  new Date(date.getTime() + days * DAY_MS);

test("tokens verify, expire, and reject tampering", async () => {
  const tok = await signAction(
    { memberId: "m1", action: "swap", deliveryId: "d1" },
    SECRET,
    now,
  );
  expect(await verifyAction(tok, SECRET, now)).toEqual({
    memberId: "m1",
    action: "swap",
    deliveryId: "d1",
  });
  expect(await verifyAction(tok, SECRET, plusDays(now, 61))).toBeNull();
  expect(await verifyAction(tok.slice(0, -2) + "xx", SECRET, now)).toBeNull();
  expect(await verifyAction(tok, "z".repeat(40), now)).toBeNull();
});

test("pause tokens last 400 days and carry no delivery", async () => {
  const tok = await signAction(
    { memberId: "m1", action: "pause" },
    SECRET,
    now,
  );
  expect(await verifyAction(tok, SECRET, plusDays(now, 399))).toEqual({
    memberId: "m1",
    action: "pause",
  });
  expect(await verifyAction(tok, SECRET, plusDays(now, 401))).toBeNull();
});

test("stop-email tokens last 400 days and carry no delivery", async () => {
  const tok = await signAction(
    { memberId: "m1", action: "stop-email" },
    SECRET,
    now,
  );
  expect(await verifyAction(tok, SECRET, plusDays(now, 399))).toEqual({
    memberId: "m1",
    action: "stop-email",
  });
  expect(await verifyAction(tok, SECRET, plusDays(now, 401))).toBeNull();
});

test("tokens with the wrong audience or claims are rejected", async () => {
  const { SignJWT } = await import("jose");
  const forge = (claims: Record<string, unknown>, audience: string) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("m1")
      .setAudience(audience)
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(SECRET));
  const at = new Date();
  expect(
    await verifyAction(
      await forge({ act: "pause" }, "gosho:session"),
      SECRET,
      at,
    ),
  ).toBeNull();
  for (const act of ["delete", "unsubscribe"])
    expect(
      await verifyAction(await forge({ act }, "gosho:action"), SECRET, at),
    ).toBeNull();
  expect(
    await verifyAction(await forge({}, "gosho:action"), SECRET, at),
  ).toBeNull();
  expect(await verifyAction("not-a-token", SECRET, at)).toBeNull();
});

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

async function snapshot() {
  return {
    subscribers: await client.subscriber.findMany({
      orderBy: { memberId: "asc" },
    }),
    deliveries: await client.delivery.findMany({ orderBy: { id: "asc" } }),
    events: await client.notificationEvent.findMany({ orderBy: { id: "asc" } }),
  };
}

async function openDelivery() {
  await client.subscriber.create({
    data: { memberId: "m1", onboardedAt: now, lastVerifiedAt: now },
  });
  return createDelivery(client, {
    memberId: "m1",
    routeId: "sample",
    readingId: "901@9-1-1",
    routeChangedFrom: null,
    now,
  });
}

test("checking a pause link changes nothing", async () => {
  await openDelivery();
  const before = await snapshot();
  await pauseLinkStatus(client, "m1");
  expect(await snapshot()).toEqual(before);
});

test("a pause link only offers to pause an active subscription", async () => {
  expect(await pauseLinkStatus(client, "m1")).toBe("paused");
  await openDelivery();
  expect(await pauseLinkStatus(client, "m1")).toBe("can-pause");
  for (const [status, expected] of [
    ["PAUSED", "paused"],
    ["UNSUBSCRIBED", "unsubscribed"],
  ] as const) {
    await client.subscriber.update({
      where: { memberId: "m1" },
      data: { status },
    });
    expect(await pauseLinkStatus(client, "m1")).toBe(expected);
  }
});

test("a pause link cannot undo an unsubscribe", async () => {
  await client.subscriber.create({
    data: {
      memberId: "m1",
      onboardedAt: now,
      lastVerifiedAt: now,
      status: "UNSUBSCRIBED",
    },
  });
  expect(await pauseLinkStatus(client, "m1")).toBe("unsubscribed");
  await pauseSubscription(client, "m1");
  expect(
    (await client.subscriber.findUniqueOrThrow({ where: { memberId: "m1" } }))
      .status,
  ).toBe("UNSUBSCRIBED");
});
