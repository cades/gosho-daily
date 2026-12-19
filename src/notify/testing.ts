import type { BadgeMessage, ReadingMessage } from "./types";

export const links = {
  read: "https://gosho.example/r/901",
  readInTelegram: "https://gosho.example/telegram?to=%2Fr%2F901",
};

export const emailLinks = {
  settings: "https://gosho.example/settings",
  stopEmail: "https://gosho.example/a/TOKEN",
  stopEmailOneClick: "https://gosho.example/a/TOKEN/one-click",
};

export function ctx(overrides: Partial<ReadingMessage> = {}): ReadingMessage {
  return {
    kind: "NEW_READING",
    gosho: {
      title: "如說修行抄",
      recipient: "最蓮法師",
      writtenText: "文永10年5月",
      age: "52歲",
    },
    reading: { seq: 1, total: 1, minutes: { vernacular: 4, both: 9 } },
    routeChange: null,
    links,
    emailLinks,
    ...overrides,
  };
}

export function badgeCtx(overrides: Partial<BadgeMessage> = {}): BadgeMessage {
  return {
    kind: "BADGE",
    badges: [{ title: "第一步", description: "讀完第一段" }],
    links: {
      badges: "https://gosho.example/badges",
      badgesInTelegram: "https://gosho.example/telegram?to=%2Fbadges",
    },
    emailLinks,
    ...overrides,
  };
}
