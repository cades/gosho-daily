import { expect, test } from "vitest";

import { type RouteForPick, pickNextReading } from "./pickNext";

const reading = (id: string, retired = false) => ({
  readingId: id,
  paragraphIds: [`p-${id}`],
  retired,
});
const route = (
  id: string,
  position: number,
  ids: string[],
  retired = false,
): RouteForPick => ({
  id,
  position,
  retired,
  items: ids.map((i) => reading(i)),
});

const routes = [
  route("r1", 1, ["a", "b", "c"]),
  route("r2", 2, ["d", "e"]),
  route("r3", 3, ["f"]),
];
const none = new Set<string>();

test("picks the first unread reading of the current route", () => {
  expect(
    pickNextReading({
      routes,
      currentRouteId: "r1",
      done: none,
    }),
  ).toEqual({ routeId: "r1", readingId: "a", routeChanged: false });
});

test("skips covered and retired readings", () => {
  const withRetired = [
    { ...routes[0], items: [reading("a", true), ...routes[0].items.slice(1)] },
    ...routes.slice(1),
  ];
  expect(
    pickNextReading({
      routes: withRetired,
      currentRouteId: "r1",
      done: new Set(["p-b", "p-c", "p-d"]),
    }),
  ).toEqual({ routeId: "r2", readingId: "e", routeChanged: true });
});

test("moves to the next route when the current one is finished", () => {
  expect(
    pickNextReading({
      routes,
      currentRouteId: "r1",
      done: new Set(["p-a", "p-b", "p-c"]),
    }),
  ).toEqual({ routeId: "r2", readingId: "d", routeChanged: true });
});

test("wraps around to earlier routes", () => {
  expect(
    pickNextReading({
      routes,
      currentRouteId: "r3",
      done: new Set(["p-f"]),
    }),
  ).toEqual({ routeId: "r1", readingId: "a", routeChanged: true });
});

test("a retired current route moves on to the next one", () => {
  const retired = [route("r1", 1, ["a"], true), routes[1], routes[2]];
  expect(
    pickNextReading({
      routes: retired,
      currentRouteId: "r1",
      done: none,
    }),
  ).toEqual({ routeId: "r2", readingId: "d", routeChanged: true });
});

test("returns null when everything is done", () => {
  const all = new Set(["p-a", "p-b", "p-c", "p-d", "p-e", "p-f"]);
  expect(
    pickNextReading({
      routes,
      currentRouteId: "r2",
      done: all,
    }),
  ).toBeNull();
});

test("without a current route starts at the lowest position", () => {
  expect(
    pickNextReading({
      routes: [routes[2], routes[1], routes[0]],
      currentRouteId: null,
      done: none,
    }),
  ).toEqual({ routeId: "r1", readingId: "a", routeChanged: false });
});
