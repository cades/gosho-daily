import { describe, expect, it } from "vitest";

import { type BadgeCriteria, generateBadgeFile } from "~/gosho-db/badges";

import {
  type BadgeSeries,
  type StampFace,
  badgeSeries,
  stampDate,
  stampFace,
  stampRotation,
} from "./faces";

// Every kind of badge the generator makes: a gosho in each volume, long
// gosho, and routes. Titles are placeholders.
const { badges } = generateBadgeFile({
  gosho: [1, 2, 3, 4, 5, 6, 7].flatMap((volume) => [
    { id: `${volume}01`, title: `測試篇${volume}甲`, volume, readings: [1] },
    {
      id: `${volume}02`,
      title: `測試篇${volume}乙`,
      volume,
      readings: Array.from({ length: 12 }, (_, i) => i),
    },
  ]),
  routes: [
    { id: "route-a", title: "測試路線甲" },
    { id: "route-b", title: "測試路線乙" },
  ],
});

const SHAPES: Record<BadgeSeries, StampFace["shape"][]> = {
  volume: ["square"],
  route: ["octagon", "oval"],
  long: ["ticket"],
  count: ["circle"],
  practice: ["triple"],
};

const face = (criteria: BadgeCriteria, title = "", target = 0) =>
  stampFace({ title, criteria }, target);

describe("stamp faces", () => {
  it("derives a face for every badge the generator makes", () => {
    expect(badges.length).toBeGreaterThan(0);
    for (const badge of badges) {
      const expected =
        badge.criteria.type === "allGosho"
          ? ["fan"]
          : SHAPES[badgeSeries(badge.criteria)];
      const derived = stampFace(badge, 3);
      expect(expected, badge.id).toContain(derived.shape);
      if (badgeSeries(badge.criteria) === "route")
        expect(derived, badge.id).not.toMatchObject({ icon: "Route" });
    }
  });

  it("matches the approved faces", () => {
    expect(face({ type: "volume", volume: 1 })).toEqual({
      shape: "square",
      text: "第一冊",
    });
    expect(face({ type: "volume", volume: 6 })).toEqual({
      shape: "square",
      text: "第六冊",
    });
    expect(face({ type: "volume", volume: 7 })).toEqual({
      shape: "square",
      text: "別冊",
    });
    expect(face({ type: "allGosho" })).toEqual({ shape: "fan" });

    expect(face({ type: "route", routeId: "sado" }, "佐渡時期精選")).toEqual({
      shape: "octagon",
      icon: "Waves",
      text: "佐渡精選",
    });
    expect(
      face({ type: "route", routeId: "sado-1272" }, "佐渡時期：1272 年"),
    ).toEqual({ shape: "octagon", icon: "Waves", text: "1272" });
    expect(
      face({ type: "route", routeId: "minobu-1276" }, "身延時期：1276 年"),
    ).toEqual({ shape: "octagon", icon: "MountainSnow", text: "1276" });
    expect(
      face(
        { type: "routeSet", routeIds: ["minobu-1274", "minobu-1275"] },
        "身延時期",
      ),
    ).toEqual({ shape: "octagon", icon: "MountainSnow", text: "身延" });
    expect(
      face({ type: "routeSet", routeIds: ["sado-1271"] }, "佐渡時期"),
    ).toEqual({ shape: "octagon", icon: "Waves", text: "佐渡" });
    expect(
      face({ type: "route", routeId: "long-shijo" }, "寫給四條金吾 37 篇"),
    ).toEqual({ shape: "octagon", icon: "Mails", text: "四條金吾" });
    expect(
      face({ type: "route", routeId: "shijo" }, "寫給四條金吾夫婦"),
    ).toEqual({ shape: "oval", columns: ["四條金", "吾夫婦"] });
    expect(face({ type: "route", routeId: "women" }, "寫給女性門下")).toEqual({
      shape: "oval",
      columns: ["女性門下"],
    });
    expect(face({ type: "route", routeId: "v1-01" }, "第一冊之一")).toEqual({
      shape: "octagon",
      icon: "Route",
      text: "第一冊之一",
    });

    expect(face({ type: "goshoSet", goshoIds: ["039"] }, "開目抄", 19)).toEqual(
      { shape: "ticket", lines: ["開目抄"], parts: 19 },
    );
    expect(
      face({ type: "goshoSet", goshoIds: ["g"] }, "宣旨放逐念佛者事", 3),
    ).toMatchObject({ lines: ["宣旨放逐", "念佛者事"] });
    expect(
      face({ type: "goshoSet", goshoIds: ["g"] }, "法華行者聖蹟記", 3),
    ).toMatchObject({ lines: ["法華行者", "聖蹟記"] });

    expect(face({ type: "readings", count: 100 }, "100 段")).toEqual({
      shape: "circle",
      number: "100",
      unit: "段",
    });
    expect(face({ type: "gosho", count: 50 }, "50 篇")).toMatchObject({
      unit: "篇",
    });
    expect(face({ type: "routes", count: 5 }, "五條路")).toMatchObject({
      unit: "條路線",
    });
    expect(face({ type: "notes", count: 10 }, "十則筆記")).toMatchObject({
      unit: "則筆記",
    });
    expect(face({ type: "readings", count: 1 }, "第一步")).toEqual({
      shape: "circle",
      text: "第一步",
    });
    expect(face({ type: "notes", count: 1 }, "第一則筆記")).toEqual({
      shape: "circle",
      text: "第一則筆記",
    });

    expect(face({ type: "ringsFullDays", count: 1 }, "三圈全滿")).toEqual({
      shape: "triple",
      text: "三圈全滿",
    });
    expect(
      face({ type: "extraReadingDays", count: 1 }, "再讀一段"),
    ).toMatchObject({ text: "再讀一段" });
    expect(face({ type: "gongyoDays", count: 30 }, "勤行 30 天")).toEqual({
      shape: "triple",
      text: "勤行三十日",
    });
    expect(
      face({ type: "gongyoDays", count: 100 }, "勤行 100 天"),
    ).toMatchObject({ text: "勤行百日" });
    expect(face({ type: "goalDays", count: 30 }, "挑戰 30 天")).toMatchObject({
      text: "挑戰三十日",
    });
    expect(face({ type: "goalDays", count: 100 }, "挑戰 100 天")).toMatchObject(
      { text: "挑戰百日" },
    );
    expect(face({ type: "gongyoDays", count: 7 }, "勤行 7 天")).toMatchObject({
      text: "勤行 7 天",
    });
  });

  it("tilts every stamp the same way each time, between -7 and 5 degrees", () => {
    const angles = badges.map((badge) => stampRotation(badge.id));
    for (const [i, angle] of angles.entries()) {
      expect(Number.isInteger(angle)).toBe(true);
      expect(angle).toBeGreaterThanOrEqual(-7);
      expect(angle).toBeLessThanOrEqual(5);
      expect(stampRotation(badges[i]!.id)).toBe(angle);
    }
    expect(new Set(angles).size).toBeGreaterThanOrEqual(5);
  });

  it("formats the earned date in Taipei time", () => {
    expect(stampDate(new Date("2026-11-17T15:59:59Z"))).toBe("2026.11.17");
    expect(stampDate(new Date("2026-11-17T16:30:00Z"))).toBe("2026.11.18");
  });
});
