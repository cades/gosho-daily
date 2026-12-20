import { liffUrl } from "~/line/liff";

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

const MAX_ALT_TEXT = 400;

type FlexText = {
  type: "text";
  text: string;
  wrap: true;
  weight?: "bold";
  size?: "sm" | "md" | "lg";
  color?: string;
};

export type LineFlexMessage = {
  type: "flex";
  altText: string;
  contents: {
    type: "bubble";
    body: { type: "box"; layout: "vertical"; spacing: "md"; contents: FlexText[] };
    footer: {
      type: "box";
      layout: "vertical";
      contents: {
        type: "button";
        style: "primary";
        color: string;
        action: { type: "uri"; label: string; uri: string };
      }[];
    };
  };
};

const BUTTON_COLOR = "#8a5a2b";
const MUTED = "#6b6b6b";

/**
 * LINE opens links in its own browser, where the owner is not signed in.
 * This parameter asks LINE to open the phone's browser instead.
 */
export function inExternalBrowser(url: string): string {
  const parsed = new URL(url);
  parsed.searchParams.set("openExternalBrowser", "1");
  return parsed.toString();
}

export type LineRenderOptions = {
  /** When set, buttons open the app inside LINE instead of the browser. */
  liffId?: string | null;
};

function buttonUri(url: string, { liffId }: LineRenderOptions): string {
  if (!liffId) return inExternalBrowser(url);
  const { pathname, search } = new URL(url);
  return liffUrl(liffId, `${pathname}${search}`);
}

const text = (value: string, extra: Partial<FlexText> = {}): FlexText => ({
  type: "text",
  text: value,
  wrap: true,
  ...extra,
});

function bubble(
  altText: string,
  lines: FlexText[],
  button: { label: string; url: string },
  options: LineRenderOptions,
): LineFlexMessage {
  return {
    type: "flex",
    altText:
      altText.length > MAX_ALT_TEXT ? `${altText.slice(0, MAX_ALT_TEXT - 1)}…` : altText,
    contents: {
      type: "bubble",
      body: { type: "box", layout: "vertical", spacing: "md", contents: lines },
      footer: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "button",
            style: "primary",
            color: BUTTON_COLOR,
            action: {
              type: "uri",
              label: button.label,
              uri: buttonUri(button.url, options),
            },
          },
        ],
      },
    },
  };
}

function renderNewReading(
  message: ReadingMessage,
  options: LineRenderOptions,
): LineFlexMessage {
  const title = `〈${message.gosho.title}〉${readingPosition(message) ?? ""}`;
  const facts = factsLine(message);
  const routeChange = routeChangeLine(message);
  const head = opening(message.gosho.recipient);
  return bubble(
    `${head}\n${title}`,
    [
      text(head, { size: "sm", color: MUTED }),
      text(title, { weight: "bold", size: "lg" }),
      ...(facts ? [text(facts, { size: "sm", color: MUTED })] : []),
      text(`${minutesLine(message)}\n${invitation(message)}`, { size: "sm" }),
      ...(routeChange ? [text(routeChange, { size: "sm" })] : []),
    ],
    { label: READ_BUTTON, url: message.links.read },
    options,
  );
}

function renderReminder(
  message: ReadingMessage,
  options: LineRenderOptions,
): LineFlexMessage {
  const [first, second] = reminderLines(message);
  return bubble(
    first,
    [text(first, { weight: "bold" }), text(second, { size: "sm" })],
    { label: READ_BUTTON, url: message.links.read },
    options,
  );
}

function renderBadges(
  message: BadgeMessage,
  options: LineRenderOptions,
): LineFlexMessage {
  const stamps = message.badges.map(badgeLine);
  return bubble(
    [BADGE_HEADLINE, ...stamps].join("\n"),
    [
      text(BADGE_HEADLINE, { weight: "bold" }),
      ...stamps.map((stamp) => text(stamp, { size: "sm" })),
    ],
    { label: BADGES_BUTTON, url: message.links.badges },
    options,
  );
}

export function renderLine(
  message: MessageContext,
  options: LineRenderOptions = {},
): LineFlexMessage {
  if (message.kind === "BADGE") return renderBadges(message, options);
  return message.kind === "REMINDER"
    ? renderReminder(message, options)
    : renderNewReading(message, options);
}
