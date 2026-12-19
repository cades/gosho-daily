import type { BadgeFile } from "./format";

export function sampleBadges(): BadgeFile {
  return {
    schemaVersion: 1,
    badges: [
      {
        id: "first-reading",
        title: "第一步",
        description: "讀完第一段",
        criteria: { type: "readings", count: 1 },
      },
      {
        id: "first-gosho",
        title: "第一篇",
        description: "讀完第一篇御書",
        criteria: { type: "gosho", count: 1 },
      },
      {
        id: "first-route",
        title: "第一條路",
        description: "走完第一條學習路線",
        criteria: { type: "routes", count: 1 },
      },
      {
        id: "five-routes",
        title: "五條路",
        description: "走完 5 條學習路線",
        criteria: { type: "routes", count: 5 },
      },
      {
        id: "ten-notes",
        title: "十則筆記",
        description: "寫滿 10 則筆記",
        criteria: { type: "notes", count: 10 },
      },
      {
        id: "long-902",
        title: "測試篇二",
        description: "讀完〈測試篇二〉全部 {total} 段",
        criteria: { type: "goshoSet", goshoIds: ["902"] },
      },
      {
        id: "route-sample",
        title: "測試路線",
        description: "走完「測試路線」",
        criteria: { type: "route", routeId: "sample" },
      },
      {
        id: "volume-9",
        title: "第 9 冊",
        description: "讀完《御書文白並列本》第 9 冊的 {total} 篇",
        criteria: { type: "volume", volume: 9 },
      },
    ],
  };
}
