import { describe, expect, test } from "vitest";

import { groupRouteContents } from "./routeContents";
import type { RouteContentsItem } from "./routeContents";

function item(
  goshoId: string,
  seq: number,
  overrides: Partial<RouteContentsItem> = {},
): RouteContentsItem {
  return {
    readingId: `${goshoId}@${seq}`,
    goshoId,
    goshoTitle: `篇${goshoId}`,
    seq,
    title: `小標題${goshoId}-${seq}`,
    paragraphIds: [`${goshoId}-${seq}`],
    retired: false,
    ...overrides,
  };
}

const nothing = new Set<string>();

describe("groupRouteContents", () => {
  test("groups consecutive readings of the same gosho in route order", () => {
    const groups = groupRouteContents(
      [item("a", 1), item("a", 2), item("b", 1)],
      nothing,
      nothing,
    );

    expect(groups).toEqual([
      {
        goshoId: "a",
        goshoTitle: "篇a",
        steps: [
          {
            readingId: "a@1",
            seq: 1,
            title: "小標題a-1",
            read: false,
            current: false,
          },
          {
            readingId: "a@2",
            seq: 2,
            title: "小標題a-2",
            read: false,
            current: false,
          },
        ],
      },
      {
        goshoId: "b",
        goshoTitle: "篇b",
        steps: [
          {
            readingId: "b@1",
            seq: 1,
            title: "小標題b-1",
            read: false,
            current: false,
          },
        ],
      },
    ]);
  });

  test("starts a new group when the route comes back to an earlier gosho", () => {
    const groups = groupRouteContents(
      [item("a", 1), item("b", 1), item("a", 2)],
      nothing,
      nothing,
    );

    expect(groups.map((group) => group.goshoId)).toEqual(["a", "b", "a"]);
  });

  test("marks a reading read only when every paragraph of it is finished", () => {
    const [group] = groupRouteContents(
      [
        item("a", 1, { paragraphIds: ["p1", "p2"] }),
        item("a", 2, { paragraphIds: ["p3", "p4"] }),
      ],
      new Set(["p1", "p2", "p3"]),
      nothing,
    );

    expect(group?.steps.map((step) => step.read)).toEqual([true, false]);
  });

  test("marks the readings the member has in hand", () => {
    const [group] = groupRouteContents(
      [item("a", 1), item("a", 2)],
      nothing,
      new Set(["a@2"]),
    );

    expect(group?.steps.map((step) => step.current)).toEqual([false, true]);
  });

  test("leaves out retired readings and the groups they empty", () => {
    const groups = groupRouteContents(
      [item("a", 1), item("b", 1, { retired: true }), item("a", 2)],
      nothing,
      nothing,
    );

    expect(groups).toHaveLength(1);
    expect(groups[0]?.steps.map((step) => step.readingId)).toEqual([
      "a@1",
      "a@2",
    ]);
  });
});
