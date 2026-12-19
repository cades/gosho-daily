import { describe, expect, it } from "vitest";

import {
  NAV_ITEMS,
  activeNavHref,
  isEntityRoute,
  isReadingRoute,
  isSettingsRoute,
} from "./nav";

describe("activeNavHref", () => {
  it.each([
    ["/", "/"],
    ["/r/042@2-1-1", "/"],
    ["/timeline", "/timeline"],
    ["/notes", "/notes"],
    ["/badges", "/badges"],
    ["/settings", null],
    ["/people/%E6%97%A5%E8%88%88", null],
    ["/places/%E8%BA%AB%E5%BB%B6", null],
    ["/events/%E4%BD%90%E6%B8%A1%E6%B5%81%E7%BD%AA", null],
  ])("%s -> %s", (pathname, expected) => {
    expect(activeNavHref(pathname)).toBe(expected);
  });
});

describe("isReadingRoute", () => {
  it.each([
    ["/r/042@2-1-1", true],
    ["/", false],
    ["/timeline", false],
    ["/settings", false],
  ])("%s -> %s", (pathname, expected) => {
    expect(isReadingRoute(pathname)).toBe(expected);
  });
});

describe("isEntityRoute", () => {
  it.each([
    ["/people/%E6%97%A5%E8%88%88", true],
    ["/places/%E8%BA%AB%E5%BB%B6", true],
    ["/events/%E4%BD%90%E6%B8%A1%E6%B5%81%E7%BD%AA", true],
    ["/people", false],
    ["/r/042/2-1-1", false],
    ["/", false],
  ])("%s -> %s", (pathname, expected) => {
    expect(isEntityRoute(pathname)).toBe(expected);
  });
});

describe("NAV_ITEMS", () => {
  it("lists the four tabs in order", () => {
    expect(NAV_ITEMS.map((i) => i.label)).toEqual([
      "今天",
      "年表",
      "筆記",
      "獎章",
    ]);
  });
});

describe("isSettingsRoute", () => {
  it.each([
    ["/settings", true],
    ["/settings/x", true],
    ["/settingsx", false],
    ["/", false],
  ])("%s -> %s", (pathname, expected) => {
    expect(isSettingsRoute(pathname)).toBe(expected);
  });
});
