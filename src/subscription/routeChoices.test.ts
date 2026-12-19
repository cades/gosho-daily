import { describe, expect, test } from "vitest";

import type { RouteChoice } from "./routeChoices";
import {
  defaultRouteId,
  groupRoutes,
  routeCountLabel,
  toRouteChoices,
} from "./routeChoices";

function choice(id: string, total = 1, done = 0): RouteChoice {
  return { id, title: id, description: "", total, done };
}

const ids = (routes: RouteChoice[]) => routes.map((route) => route.id);

describe("toRouteChoices", () => {
  const route = (
    id: string,
    items: { paragraphIds: string[]; retired: boolean }[],
  ) => ({ id, title: `${id} title`, description: `${id} description`, items });

  test("keeps the input order and counts readings whose paragraphs are all done", () => {
    const choices = toRouteChoices(
      [
        route("b", [
          { paragraphIds: ["p1", "p2"], retired: false },
          { paragraphIds: ["p3"], retired: false },
        ]),
        route("a", [{ paragraphIds: ["p4"], retired: false }]),
      ],
      new Set(["p1", "p3"]),
    );
    expect(choices).toEqual([
      {
        id: "b",
        title: "b title",
        description: "b description",
        total: 2,
        done: 1,
      },
      {
        id: "a",
        title: "a title",
        description: "a description",
        total: 1,
        done: 0,
      },
    ]);
  });

  test("leaves out routes whose readings are all retired", () => {
    const choices = toRouteChoices(
      [
        route("gone", [{ paragraphIds: ["p1"], retired: true }]),
        route("live", [{ paragraphIds: ["p2"], retired: false }]),
      ],
      new Set(),
    );
    expect(ids(choices)).toEqual(["live"]);
  });
});

describe("groupRoutes", () => {
  test("sorts routes into the five groups plus other, keeping order", () => {
    const groups = groupRoutes(
      [
        "start",
        "sado",
        "sado-1271",
        "minobu-1274",
        "five-major",
        "long-kaimoku",
        "long-shijo",
        "v1-01",
        "v1-02",
        "v2-01",
        "new-theme",
      ].map((id) => choice(id)),
    );
    expect(groups.map((group) => group.key)).toEqual([
      "start",
      "people",
      "years",
      "major",
      "volumes",
      "other",
    ]);
    expect(groups.map((group) => group.title)).toEqual([
      "從這裡開始",
      "人物與時期",
      "依年份讀（佐渡、身延時期）",
      "大部與長篇",
      "依冊序讀（第 1～2 冊）",
      "其他路線",
    ]);
    expect(ids(groups[1]!.routes)).toEqual(["sado"]);
    expect(ids(groups[2]!.routes)).toEqual(["sado-1271", "minobu-1274"]);
    expect(ids(groups[3]!.routes)).toEqual([
      "five-major",
      "long-kaimoku",
      "long-shijo",
    ]);
    expect(
      groups[4]!.volumes.map(({ volume, routes }) => [volume, ids(routes)]),
    ).toEqual([
      [1, ["v1-01", "v1-02"]],
      [2, ["v2-01"]],
    ]);
    expect(ids(groups[5]!.routes)).toEqual(["new-theme"]);
    expect(groups[0]!.volumes).toEqual([]);
  });

  test("leaves out empty groups and names a single volume plainly", () => {
    const groups = groupRoutes([choice("v3-01")]);
    expect(groups.map((group) => group.title)).toEqual(["依冊序讀（第 3 冊）"]);
  });

  test("names the supplementary volume 別冊 next to the numbered volumes", () => {
    expect(
      groupRoutes([choice("v1-01"), choice("v6-01"), choice("v7-01")]).map(
        (group) => group.title,
      ),
    ).toEqual(["依冊序讀（第 1～6 冊與別冊）"]);
    expect(groupRoutes([choice("v7-01")]).map((group) => group.title)).toEqual([
      "依冊序讀（別冊）",
    ]);
  });
});

describe("defaultRouteId", () => {
  test("keeps the current route even when it is finished", () => {
    expect(defaultRouteId([choice("a", 2, 0), choice("b", 2, 2)], "b")).toBe(
      "b",
    );
  });

  test("picks the first unfinished route when there is no current route", () => {
    expect(defaultRouteId([choice("a", 2, 2), choice("b", 2, 1)], null)).toBe(
      "b",
    );
  });

  test("picks the first unfinished route when the current one was retired", () => {
    expect(defaultRouteId([choice("a", 2, 2), choice("b", 2, 0)], "gone")).toBe(
      "b",
    );
  });

  test("falls back to the first route when everything is read", () => {
    expect(defaultRouteId([choice("a", 2, 2), choice("b", 1, 1)], null)).toBe(
      "a",
    );
  });

  test("returns null when there are no routes", () => {
    expect(defaultRouteId([], "a")).toBeNull();
  });
});

describe("routeCountLabel", () => {
  test.each([
    [8, 0, "共 8 段"],
    [8, 3, "還有 5 段"],
    [8, 8, "讀完了"],
  ])("total %i, done %i reads %s", (total, done, expected) => {
    expect(routeCountLabel(choice("a", total, done))).toBe(expected);
  });
});
