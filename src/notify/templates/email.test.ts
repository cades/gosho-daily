import { describe, expect, test } from "vitest";

import { badgeCtx, ctx, emailLinks, links } from "../testing";
import { renderEmail, renderVerificationEmail } from "./email";

describe("renderEmail subjects", () => {
  test.each([
    ["a single-reading gosho", ctx(), "今天的御書：〈如說修行抄〉"],
    [
      "one reading of several",
      ctx({
        reading: { seq: 2, total: 5, minutes: { vernacular: 6, both: 11 } },
      }),
      "今天的御書：〈如說修行抄〉（第 2 段／共 5 段）",
    ],
    [
      "a reminder",
      ctx({ kind: "REMINDER", reminderNumber: 1 }),
      "〈如說修行抄〉還放在這裡",
    ],
    [
      "new stamps",
      badgeCtx({
        badges: [
          { title: "第一步", description: "讀完第一段" },
          { title: "開目抄", description: "讀完〈開目抄〉全部 19 段" },
        ],
      }),
      "蓋到新的章：第一步、開目抄",
    ],
  ])("%s", (_, message, subject) => {
    expect(renderEmail(message).subject).toBe(subject);
  });
});

describe("renderEmail for a new reading", () => {
  const message = ctx({
    gosho: {
      title: "四條金吾殿御返事",
      recipient: "四條金吾",
      writtenText: "建治3年7月",
      age: "56歲",
    },
    routeChange: { from: "第一條路", to: "佐渡時期" },
  });

  test("the text part says what the Telegram message says, then the read link", () => {
    const { text } = renderEmail(message);
    expect(text).toContain("📮 一封寫給四條金吾的信");
    expect(text).toContain("〈四條金吾殿御返事〉\n建治3年，大聖人 56 歲");
    expect(text).toContain("白話文約 4 分鐘，文白都讀約 9 分鐘");
    expect(text).toContain("🎉 〈第一條路〉走完了！接下來是〈佐渡時期〉。");
    expect(text).toContain(`讀這段：${links.read}`);
  });

  test("a long title keeps its line; the position goes under it", () => {
    const { text } = renderEmail(
      ctx({
        ...message,
        reading: { seq: 2, total: 3, minutes: { vernacular: 5, both: 10 } },
      }),
    );
    expect(text).toContain(
      "〈四條金吾殿御返事〉\n第 2 段／共 3 段\n建治3年，大聖人 56 歲",
    );
  });

  test("the HTML part has one button that opens the reading on the website", () => {
    const { html } = renderEmail(message);
    expect(html).toContain("四條金吾殿御返事");
    expect(html.match(/<a /g)).toHaveLength(3);
    expect(html).toMatch(new RegExp(`<a href="${links.read}"[^>]*>讀這段</a>`));
    expect(html).not.toContain(links.readInTelegram);
  });

  test("never mentions review status or the word 解說", () => {
    const { html, text } = renderEmail(message);
    for (const part of [html, text]) {
      expect(part).not.toContain("審稿中");
      expect(part).not.toContain("解說");
    }
  });
});

test("a reminder is the two Telegram lines and the read button", () => {
  const { html, text } = renderEmail(
    ctx({
      kind: "REMINDER",
      reminderNumber: 2,
      routeChange: { from: "甲", to: "乙" },
    }),
  );
  expect(text.split("\n\n").slice(0, 2)).toEqual([
    "📬 〈如說修行抄〉還放在這裡",
    "有空的時候打開，白話文約 4 分鐘，文白都讀約 9 分鐘 🙂",
  ]);
  expect(text).not.toContain("走完了");
  expect(html).toContain(`href="${links.read}"`);
});

test("new stamps are listed with a button to the badges page on the website", () => {
  const message = badgeCtx({
    badges: [{ title: "開目抄", description: "讀完〈開目抄〉全部 19 段" }],
  });
  const { html, text } = renderEmail(message);
  expect(text).toContain("🏅 蓋到新的章\n\n開目抄：讀完〈開目抄〉全部 19 段");
  expect(text).toContain(`看獎章：${message.links.badges}`);
  expect(html).toMatch(
    new RegExp(`<a href="${message.links.badges}"[^>]*>看獎章</a>`),
  );
  expect(html).not.toContain(message.links.badgesInTelegram);
});

test.each([
  ["a reading", ctx()],
  ["new stamps", badgeCtx()],
])(
  "%s ends with a way to stop email and a link to the settings",
  (_, message) => {
    const { html, text } = renderEmail(message);
    expect(html).toContain(`href="${emailLinks.stopEmail}"`);
    expect(html).toContain(`href="${emailLinks.settings}"`);
    expect(text).toContain(`取消 Email 通知：${emailLinks.stopEmail}`);
    expect(text).toContain(`通知設定：${emailLinks.settings}`);
  },
);

test("one-click unsubscribe headers point at the stop-email link", () => {
  expect(renderEmail(ctx()).headers).toEqual([
    { name: "List-Unsubscribe", value: `<${emailLinks.stopEmailOneClick}>` },
    { name: "List-Unsubscribe-Post", value: "List-Unsubscribe=One-Click" },
  ]);
});

test("everything in the HTML is escaped, the text part stays plain", () => {
  const { html, text, subject } = renderEmail(
    ctx({
      gosho: { ...ctx().gosho, title: "<篇>", recipient: "a&b" },
      routeChange: { from: "c<d", to: "e" },
      links: { ...links, read: "https://gosho.example/r/1?a=1&b=2" },
    }),
  );
  expect(html).toContain("&lt;篇&gt;");
  expect(html).toContain("a&amp;b");
  expect(html).toContain("c&lt;d");
  expect(html).toContain('href="https://gosho.example/r/1?a=1&amp;b=2"');
  expect(html).not.toContain("<篇>");
  expect(text).toContain("〈<篇>〉");
  expect(subject).toBe("今天的御書：〈<篇>〉");
});

test("the address check has the confirm link, no unsubscribe footer and no headers", () => {
  const url = "https://gosho.example/verify-email/abc";
  const { subject, html, text, headers } = renderVerificationEmail(url);
  expect(subject).toBe("確認用這個信箱收御書");
  expect(html).toContain(`href="${url}"`);
  expect(text).toContain(`確認這個信箱：${url}`);
  expect(text).toContain("不是你自己要設定的話，不用理這封信。");
  expect(html).not.toContain("取消 Email 通知");
  expect(headers).toEqual([]);
});
