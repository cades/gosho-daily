import { describe, expect, test } from "vitest";

import { buildOrientation } from "./build";
import type { OrientationCard, OrientationInput } from "./build";
import {
  EVENTS,
  SADO_WORKS,
  kaimokuReading1,
  kaimokuReading4,
  minobuToIkegamiBrothers,
  minobuToNanjo,
  minobuToShijoKingo,
  minobuToTakahashi,
  noGeoData,
  nyosetsu,
  unknownDate,
} from "./fixtures";

function card<K extends OrientationCard["kind"]>(
  cards: OrientationCard[],
  kind: K,
): Extract<OrientationCard, { kind: K }> {
  const found = cards.find((c) => c.kind === kind);
  if (!found) throw new Error(`no ${kind} card`);
  return found as Extract<OrientationCard, { kind: K }>;
}

function withWritten(
  input: OrientationInput,
  written: Partial<OrientationInput["gosho"]>,
): OrientationInput {
  return { ...input, gosho: { ...input.gosho, ...written } };
}

describe("card list", () => {
  test("short work card order", () => {
    expect(buildOrientation(nyosetsu()).map((c) => c.kind)).toEqual([
      "about",
      "map",
      "time",
      "path",
    ]);
  });

  test("long work card order", () => {
    expect(buildOrientation(kaimokuReading4()).map((c) => c.kind)).toEqual([
      "about",
      "progress",
      "map",
      "time",
    ]);
  });

  test("card list without geo data", () => {
    expect(buildOrientation(noGeoData()).map((c) => c.kind)).toEqual([
      "about",
      "path",
    ]);
  });

  test("no time card when date unknown", () => {
    const cards = buildOrientation(unknownDate());
    expect(cards.find((c) => c.kind === "time")).toBeUndefined();
    expect(cards[0]).toMatchObject({ kind: "about", written: null });
  });

  test("no time card when the window holds no events or stays", () => {
    const input = withWritten(nyosetsu(), {
      written: {
        text: "文永5年",
        sortDate: "1268-01-01",
        precision: "year",
        leapMonth: false,
      },
      writtenAt: { place: "鎌倉", source: "詞典：測試" },
    });
    expect(buildOrientation(input).map((c) => c.kind)).toEqual([
      "about",
      "map",
      "path",
    ]);
  });
});

describe("about card", () => {
  test("about card for nyosetsu", () => {
    expect(buildOrientation(nyosetsu())[0]).toEqual({
      kind: "about",
      number: "042",
      recipient: "門下一同",
      written: { western: "1273 年 5 月", era: "文永十年" },
      age: "52歲",
      place: "一谷",
      today: { label: "整篇讀完・約 10 分鐘", pages: "第2冊 第1～8頁" },
    });
  });

  test("long work shows which reading of how many", () => {
    expect(card(buildOrientation(kaimokuReading4()), "about").today).toEqual({
      label: "第 4 段／共 5 段・約 12 分鐘",
      pages: "第1冊 第40～49頁",
    });
  });

  test("missing recipient, age and place are null", () => {
    for (const recipient of ["-", "對告眾不明", "對告眾不詳", ""]) {
      const about = card(
        buildOrientation(withWritten(noGeoData(), { recipient, age: "" })),
        "about",
      );
      expect(about).toMatchObject({ recipient: null, age: null, place: null });
    }
  });

  test("an age of '-' is missing", () => {
    expect(
      card(buildOrientation(withWritten(noGeoData(), { age: "-" })), "about")
        .age,
    ).toBeNull();
  });

  test("a date known only as a period shows the period", () => {
    const input = withWritten(unknownDate(), {
      written: {
        text: "建治年間",
        sortDate: null,
        precision: "unknown",
        leapMonth: false,
      },
    });
    expect(card(buildOrientation(input), "about").written).toEqual({
      western: null,
      era: "建治年間",
    });
  });
});

describe("map card", () => {
  test("only the writing place when the recipient's home is unknown", () => {
    const map = card(buildOrientation(nyosetsu()), "map");
    expect(map.title).toBe("在哪裡寫的");
    expect(map.frame).toBe("kanto");
    expect(map.points).toEqual([
      expect.objectContaining({
        name: "一谷",
        role: "written",
        label: "一谷",
        sub: "本篇在這裡執筆",
      }),
    ]);
    expect(map.sendTo).toEqual([]);
    expect(map.sources).toEqual(["大詞典「如說修行抄」"]);
  });

  test("a Minobu letter points to the recipient's home", () => {
    const map = card(buildOrientation(minobuToNanjo()), "map");
    expect(map.title).toBe("在哪裡寫的・寄到哪裡");
    expect(map.frame).toBe("minobu");
    expect(map.sendTo).toEqual(["南條時光"]);
    expect(map.points).toEqual([
      expect.objectContaining({ name: "身延", role: "written" }),
      expect.objectContaining({
        name: "上野",
        role: "sendTo",
        label: "寄到 南條時光",
        sub: "上野",
      }),
    ]);
    expect(map.sources).toEqual([
      "大詞典「上野殿御返事」",
      "大詞典「南條時光」",
    ]);
  });

  test("area home is labelled as a region", () => {
    const map = card(buildOrientation(minobuToTakahashi()), "map");
    expect(map.points[1]).toMatchObject({
      name: "駿河國",
      role: "sendTo",
      scale: "area",
      sub: "駿河國一帶",
    });
  });

  test("two recipients same home draw once", () => {
    const map = card(buildOrientation(minobuToIkegamiBrothers()), "map");
    const sendTo = map.points.filter((p) => p.role === "sendTo");
    expect(sendTo).toEqual([
      expect.objectContaining({
        name: "池上",
        label: "寄到 池上宗仲、池上宗長",
      }),
    ]);
    expect(map.frame).toBe("kanto");
  });

  test("at most two destinations", () => {
    const input = minobuToNanjo();
    input.gosho.recipientPeople = ["南條時光", "池上宗仲", "高橋入道"];
    const map = card(buildOrientation(input), "map");
    expect(
      map.points.filter((p) => p.role === "sendTo").map((p) => p.name),
    ).toEqual(["上野", "池上"]);
  });

  test("a home outside its period or at the writing place is skipped", () => {
    const input = minobuToNanjo();
    input.people = [
      {
        name: "南條時光",
        homes: [
          { place: "上野", source: "詞典：南條時光", from: "1280", to: "1282" },
        ],
      },
    ];
    expect(card(buildOrientation(input), "map").title).toBe("在哪裡寫的");
    input.people = [
      {
        name: "南條時光",
        homes: [{ place: "身延", source: "詞典：測試", from: "", to: "" }],
      },
    ];
    expect(card(buildOrientation(input), "map").title).toBe("在哪裡寫的");
  });

  test("letter without a known home shows one point", () => {
    const map = card(buildOrientation(minobuToShijoKingo()), "map");
    expect(map.title).toBe("在哪裡寫的");
    expect(map.points.map((p) => p.name)).toEqual(["身延"]);
  });

  test("events near the writing place are not drawn", () => {
    const input = withWritten(nyosetsu(), {
      written: {
        text: "文永8年9月21日",
        sortDate: "1271-09-21",
        precision: "day",
        leapMonth: false,
      },
      writtenAt: { place: "依智", source: "詞典：測試" },
    });
    expect(
      card(buildOrientation(input), "map").points.map((p) => p.name),
    ).toEqual(["依智"]);
  });

  test("a stay left shortly before writing is not drawn", () => {
    const input = withWritten(nyosetsu(), {
      written: {
        text: "文永8年11月5日",
        sortDate: "1271-11-05",
        precision: "day",
        leapMonth: false,
      },
      writtenAt: { place: "塚原三昧堂", source: "詞典：測試" },
    });
    const map = card(buildOrientation(input), "map");
    expect(map.points.map((p) => p.name)).toEqual(["塚原三昧堂"]);
    expect(map.sources).toEqual(["大詞典「測試」"]);
  });
});

describe("time card", () => {
  test("time card band and rows for nyosetsu", () => {
    const time = card(buildOrientation(nyosetsu()), "time");
    expect(time.band).toEqual({
      label: "佐渡流罪",
      from: expect.closeTo(1271.77, 2),
      to: expect.closeTo(1274.2, 2),
    });
    expect(time.marker).toBeCloseTo(1273.33, 2);
    expect(
      time.rows.filter((r) => r.kind !== "gosho").map((r) => r.text),
    ).toEqual([
      "佐渡流罪",
      "移到塚原三昧堂",
      "塚原問答",
      "移到一谷",
      "〈如說修行抄〉",
      "佐渡流罪結束",
    ]);
    expect(time.rows.find((r) => r.kind === "current")).toMatchObject({
      date: "1273.5",
      note: "同一個月還寫了〈諸法實相抄〉",
    });
    expect(time.sources).toEqual([
      "大詞典「佐渡流罪」",
      "大詞典「塚原三昧堂」",
      "大詞典「塚原問答」",
      "大詞典「一谷」",
    ]);
  });

  test("keeps the five events nearest the writing date", () => {
    const input = nyosetsu();
    input.events = [
      ...EVENTS,
      {
        name: "二月騷動",
        label: "二月騷動",
        date: "1272-02",
        dateEnd: "",
        place: null,
        withDaishonin: false,
        source: "詞典：二月騷動",
      },
    ];
    const time = card(buildOrientation(input), "time");
    expect(
      time.rows.filter((r) => r.kind !== "gosho").map((r) => r.text),
    ).toEqual([
      "移到塚原三昧堂",
      "塚原問答",
      "二月騷動",
      "移到一谷",
      "〈如說修行抄〉",
      "佐渡流罪結束",
    ]);
  });

  test("lists the four nearest other works with links", () => {
    const time = card(buildOrientation(nyosetsu()), "time");
    expect(
      time.rows
        .filter((r) => r.kind === "gosho")
        .map((r) => [r.date, r.text, r.href]),
    ).toEqual([
      ["1272.3.20", "〈佐渡御書〉", "/r/032/x"],
      ["1273.4.25", "〈觀心本尊抄〉", "/r/038/x"],
      ["1273.閏5.11", "〈顯佛未來記〉", "/r/043/x"],
      ["1273.8.15", "〈經王殿御返事〉", "/r/045/x"],
    ]);
    expect(time.moreThisYear).toBe(0);
  });

  test("shows a letter listed twice under the same title and date once", () => {
    const input = nyosetsu();
    input.others = [
      ...input.others,
      {
        id: "410",
        title: "佐渡御書",
        sortDate: "1272-03-20",
        precision: "day",
        leapMonth: false,
        href: "/r/410/x",
      },
      {
        id: "411",
        title: "如說修行抄",
        sortDate: "1273-05-01",
        precision: "month",
        leapMonth: false,
        href: "/r/411/x",
      },
    ];
    const time = card(buildOrientation(input), "time");
    expect(
      time.rows.filter((r) => r.text === "〈佐渡御書〉").map((r) => r.href),
    ).toEqual(["/r/032/x"]);
    expect(time.rows.filter((r) => r.text === "〈如說修行抄〉")).toHaveLength(
      1,
    );
    expect(time.rows.find((r) => r.kind === "current")!.note).toBe(
      "同一個月還寫了〈諸法實相抄〉",
    );
    expect(time.moreThisYear).toBe(0);
  });

  test("leap month is not same month", () => {
    const time = card(buildOrientation(nyosetsu()), "time");
    const current = time.rows.find((r) => r.kind === "current")!;
    expect(current.note).not.toContain("顯佛未來記");
    expect(time.rows.map((r) => r.text)).toContain("〈顯佛未來記〉");
  });

  test("same month needs month precision on both works", () => {
    const input = withWritten(nyosetsu(), {
      written: {
        text: "文永10年",
        sortDate: "1273-01-01",
        precision: "year",
        leapMonth: false,
      },
    });
    const time = card(buildOrientation(input), "time");
    expect(time.rows.find((r) => r.kind === "current")?.note).toBeUndefined();
  });

  test("counts the works of the same year that are not listed", () => {
    const input = nyosetsu();
    input.others = [
      ...SADO_WORKS,
      ...["01-10", "02-10", "11-10", "12-10"].map((md, i) => ({
        id: `9${i}`,
        title: `測試篇${i}`,
        sortDate: `1273-${md}`,
        precision: "day",
        leapMonth: false,
        href: `/r/9${i}/x`,
      })),
    ];
    const time = card(buildOrientation(input), "time");
    expect(
      time.rows.filter((r) => r.kind === "gosho").map((r) => r.text),
    ).toEqual([
      "〈測試篇1〉",
      "〈觀心本尊抄〉",
      "〈顯佛未來記〉",
      "〈經王殿御返事〉",
    ]);
    expect(time.moreThisYear).toBe(3);
  });

  test("a work known only to the year is counted, not listed, when that year has dated rows", () => {
    const input = nyosetsu();
    input.others = [
      ...SADO_WORKS,
      {
        id: "099",
        title: "年份篇",
        sortDate: "1273-01-01",
        precision: "year",
        leapMonth: false,
        href: "/r/099/x",
      },
    ];
    const time = card(buildOrientation(input), "time");
    expect(
      time.rows.filter((r) => r.kind === "gosho").map((r) => r.text),
    ).toEqual([
      "〈佐渡御書〉",
      "〈觀心本尊抄〉",
      "〈顯佛未來記〉",
      "〈經王殿御返事〉",
    ]);
    expect(time.moreThisYear).toBe(1);
  });

  test("a work known only to the month gives way to a farther row dated to the day in that month", () => {
    const input = nyosetsu();
    input.others = [
      ...SADO_WORKS,
      {
        id: "099",
        title: "月份篇",
        sortDate: "1273-08-01",
        precision: "month",
        leapMonth: false,
        href: "/r/099/x",
      },
    ];
    const time = card(buildOrientation(input), "time");
    expect(
      time.rows.filter((r) => r.kind === "gosho").map((r) => r.text),
    ).toEqual([
      "〈佐渡御書〉",
      "〈觀心本尊抄〉",
      "〈顯佛未來記〉",
      "〈經王殿御返事〉",
    ]);
    expect(time.moreThisYear).toBe(1);
  });

  test("a work known only to the year is listed when nothing else falls in that year", () => {
    const input = withWritten(nyosetsu(), {
      written: {
        text: "文永7年6月",
        sortDate: "1270-06-01",
        precision: "month",
        leapMonth: false,
      },
      writtenAt: { place: "鎌倉", source: "詞典：測試" },
    });
    input.others = [
      {
        id: "099",
        title: "年份篇",
        sortDate: "1269-01-01",
        precision: "year",
        leapMonth: false,
        href: "/r/099/x",
      },
    ];
    const time = card(buildOrientation(input), "time");
    expect(time.rows[0]).toEqual({
      date: "1269",
      text: "〈年份篇〉",
      kind: "gosho",
      href: "/r/099/x",
    });
  });

  test("an event, a stay and this work say which part of the date is unknown", () => {
    const input = nyosetsu();
    input.events = [
      ...EVENTS,
      {
        name: "年份事件",
        label: "年份事件",
        date: "1273",
        dateEnd: "",
        place: null,
        withDaishonin: false,
        source: "詞典：年份事件",
      },
      {
        name: "月份事件",
        label: "月份事件",
        date: "1273-04",
        dateEnd: "",
        place: null,
        withDaishonin: false,
        source: "詞典：月份事件",
      },
      {
        name: "同月事件",
        label: "同月事件",
        date: "1273-05-20",
        dateEnd: "",
        place: null,
        withDaishonin: false,
        source: "詞典：同月事件",
      },
    ];
    input.others = [
      ...SADO_WORKS,
      {
        id: "099",
        title: "一谷篇",
        sortDate: "1272-04-10",
        precision: "day",
        leapMonth: false,
        href: "/r/099/x",
      },
    ];
    const time = card(buildOrientation(input), "time");
    const row = (text: string) => time.rows.find((r) => r.text === text);
    expect(row("年份事件")).toMatchObject({
      date: "1273",
      dateNote: "（月日不詳）",
    });
    expect(row("月份事件")).toMatchObject({
      date: "1273.4",
      dateNote: "（日不詳）",
    });
    expect(row("移到一谷")).toMatchObject({
      date: "1272.4",
      dateNote: "（日不詳）",
    });
    expect(row("〈如說修行抄〉")).toMatchObject({
      date: "1273.5",
      dateNote: "（日不詳）",
      note: "同一個月還寫了〈諸法實相抄〉",
    });
    expect(row("同月事件")?.dateNote).toBeUndefined();
  });

  test("a date known to the month is not marked when only a leap month of it has days", () => {
    const time = card(buildOrientation(nyosetsu()), "time");
    expect(
      time.rows.find((r) => r.kind === "current")?.dateNote,
    ).toBeUndefined();
  });

  test("band comes from a stay when no event covers the date", () => {
    const time = card(buildOrientation(minobuToNanjo()), "time");
    expect(time.band?.label).toBe("身延");
    expect(time.rows.map((r) => r.text)).toEqual([
      "移到身延",
      "熱原法難",
      "〈上野殿御返事〉",
    ]);
    expect(time.sources).toEqual(["大詞典「身延」", "大詞典「熱原法難」"]);
  });

  test("without a band the window is two years either side", () => {
    const input = withWritten(nyosetsu(), {
      written: {
        text: "文永7年6月",
        sortDate: "1270-06-01",
        precision: "month",
        leapMonth: false,
      },
      writtenAt: { place: "鎌倉", source: "詞典：測試" },
    });
    input.others = [];
    const time = card(buildOrientation(input), "time");
    expect(time.band).toBeNull();
    expect(time.rows.map((r) => r.text)).toEqual([
      "〈如說修行抄〉",
      "龍口法難",
      "移到依智",
      "佐渡流罪",
      "移到塚原三昧堂",
      "塚原問答",
    ]);
  });
});

describe("progress card", () => {
  test("first reading has no recap", () => {
    const progress = card(buildOrientation(kaimokuReading1()), "progress");
    expect(progress.previous).toBeNull();
    expect(progress.todayLabels).toEqual(["三德", "儒家與外道", "內道"]);
  });

  test("reading 4 recaps reading 3", () => {
    const progress = card(buildOrientation(kaimokuReading4()), "progress");
    expect(progress).toEqual({
      kind: "progress",
      total: 5,
      current: 4,
      done: [true, true, true, false, false],
      previous: {
        title: "爾前經說二乘不能成佛",
        labels: ["二乘作佛", "爾前諸經的說法", "四十多年只有指責"],
        lastLabel: "四十多年只有指責",
        lastSummary: "四十多年只有指責的摘要。",
      },
      todayLabels: ["前後矛盾", "多寶如來的證明", "諸佛的舌相"],
    });
  });

  test("readings after today are never marked done", () => {
    const input = kaimokuReading4();
    input.readings = input.readings.map((r) => ({ ...r, done: true }));
    expect(card(buildOrientation(input), "progress").done).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
  });
});

describe("path card", () => {
  test("lists today's outline with pages", () => {
    const path = card(buildOrientation(nyosetsu()), "path");
    expect(path.stations).toHaveLength(6);
    expect(path.stations[0]).toEqual({
      label: "如說修行的人必遭難",
      pages: "第2冊 第1頁",
    });
  });

  test("is left out when the reading has no outline", () => {
    const input = nyosetsu();
    input.readings = [{ ...input.readings[0]!, outline: [] }];
    expect(buildOrientation(input).map((c) => c.kind)).not.toContain("path");
  });
});
