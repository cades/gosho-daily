import { describe, expect, it } from "vitest";

import { parseBadgeFile } from "./format";
import type { BadgeCriteria } from "./format";
import { BadgeSourceError, generateBadgeFile } from "./generate";
import type { BadgeSource } from "./generate";

const gosho = (
  id: string,
  title: string,
  volume: number,
  readings: number,
) => ({
  id,
  title,
  volume,
  readings: Array.from({ length: readings }, (_, i) => ({ seq: i + 1 })),
});

const ROUTES = [
  { id: "toki", title: "寫給富木常忍" },
  { id: "start", title: "入門：從短信讀起" },
  { id: "v1-01", title: "第 1 冊之一" },
  { id: "sado", title: "佐渡時期精選：從龍口到赦免" },
  { id: "minobu-1274", title: "身延時期：1274 年" },
  { id: "sado-1271", title: "佐渡時期：1271 年" },
  { id: "sado-1272", title: "佐渡時期：1272 年" },
  { id: "atsuhara", title: "熱原法難" },
  { id: "five-major", title: "御書五大部" },
  { id: "ten-major", title: "御書十大部" },
  { id: "shijo", title: "寫給四條金吾夫婦" },
  { id: "nanjo", title: "寫給南條家" },
  { id: "women", title: "寫給女性門下" },
  { id: "ikegami", title: "寫給池上兄弟" },
  { id: "long-shijo", title: "長篇挑戰：寫給四條金吾" },
];

function source(): BadgeSource {
  return {
    gosho: [
      gosho("315", "三世諸佛總勘文教相廢立", 5, 5),
      gosho("047", "當體義抄", 2, 2),
      gosho("001", "唱法華題目抄", 1, 1),
      gosho("039", "如來滅後五五百歲始觀心本尊抄", 1, 6),
      gosho("030", "開目抄", 1, 19),
    ],
    routes: ROUTES,
  };
}

const COUNT_IDS = [
  "first-reading",
  "readings-10",
  "readings-30",
  "readings-100",
  "readings-300",
  "first-gosho",
  "gosho-50",
  "gosho-100",
  "first-route",
  "five-routes",
  "first-note",
  "ten-notes",
  "notes-50",
];

const PRACTICE_IDS = [
  "rings-full",
  "extra-reading",
  "gongyo-30",
  "gongyo-100",
  "goal-30",
  "goal-100",
];

const SERIES = {
  volume: "volume",
  allGosho: "volume",
  route: "route",
  routeSet: "route",
  goshoSet: "long",
  readings: "count",
  gosho: "count",
  routes: "count",
  notes: "count",
  ringsFullDays: "practice",
  extraReadingDays: "practice",
  gongyoDays: "practice",
  goalDays: "practice",
} as const satisfies Record<BadgeCriteria["type"], string>;

describe("generateBadgeFile", () => {
  it("builds badges in page order", () => {
    const { schemaVersion, badges } = generateBadgeFile(source());
    const byId = new Map(badges.map((badge) => [badge.id, badge]));

    expect(schemaVersion).toBe(1);
    expect(badges.map((badge) => badge.id)).toEqual([
      "volume-1",
      "volume-2",
      "volume-5",
      "all-gosho",
      "route-start",
      "route-sado",
      "route-atsuhara",
      "route-five-major",
      "route-ten-major",
      "route-shijo",
      "route-nanjo",
      "route-women",
      "route-ikegami",
      "route-toki",
      "route-long-shijo",
      "route-sado-1271",
      "route-sado-1272",
      "period-sado",
      "route-minobu-1274",
      "period-minobu",
      "long-030",
      "long-039",
      "long-315",
      ...COUNT_IDS,
      ...PRACTICE_IDS,
    ]);
    expect(byId.get("volume-5")).toEqual({
      id: "volume-5",
      title: "第 5 冊",
      description: "讀完《御書文白並列本》第 5 冊的 {total} 篇",
      criteria: { type: "volume", volume: 5 },
    });
    expect(byId.get("all-gosho")).toEqual({
      id: "all-gosho",
      title: "全部讀完",
      description: "讀完全部 {total} 篇",
      criteria: { type: "allGosho" },
    });
    expect(byId.get("route-sado")).toEqual({
      id: "route-sado",
      title: "佐渡時期精選",
      description: "走完「佐渡時期精選：從龍口到赦免」",
      criteria: { type: "route", routeId: "sado" },
    });
    expect(byId.get("route-sado-1272")).toEqual({
      id: "route-sado-1272",
      title: "佐渡時期：1272 年",
      description: "走完「佐渡時期：1272 年」",
      criteria: { type: "route", routeId: "sado-1272" },
    });
    expect(byId.get("period-sado")).toEqual({
      id: "period-sado",
      title: "佐渡時期",
      description: "走完佐渡時期的 2 條年份路線，共 {total} 段",
      criteria: { type: "routeSet", routeIds: ["sado-1271", "sado-1272"] },
    });
    expect(byId.get("long-039")).toEqual({
      id: "long-039",
      title: "觀心本尊抄",
      description: "讀完〈觀心本尊抄〉全部 {total} 段",
      criteria: { type: "goshoSet", goshoIds: ["039"] },
    });
    expect(byId.get("long-315")?.title).toBe("總勘文抄");
    expect(byId.get("long-030")?.description).toBe(
      "讀完〈開目抄〉全部 {total} 段",
    );
    expect(byId.get("readings-10")).toEqual({
      id: "readings-10",
      title: "10 段",
      description: "讀完 10 段",
      criteria: { type: "readings", count: 10 },
    });
    expect(byId.get("gongyo-30")).toEqual({
      id: "gongyo-30",
      title: "勤行 30 天",
      description: "勤行打勾累計 30 天",
      criteria: { type: "gongyoDays", count: 30 },
    });
    expect(badges.some((badge) => "icon" in badge)).toBe(false);
  });

  it("leaves out the badge of a route the content does not have", () => {
    const withoutSado = {
      ...source(),
      routes: ROUTES.filter((route) => route.id !== "sado"),
    };
    const ids = generateBadgeFile(withoutSado).badges.map((badge) => badge.id);
    expect(ids).not.toContain("route-sado");
    expect(ids).toContain("route-start");
  });

  it("leaves period badges out when the content has no year routes", () => {
    const withoutYears = {
      ...source(),
      routes: ROUTES.filter((route) => !/-\d{4}$/.test(route.id)),
    };
    const ids = generateBadgeFile(withoutYears).badges.map((badge) => badge.id);
    expect(ids.filter((id) => id.startsWith("period-"))).toEqual([]);
  });

});

describe("the supplementary volume badge", () => {
  it("is named 別冊, never 第 7 冊", () => {
    const { badges } = generateBadgeFile({
      ...source(),
      gosho: [...source().gosho, gosho("454", "御義口傳", 7, 43)],
    });
    expect(badges.find((b) => b.id === "volume-7")).toEqual({
      id: "volume-7",
      title: "別冊",
      description: "讀完《御書文白並列本》別冊的 {total} 篇",
      criteria: { type: "volume", volume: 7 },
    });
  });
});
