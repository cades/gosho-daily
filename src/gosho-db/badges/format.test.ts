import { expect, test } from "vitest";

import {
  BadgeFormatError,
  badgeCriteriaSchema,
  parseBadgeFile,
} from "./format";

const badge = (id: string) => ({
  id,
  title: "t",
  description: "d",
  icon: "step",
  criteria: { type: "readings", count: 1 },
});

test("goshoSet needs at least one gosho", () => {
  expect(() =>
    badgeCriteriaSchema.parse({ type: "goshoSet", goshoIds: [] }),
  ).toThrow();
  expect(
    badgeCriteriaSchema.parse({ type: "goshoSet", goshoIds: ["g1"] }),
  ).toEqual({ type: "goshoSet", goshoIds: ["g1"] });
});

test("routeSet needs at least one route", () => {
  expect(() =>
    badgeCriteriaSchema.parse({ type: "routeSet", routeIds: [] }),
  ).toThrow();
  expect(
    badgeCriteriaSchema.parse({ type: "routeSet", routeIds: ["sado-1271"] }),
  ).toEqual({ type: "routeSet", routeIds: ["sado-1271"] });
});

test("counts must be positive integers", () => {
  for (const count of [0, -1, 1.5]) {
    expect(() => badgeCriteriaSchema.parse({ type: "notes", count })).toThrow();
  }
});

test.each([
  { type: "volume", volume: 1 },
  { type: "allGosho" },
  { type: "route", routeId: "start" },
  { type: "ringsFullDays", count: 1 },
  { type: "extraReadingDays", count: 1 },
  { type: "gongyoDays", count: 30 },
  { type: "goalDays", count: 100 },
])("$type criteria parse", (criteria) => {
  expect(badgeCriteriaSchema.parse(criteria)).toEqual(criteria);
});

test.each([
  { type: "volume", volume: 0 },
  { type: "route", routeId: "" },
  { type: "gongyoDays" },
])("malformed $type criteria are rejected", (criteria) => {
  expect(() => badgeCriteriaSchema.parse(criteria)).toThrow();
});

test("a badge without an icon parses", () => {
  const { icon: _icon, ...withoutIcon } = badge("a");
  expect(
    parseBadgeFile({ schemaVersion: 1, badges: [withoutIcon] }).badges[0],
  ).toEqual(withoutIcon);
});

test("an unknown criteria type is rejected", () => {
  expect(() =>
    badgeCriteriaSchema.parse({ type: "streak", count: 3 }),
  ).toThrow();
});

test("duplicate badge ids are a parse error", () => {
  const error = (() => {
    try {
      parseBadgeFile({
        schemaVersion: 1,
        badges: [badge("a"), badge("b"), badge("a")],
      });
    } catch (e) {
      return e;
    }
  })();
  expect(error).toBeInstanceOf(BadgeFormatError);
  expect((error as BadgeFormatError).issues.join("\n")).toContain("a");
});

test("a wrong schemaVersion is rejected", () => {
  expect(() => parseBadgeFile({ schemaVersion: 2, badges: [] })).toThrow(
    BadgeFormatError,
  );
});
