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
  readingPositionLabel,
  reminderLines,
  routeChangeLine,
} from "./copy";

export type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
  headers: { name: string; value: string }[];
};

type Tone = "lead" | "title" | "facts" | "body";
type Line = { tone: Tone; text: string };
type Content = {
  subject: string;
  blocks: Line[][];
  button: { label: string; url: string };
};

const STOP_EMAIL_LABEL = "取消 Email 通知";
const SETTINGS_LABEL = "通知設定";

const colors = {
  page: "#f4eee2",
  card: "#fbf8f1",
  border: "#e2d8c4",
  text: "#2a2420",
  muted: "#6e6456",
  accent: "#ad3c27",
  onAccent: "#ffffff",
};

const fontFamily =
  "-apple-system, BlinkMacSystemFont, 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";

const toneStyles: Record<Tone, string> = {
  lead: `font-size:15px;color:${colors.muted};`,
  title: `font-size:20px;font-weight:bold;line-height:1.5;color:${colors.text};`,
  facts: `margin-top:4px;font-size:14px;color:${colors.muted};`,
  body: `font-size:16px;line-height:1.7;color:${colors.text};`,
};

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function readingTitle(message: ReadingMessage): string {
  return `〈${message.gosho.title}〉${readingPosition(message) ?? ""}`;
}

function newReadingContent(message: ReadingMessage): Content {
  const facts = factsLine(message);
  const routeChange = routeChangeLine(message);
  return {
    subject: `今天的御書：${readingTitle(message)}`,
    blocks: [
      [{ tone: "lead", text: opening(message.gosho.recipient) }],
      [
        { tone: "title", text: `〈${message.gosho.title}〉` },
        ...[readingPositionLabel(message), facts]
          .filter((line): line is string => line !== null)
          .map((text) => ({ tone: "facts" as const, text })),
      ],
      [
        { tone: "body", text: minutesLine(message) },
        { tone: "body", text: invitation(message) },
      ],
      ...(routeChange ? [[{ tone: "body" as const, text: routeChange }]] : []),
    ],
    button: { label: READ_BUTTON, url: message.links.read },
  };
}

function reminderContent(message: ReadingMessage): Content {
  const [headline, nudge] = reminderLines(message);
  return {
    subject: `〈${message.gosho.title}〉還放在這裡`,
    blocks: [
      [{ tone: "title", text: headline }],
      [{ tone: "body", text: nudge }],
    ],
    button: { label: READ_BUTTON, url: message.links.read },
  };
}

function badgeContent(message: BadgeMessage): Content {
  return {
    subject: `蓋到新的章：${message.badges.map((badge) => badge.title).join("、")}`,
    blocks: [
      [{ tone: "title", text: BADGE_HEADLINE }],
      message.badges.map((badge) => ({
        tone: "body" as const,
        text: badgeLine(badge),
      })),
    ],
    button: { label: BADGES_BUTTON, url: message.links.badges },
  };
}

function contentOf(message: MessageContext): Content {
  if (message.kind === "BADGE") return badgeContent(message);
  if (message.kind === "REMINDER") return reminderContent(message);
  return newReadingContent(message);
}

function renderText(content: Content, footer: string[]): string {
  return [
    ...content.blocks.map((block) => block.map((line) => line.text).join("\n")),
    `${content.button.label}：${content.button.url}`,
    ["—", ...footer].join("\n"),
  ].join("\n\n");
}

function readingFooterText({ emailLinks }: MessageContext): string[] {
  return [
    `${STOP_EMAIL_LABEL}：${emailLinks.stopEmail}`,
    `${SETTINGS_LABEL}：${emailLinks.settings}`,
  ];
}

function link(url: string, label: string, style: string): string {
  return `<a href="${escapeHtml(url)}" style="${style}">${escapeHtml(label)}</a>`;
}

const footerLinkStyle = `color:${colors.muted};text-decoration:underline;`;

function readingFooterHtml({ emailLinks }: MessageContext): string {
  return `${link(emailLinks.stopEmail, STOP_EMAIL_LABEL, footerLinkStyle)}・${link(emailLinks.settings, SETTINGS_LABEL, footerLinkStyle)}`;
}

function renderHtml(content: Content, footerHtml: string): string {
  const blocks = content.blocks
    .map((block) => {
      const lines = block
        .map(
          ({ tone, text }) =>
            `<p style="margin:0;${toneStyles[tone]}">${escapeHtml(text)}</p>`,
        )
        .join("");
      return `<div style="margin:0 0 16px;">${lines}</div>`;
    })
    .join("\n");
  const button = link(
    content.button.url,
    content.button.label,
    `display:inline-block;padding:12px 32px;font-size:16px;font-weight:bold;color:${colors.onAccent};text-decoration:none;border-radius:8px;`,
  );
  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(content.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${colors.page};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${colors.page};">
<tr><td align="center" style="padding:24px 16px;font-family:${fontFamily};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:${colors.card};border:1px solid ${colors.border};border-radius:12px;">
<tr><td style="padding:28px 24px;font-family:${fontFamily};">
${blocks}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px;">
<tr><td style="background:${colors.accent};border-radius:8px;">${button}</td></tr>
</table>
</td></tr>
</table>
<p style="max-width:480px;margin:16px auto 0;font-size:12px;line-height:1.6;color:${colors.muted};">
御書每日研讀｜${footerHtml}
</p>
</td></tr>
</table>
</body>
</html>`;
}

export function renderEmail(message: MessageContext): RenderedEmail {
  const content = contentOf(message);
  return {
    subject: content.subject,
    html: renderHtml(content, readingFooterHtml(message)),
    text: renderText(content, readingFooterText(message)),
    headers: [
      {
        name: "List-Unsubscribe",
        value: `<${message.emailLinks.stopEmailOneClick}>`,
      },
      { name: "List-Unsubscribe-Post", value: "List-Unsubscribe=One-Click" },
    ],
  };
}

const VERIFY_SUBJECT = "確認用這個信箱收御書";
const VERIFY_BUTTON = "確認這個信箱";
const VERIFY_IGNORE = "不是你自己要設定的話，不用理這封信。";

/** The one mail sent to check an address before readings go to it. */
export function renderVerificationEmail(confirmUrl: string): RenderedEmail {
  const content: Content = {
    subject: VERIFY_SUBJECT,
    blocks: [
      [{ tone: "title", text: VERIFY_SUBJECT }],
      [
        {
          tone: "body",
          text: "按下面的按鈕確認之後，御書就會照你選的時間寄到這個信箱。連結 24 小時內有效。",
        },
      ],
    ],
    button: { label: VERIFY_BUTTON, url: confirmUrl },
  };
  return {
    subject: content.subject,
    html: renderHtml(content, escapeHtml(VERIFY_IGNORE)),
    text: renderText(content, [VERIFY_IGNORE]),
    headers: [],
  };
}
