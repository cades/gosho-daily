import { describe, expect, test } from "vitest";

import { writtenFrom } from "./era";
import { fakeGoshoPage } from "./fixtures/page";
import { pageParagraphs } from "./paragraphs";
import { goshoPageUrl, parseGoshoPage, volumeNumber } from "./sgilibrary";

describe("writtenFrom", () => {
  test("converts the era year and keeps month and day as written", () => {
    expect(writtenFrom("文永9年3月20日")).toEqual({
      text: "文永9年3月20日",
      sortDate: "1272-03-20",
      precision: "day",
      leapMonth: false,
    });
  });

  test("元年 is the first year, and a month alone is month precision", () => {
    expect(writtenFrom("弘長元年6月")).toMatchObject({
      sortDate: "1261-06",
      precision: "month",
    });
    expect(writtenFrom("建治3年")).toMatchObject({
      sortDate: "1277",
      precision: "year",
    });
  });

  test("a leap month is marked", () => {
    expect(writtenFrom("弘安3年閏7月1日")).toMatchObject({
      sortDate: "1280-07-01",
      leapMonth: true,
    });
  });

  test("an unknown date keeps its text and sorts nowhere", () => {
    expect(writtenFrom("不詳")).toEqual({
      text: "不詳",
      sortDate: null,
      precision: "unknown",
      leapMonth: false,
    });
    expect(writtenFrom(null).text).toBe("");
  });
});

describe("pageParagraphs", () => {
  test("pairs classical and vernacular line by line", () => {
    expect(pageParagraphs("甲\n　　乙", "子\n　　丑")).toEqual([
      { classical: "甲", vernacular: "子" },
      { classical: "　　乙", vernacular: "　　丑" },
    ]);
  });

  test("keeps the page whole when the lines do not pair up", () => {
    expect(pageParagraphs("甲\n乙", "子")).toEqual([
      { classical: "甲\n乙", vernacular: "子" },
    ]);
  });

  test("an empty page has no paragraphs", () => {
    expect(pageParagraphs("", "")).toEqual([]);
  });
});

describe("parseGoshoPage", () => {
  const html = fakeGoshoPage({
    volume: "1",
    page: 36,
    number: "004",
    title: "測試篇",
    date: "弘長元年6月",
    age: "40歲",
    recipient: "-",
    first: 35,
    last: 37,
    classical: ["文言一", "　　文言二"],
    vernacular: ["白話一", "　　白話二"],
    next: 37,
  });

  test("reads the title, number, date and both texts", () => {
    expect(parseGoshoPage(html)).toMatchObject({
      volume: "1",
      page: 36,
      number: "004",
      title: "測試篇",
      date: "弘長元年6月",
      age: "40歲",
      recipient: null,
      classical: "文言一\n　　文言二",
      vernacular: "白話一\n　　白話二",
      letterRange: { first: 35, last: 37 },
      next: { volume: "1", page: 37 },
    });
  });

  test("別冊 is volume 7, and its address keeps the name", () => {
    expect(volumeNumber("別冊")).toBe(7);
    expect(goshoPageUrl({ volume: "別冊", page: 2 })).toBe(
      "https://cht.sgilibrary.org/letter_detail/2?volumes=%E5%88%A5%E5%86%8A",
    );
  });
});
