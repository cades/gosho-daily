import { describe, expect, test } from "vitest";

import { badgeCtx, ctx, links } from "../testing";
import type { BadgeMessage, MessageContext, ReadingMessage } from "../types";
import { renderTelegram } from "./telegram";

const gosho = (overrides: Partial<ReadingMessage["gosho"]>) => ({
  ...ctx().gosho,
  ...overrides,
});

const sections = (message: MessageContext) =>
  renderTelegram(message).text.split("\n\n");

describe("renderTelegram", () => {
  test("a letter opens with its recipient, then title, facts and an invitation", () => {
    const [first, letter, invite, ...rest] = sections(
      ctx({
        gosho: gosho({
          title: "四條金吾殿御返事",
          recipient: "四條金吾",
          writtenText: "建治3年7月",
          age: "56歲",
        }),
        reading: { seq: 1, total: 1, minutes: { vernacular: 4, both: 9 } },
      }),
    );
    expect(first).toBe("📮 一封寫給四條金吾的信");
    expect(letter).toBe("<b>〈四條金吾殿御返事〉</b>\n建治3年，大聖人 56 歲");
    expect(invite.split("\n")[0]).toBe("白話文約 4 分鐘，文白都讀約 9 分鐘");
    expect(rest).toEqual([]);
  });

  test("offers only a Mini App button to read", () => {
    expect(renderTelegram(ctx()).buttons).toEqual([
      [{ text: "讀這段", web_app: { url: links.readInTelegram } }],
    ]);
  });

  test("never mentions review status or the word 解說", () => {
    const text = renderTelegram(ctx()).text;
    expect(text).not.toContain("審稿中");
    expect(text).not.toContain("解說");
  });

  test("a gosho with several readings shows the position in 段", () => {
    const [, letter] = sections(
      ctx({
        reading: { seq: 2, total: 5, minutes: { vernacular: 6, both: 11 } },
      }),
    );
    expect(letter.split("\n")[0]).toBe(
      "<b>〈如說修行抄〉</b>（第 2 段／共 5 段）",
    );
  });

  test("the facts line is left out when both year and age are missing", () => {
    const [, letter] = sections(
      ctx({ gosho: gosho({ writtenText: "-", age: "-" }) }),
    );
    expect(letter).toBe("<b>〈如說修行抄〉</b>");
  });

  test("the invitation is stable for the same reading", () => {
    const message = ctx({
      reading: { seq: 3, total: 4, minutes: { vernacular: 7, both: 12 } },
    });
    expect(sections(message)[2]).toBe(sections(message)[2]);
    expect(sections(message)[2]).toContain(
      "白話文約 7 分鐘，文白都讀約 12 分鐘",
    );
  });

  test("a reminder is two short lines with no announcements", () => {
    const text = renderTelegram(
      ctx({
        kind: "REMINDER",
        reminderNumber: 1,
        routeChange: { from: "甲", to: "乙" },
      }),
    ).text;
    expect(text).toBe(
      "📬 〈如說修行抄〉還放在這裡\n\n有空的時候打開，白話文約 4 分鐘，文白都讀約 9 分鐘 🙂",
    );
  });

  test("a new reading ends with the route change and no badges", () => {
    const message = ctx({ routeChange: { from: "路線甲", to: "路線乙" } });
    expect(sections(message).at(-1)).toBe(
      "🎉 〈路線甲〉走完了！接下來是〈路線乙〉。",
    );
    expect(renderTelegram(message).text).not.toContain("🏅 新獎章");
  });

  test("every interpolation is escaped", () => {
    const text = renderTelegram(
      ctx({
        gosho: gosho({ title: "<篇>", recipient: "a&b" }),
        routeChange: { from: "c<d", to: "e" },
      }),
    ).text;
    expect(text).toContain("&lt;篇&gt;");
    expect(text).toContain("a&amp;b");
    expect(text).toContain("c&lt;d");
  });
});

describe("renderTelegram for new stamps", () => {
  const badgeMessage = (badges: BadgeMessage["badges"]): BadgeMessage =>
    badgeCtx({ badges });

  test("a badge message lists every new stamp and opens the badges page in the Mini App", () => {
    expect(
      renderTelegram(
        badgeMessage([
          { title: "開目抄", description: "讀完〈開目抄〉全部 19 段" },
          {
            title: "第 1 冊",
            description: "讀完《御書文白並列本》第 1 冊的 43 篇",
          },
        ]),
      ),
    ).toEqual({
      text: "🏅 蓋到新的章\n\n開目抄：讀完〈開目抄〉全部 19 段\n第 1 冊：讀完《御書文白並列本》第 1 冊的 43 篇",
      buttons: [
        [
          {
            text: "看獎章",
            web_app: { url: "https://gosho.example/telegram?to=%2Fbadges" },
          },
        ],
      ],
    });
  });

  test("badge titles and descriptions are escaped", () => {
    const { text } = renderTelegram(
      badgeMessage([{ title: "a<b", description: "c&d" }]),
    );
    expect(text).toContain("a&lt;b：c&amp;d");
  });
});
