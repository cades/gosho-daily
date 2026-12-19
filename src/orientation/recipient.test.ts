import { describe, expect, test } from "vitest";

import { recipientBesideTitle } from "./recipient";

describe("the recipient shown next to a title", () => {
  test.each([
    ["致北條時宗書", "北條時宗"],
    ["致平左衛門尉賴綱書", "平賴綱"],
    ["覆貞重書", "貞重大人"],
    ["致極樂寺良觀書", "良觀法師忍性"],
    ["致淨顯法師義淨法師書", "淨顯法師、義淨法師"],
  ])("%s already names %s", (title, recipient) => {
    expect(recipientBesideTitle(title, recipient)).toBeNull();
  });

  test.each([
    ["佐渡書", "弟子檀那"],
    ["覆富木書其三", "富木常忍"],
    ["致一谷居士書", "一谷居士之妻"],
    ["讚歎故阿佛法師書", "阿佛法師之緣者"],
    ["致淨顯法師書", "淨顯法師、義淨法師"],
  ])("%s does not say it was written to %s", (title, recipient) => {
    expect(recipientBesideTitle(title, recipient)).toBe(recipient);
  });

  test("an unknown recipient is never shown", () => {
    expect(recipientBesideTitle("願望佛國事", "對告眾不明")).toBeNull();
  });
});
