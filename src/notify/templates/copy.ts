import type { BadgeMessage, ReadingMessage } from "../types";

const MISSING = new Set(["", "-"]);
const UNKNOWN_RECIPIENTS = new Set(["對告眾不明", "對告眾不詳"]);

export const READ_BUTTON = "讀這段";
export const BADGES_BUTTON = "看獎章";
export const BADGE_HEADLINE = "🏅 蓋到新的章";

export function opening(recipient: string): string {
  if (MISSING.has(recipient)) return "📜 今天的御書";
  if (UNKNOWN_RECIPIENTS.has(recipient)) return "📮 一封收信人不詳的信";
  return `📮 一封寫給${recipient}的信`;
}

export function writtenYear(writtenText: string): string | null {
  if (MISSING.has(writtenText) || /不明|不詳/.test(writtenText)) return null;
  return writtenText.replace(/之?閏?\d+月.*$/, "");
}

export function sageAge(age: string): string | null {
  const plain = age.replace(/（[^）]*）|＊/g, "").trim();
  if (!/\d/.test(plain)) return null;
  return `大聖人 ${plain.replace(/\s*(\d+)\s*/g, " $1 ").trim()}`;
}

export function readingPositionLabel({
  reading,
}: ReadingMessage): string | null {
  if (reading.total <= 1) return null;
  return `第 ${reading.seq} 段／共 ${reading.total} 段`;
}

export function readingPosition(message: ReadingMessage): string | null {
  const label = readingPositionLabel(message);
  return label ? `（${label}）` : null;
}

export function factsLine({ gosho }: ReadingMessage): string | null {
  const facts = [writtenYear(gosho.writtenText), sageAge(gosho.age)].filter(
    (fact): fact is string => fact !== null,
  );
  return facts.length > 0 ? facts.join("，") : null;
}

export function minutesLine({ reading }: ReadingMessage): string {
  const { vernacular, both } = reading.minutes;
  return `白話文約 ${vernacular} 分鐘，文白都讀約 ${both} 分鐘`;
}

const INVITATIONS = [
  "打開看看寫了什麼 👀",
  "泡杯茶，慢慢讀 🍵",
  "看看大聖人寫了什麼 ✨",
  "什麼時候打開都可以 📖",
];

export function invitation(message: ReadingMessage): string {
  const key = `${message.gosho.title}${message.reading.seq}`;
  const index =
    [...key].reduce((sum, char) => sum + char.codePointAt(0)!, 0) %
    INVITATIONS.length;
  return INVITATIONS[index]!;
}

export function routeChangeLine({
  routeChange,
}: ReadingMessage): string | null {
  if (!routeChange) return null;
  return `🎉 〈${routeChange.from}〉走完了！接下來是〈${routeChange.to}〉。`;
}

export function reminderLines(message: ReadingMessage): [string, string] {
  return [
    `📬 〈${message.gosho.title}〉還放在這裡`,
    `有空的時候打開，${minutesLine(message)} 🙂`,
  ];
}

export function badgeLine(badge: BadgeMessage["badges"][number]): string {
  return `${badge.title}：${badge.description}`;
}
