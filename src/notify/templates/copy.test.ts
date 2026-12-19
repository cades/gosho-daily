import { describe, expect, test } from "vitest";

import { opening, sageAge, writtenYear } from "./copy";

describe("opening", () => {
  test.each([
    ["富木常忍", "📮 一封寫給富木常忍的信"],
    ["日眼女（四條賴基之妻）", "📮 一封寫給日眼女（四條賴基之妻）的信"],
    ["對告眾不明", "📮 一封收信人不詳的信"],
    ["對告眾不詳", "📮 一封收信人不詳的信"],
    ["-", "📜 今天的御書"],
    ["", "📜 今天的御書"],
  ])("%s", (recipient, expected) => {
    expect(opening(recipient)).toBe(expected);
  });
});

describe("writtenYear", () => {
  test.each([
    ["建治2年12月13日", "建治2年"],
    ["建長7年", "建長7年"],
    ["弘安元年閏10月19日", "弘安元年"],
    ["建治2年或3年5月10日", "建治2年或3年"],
    ["建治2年（或3年）1月24日", "建治2年（或3年）"],
    ["弘安2年或同3年之1月21日", "弘安2年或同3年"],
    ["正元2年2月或3月", "正元2年"],
    ["建治、弘安期", "建治、弘安期"],
    ["正元元年春", "正元元年春"],
    ["執筆年不明", null],
    ["-", null],
  ])("%s", (text, expected) => {
    expect(writtenYear(text)).toBe(expected);
  });
});

describe("sageAge", () => {
  test.each([
    ["56歲", "大聖人 56 歲"],
    ["55歲或56歲", "大聖人 55 歲或 56 歲"],
    ["55或56歲", "大聖人 55 或 56 歲"],
    ["53歲至57歲間", "大聖人 53 歲至 57 歲間"],
    ["56歲（代下山之子因幡法師日永作）", "大聖人 56 歲"],
    ["59歲＊", "大聖人 59 歲"],
    ["-", null],
    ["", null],
  ])("%s", (age, expected) => {
    expect(sageAge(age)).toBe(expected);
  });
});
