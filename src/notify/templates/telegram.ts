import type { BadgeMessage, MessageContext, ReadingMessage } from "../types";
import {
  BADGES_BUTTON,
  BADGE_HEADLINE,
  READ_BUTTON,
  badgeLine,
  factsLine,
  invitation,
  minutesLine,
  opening,
  readingPosition,
  reminderLines,
  routeChangeLine,
} from "./copy";

export type TelegramButton =
  | { text: string; url: string }
  | { text: string; web_app: { url: string } };

export type TelegramMessage = {
  text: string;
  buttons: TelegramButton[][];
};

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function titleLine(message: ReadingMessage): string {
  const title = `<b>〈${escapeHtml(message.gosho.title)}〉</b>`;
  return `${title}${readingPosition(message) ?? ""}`;
}

function newReadingText(message: ReadingMessage): string {
  const facts = factsLine(message);
  const letter = [
    titleLine(message),
    ...(facts ? [escapeHtml(facts)] : []),
  ].join("\n");
  const routeChange = routeChangeLine(message);
  return [
    escapeHtml(opening(message.gosho.recipient)),
    letter,
    escapeHtml(`${minutesLine(message)}\n${invitation(message)}`),
    ...(routeChange ? [escapeHtml(routeChange)] : []),
  ].join("\n\n");
}

function renderBadges(message: BadgeMessage): TelegramMessage {
  const stamps = message.badges.map((badge) => escapeHtml(badgeLine(badge)));
  return {
    text: [BADGE_HEADLINE, stamps.join("\n")].join("\n\n"),
    buttons: [
      [
        {
          text: BADGES_BUTTON,
          web_app: { url: message.links.badgesInTelegram },
        },
      ],
    ],
  };
}

export function renderTelegram(message: MessageContext): TelegramMessage {
  if (message.kind === "BADGE") return renderBadges(message);
  return {
    text:
      message.kind === "REMINDER"
        ? reminderLines(message).map(escapeHtml).join("\n\n")
        : newReadingText(message),
    buttons: [
      [{ text: READ_BUTTON, web_app: { url: message.links.readInTelegram } }],
    ],
  };
}
