import type { OrientationInput } from "./build";

type Place = OrientationInput["places"][number];
type Other = OrientationInput["others"][number];
type Reading = OrientationInput["readings"][number];

function place(
  name: string,
  lonLat: [number, number],
  scale: Place["scale"],
  stays: [string, string][] = [],
): Place {
  return {
    name,
    aliases: [],
    lon: lonLat[0],
    lat: lonLat[1],
    scale,
    stays: stays.map(([from, to]) => ({ from, to, source: `詞典：${name}` })),
  };
}

export const PLACES: Place[] = [
  place("依智", [139.36, 35.47], "point", [["1271-09-12", "1271-10-10"]]),
  place("塚原三昧堂", [138.34, 37.99], "point", [["1271-11-01", "1272-04"]]),
  place("一谷", [138.36, 38.04], "point", [["1272-04", "1274-03"]]),
  place("身延", [138.43, 35.38], "point", [["1274-05", "1282-09"]]),
  place("上野", [138.58, 35.29], "point"),
  place("池上", [139.7, 35.58], "point"),
  place("龍口", [139.49, 35.31], "point"),
  place("佐渡", [138.4, 38.0], "area"),
  place("駿河國", [138.4, 35.1], "area"),
  place("鎌倉", [139.55, 35.32], "area"),
  place("壹岐", [129.72, 33.8], "point"),
];

function event(
  name: string,
  date: string,
  place: string | null,
  withDaishonin: boolean,
  dateEnd = "",
) {
  return {
    name,
    label: name,
    date,
    dateEnd,
    place,
    withDaishonin,
    source: `詞典：${name}`,
  };
}

export const EVENTS: OrientationInput["events"] = [
  event("龍口法難", "1271-09-12", "龍口", true),
  event("佐渡流罪", "1271-10-10", "佐渡", true, "1274-03-13"),
  event("塚原問答", "1272-01-16", "塚原三昧堂", true),
  event("文永之役", "1274", "壹岐", false),
  event("熱原法難", "1278", null, false),
];

export const PEOPLE: OrientationInput["people"] = [
  {
    name: "南條時光",
    homes: [{ place: "上野", source: "詞典：南條時光", from: "", to: "" }],
  },
  {
    name: "池上宗仲",
    homes: [{ place: "池上", source: "詞典：池上宗仲", from: "", to: "" }],
  },
  {
    name: "池上宗長",
    homes: [{ place: "池上", source: "詞典：池上宗長", from: "", to: "" }],
  },
  {
    name: "高橋入道",
    homes: [{ place: "駿河國", source: "詞典：高橋入道", from: "", to: "" }],
  },
];

function other(
  id: string,
  title: string,
  sortDate: string,
  precision = "day",
  leapMonth = false,
): Other {
  return { id, title, sortDate, precision, leapMonth, href: `/r/${id}/x` };
}

export const SADO_WORKS: Other[] = [
  other("030", "開目抄", "1272-02-01", "month"),
  other("031", "生死一大事血脈抄", "1272-02-11"),
  other("032", "佐渡御書", "1272-03-20"),
  other("038", "觀心本尊抄", "1273-04-25"),
  other("040", "諸法實相抄", "1273-05-17"),
  other("043", "顯佛未來記", "1273-05-11", "day", true),
  other("045", "經王殿御返事", "1273-08-15"),
  other("070", "種種御振舞御書", "1276-01-01", "year"),
];

function outline(...labels: string[]) {
  return labels.map((label, i) => ({
    label,
    summary: `${label}的摘要。`,
    pageLabel: `第2冊 第${i + 1}頁`,
  }));
}

const NYOSETSU_OUTLINE = outline(
  "如說修行的人必遭難",
  "三類強敵",
  "末法的修行",
  "折伏與攝受",
  "如說修行的人",
  "勸勉弟子",
);

export function nyosetsu(): OrientationInput {
  return {
    gosho: {
      id: "042",
      title: "如說修行抄",
      number: "042",
      recipient: "門下一同",
      age: "52歲",
      volume: 2,
      written: {
        text: "文永10年5月",
        sortDate: "1273-05-01",
        precision: "month",
        leapMonth: false,
      },
      writtenAt: { place: "一谷", source: "詞典：如說修行抄" },
      recipientPeople: [],
    },
    reading: { seq: 1, total: 1, pageLabel: "第2冊 第1～8頁", minutes: 10 },
    readings: [{ seq: 1, title: null, done: false, outline: NYOSETSU_OUTLINE }],
    places: PLACES,
    events: EVENTS,
    people: PEOPLE,
    others: SADO_WORKS,
  };
}

const KAIMOKU_READINGS: Omit<Reading, "done">[] = [
  {
    seq: 1,
    title: "應當尊敬的主師親",
    outline: outline("三德", "儒家與外道", "內道"),
  },
  {
    seq: 2,
    title: "五重相對",
    outline: outline("內外相對", "大小相對", "權實相對"),
  },
  {
    seq: 3,
    title: "爾前經說二乘不能成佛",
    outline: outline("二乘作佛", "爾前諸經的說法", "四十多年只有指責"),
  },
  {
    seq: 4,
    title: "法華經說二乘作佛",
    outline: outline("前後矛盾", "多寶如來的證明", "諸佛的舌相"),
  },
  { seq: 5, title: "久遠實成", outline: outline("始成正覺", "久遠實成") },
];

function kaimoku(seq: number, doneThrough: number): OrientationInput {
  return {
    gosho: {
      id: "030",
      title: "開目抄",
      number: "030",
      recipient: "門下一同",
      age: "51歲",
      volume: 1,
      written: {
        text: "文永9年2月",
        sortDate: "1272-02-01",
        precision: "month",
        leapMonth: false,
      },
      writtenAt: { place: "塚原三昧堂", source: "詞典：開目抄" },
      recipientPeople: [],
    },
    reading: {
      seq,
      total: KAIMOKU_READINGS.length,
      pageLabel: `第1冊 第${seq * 10}～${seq * 10 + 9}頁`,
      minutes: 12,
    },
    readings: KAIMOKU_READINGS.map((r) => ({
      ...r,
      done: r.seq <= doneThrough,
    })),
    places: PLACES,
    events: EVENTS,
    people: PEOPLE,
    others: SADO_WORKS.filter((w) => w.id !== "030"),
  };
}

export function kaimokuReading1(): OrientationInput {
  return kaimoku(1, 0);
}

export function kaimokuReading4(): OrientationInput {
  return kaimoku(4, 3);
}

function minobuLetter(
  recipient: string,
  recipientPeople: string[],
): OrientationInput {
  return {
    gosho: {
      id: "200",
      title: "上野殿御返事",
      number: "200",
      recipient,
      age: "57歲",
      volume: 5,
      written: {
        text: "弘安元年4月1日",
        sortDate: "1278-04-01",
        precision: "day",
        leapMonth: false,
      },
      writtenAt: { place: "身延", source: "詞典：上野殿御返事" },
      recipientPeople,
    },
    reading: { seq: 1, total: 1, pageLabel: "第5冊 第100～101頁", minutes: 3 },
    readings: [
      { seq: 1, title: null, done: false, outline: outline("供養", "信心") },
    ],
    places: PLACES,
    events: EVENTS,
    people: PEOPLE,
    others: [],
  };
}

export function minobuToNanjo(): OrientationInput {
  return minobuLetter("南條時光", ["南條時光"]);
}

export function minobuToIkegamiBrothers(): OrientationInput {
  return minobuLetter("池上宗仲、池上宗長", ["池上宗仲", "池上宗長"]);
}

export function minobuToTakahashi(): OrientationInput {
  return minobuLetter("高橋入道", ["高橋入道"]);
}

export function minobuToShijoKingo(): OrientationInput {
  return minobuLetter("四條金吾", []);
}

export function noGeoData(): OrientationInput {
  const input = nyosetsu();
  return {
    ...input,
    gosho: { ...input.gosho, writtenAt: null },
    places: [],
    events: [],
    people: [],
  };
}

export function unknownDate(): OrientationInput {
  const input = nyosetsu();
  return {
    ...input,
    gosho: {
      ...input.gosho,
      written: {
        text: "不詳",
        sortDate: null,
        precision: "unknown",
        leapMonth: false,
      },
    },
  };
}
