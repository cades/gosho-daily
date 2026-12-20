import { describe, expect, test } from "vitest";

import { badgeCtx, ctx, links } from "../testing";
import { inExternalBrowser, renderLine } from "./line";

const texts = (message: ReturnType<typeof renderLine>) =>
  message.contents.body.contents.map((line) => line.text);
const button = (message: ReturnType<typeof renderLine>) =>
  message.contents.footer.contents[0]!.action;

describe("renderLine", () => {
  test("a new reading opens with its recipient, then title, facts and an invitation", () => {
    const message = renderLine(
      ctx({
        gosho: {
          ...ctx().gosho,
          title: "四條金吾殿御返事",
          recipient: "四條金吾",
          writtenText: "建治3年7月",
          age: "56歲",
        },
        reading: { seq: 2, total: 5, minutes: { vernacular: 4, both: 9 } },
      }),
    );
    const [first, title, facts, invite, ...rest] = texts(message);
    expect(first).toBe("📮 一封寫給四條金吾的信");
    expect(title).toBe("〈四條金吾殿御返事〉（第 2 段／共 5 段）");
    expect(facts).toBe("建治3年，大聖人 56 歲");
    expect(invite!.split("\n")[0]).toBe("白話文約 4 分鐘，文白都讀約 9 分鐘");
    expect(rest).toEqual([]);
    expect(message.altText).toBe(
      "📮 一封寫給四條金吾的信\n〈四條金吾殿御返事〉（第 2 段／共 5 段）",
    );
  });

  test("the button opens the reading in the phone's browser", () => {
    expect(button(renderLine(ctx()))).toEqual({
      type: "uri",
      label: "讀這段",
      uri: `${links.read}?openExternalBrowser=1`,
    });
  });

  test("with a LIFF app, the button opens the page inside LINE", () => {
    expect(button(renderLine(ctx(), { liffId: "1657123456-AbCdEfGh" })).uri).toBe(
      "https://liff.line.me/1657123456-AbCdEfGh?to=%2Fr%2F901",
    );
    expect(
      button(renderLine(badgeCtx(), { liffId: "1657123456-AbCdEfGh" })).uri,
    ).toBe("https://liff.line.me/1657123456-AbCdEfGh?to=%2Fbadges");
  });

  test("a reminder is two short lines with the same button", () => {
    const message = renderLine(
      ctx({ kind: "REMINDER", reminderNumber: 1, routeChange: { from: "甲", to: "乙" } }),
    );
    expect(texts(message)).toHaveLength(2);
    expect(texts(message)[0]).toMatch(/^📬 〈/);
    expect(button(message).label).toBe("讀這段");
  });

  test("a route change is announced after the invitation", () => {
    const lines = texts(renderLine(ctx({ routeChange: { from: "甲", to: "乙" } })));
    expect(lines.at(-1)).toBe("🎉 〈甲〉走完了！接下來是〈乙〉。");
  });

  test("badges list each stamp and link to the badges page", () => {
    const message = renderLine(badgeCtx());
    expect(texts(message)).toEqual(["🏅 蓋到新的章", "第一步：讀完第一段"]);
    expect(button(message)).toMatchObject({
      label: "看獎章",
      uri: "https://gosho.example/badges?openExternalBrowser=1",
    });
  });

  test("a long notification text is cut to fit", () => {
    const many = Array.from({ length: 60 }, (_, i) => ({
      title: `章${i}`,
      description: "說明".repeat(10),
    }));
    const { altText } = renderLine(badgeCtx({ badges: many }));
    expect(altText.length).toBe(400);
    expect(altText.endsWith("…")).toBe(true);
  });
});

describe("inExternalBrowser", () => {
  test("keeps the link's own query", () => {
    expect(inExternalBrowser("https://a.example/x?to=%2Fbadges")).toBe(
      "https://a.example/x?to=%2Fbadges&openExternalBrowser=1",
    );
  });
});
