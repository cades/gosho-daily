const OFFSET_MS = 8 * 3_600_000;
export const DAY_MS = 86_400_000;

export function taipeiDate(at: Date): string {
  return new Date(at.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function slotOn(date: string, sendMinute: number): Date {
  return new Date(
    Date.parse(`${date}T00:00:00Z`) + sendMinute * 60_000 - OFFSET_MS,
  );
}

export function slotOnOrAfter(at: Date, sendMinute: number): Date {
  const today = slotOn(taipeiDate(at), sendMinute);
  return today.getTime() >= at.getTime()
    ? today
    : slotOn(addDays(taipeiDate(at), 1), sendMinute);
}

const CHINESE_DIGITS = "〇一二三四五六七八九";
const WEEKDAYS = "日一二三四五六";

export function chineseNumber(n: number): string {
  if (n < 10) return CHINESE_DIGITS[n]!;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${tens > 1 ? CHINESE_DIGITS[tens] : ""}十${ones > 0 ? CHINESE_DIGITS[ones] : ""}`;
}

export function taipeiDayLabel(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  const month = chineseNumber(date.getUTCMonth() + 1);
  const dayOfMonth = chineseNumber(date.getUTCDate());
  return `${month}月${dayOfMonth}日　星期${WEEKDAYS[date.getUTCDay()]}`;
}

export function taipeiDayRange(day: string): { start: Date; end: Date } {
  const start = slotOn(day, 0);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

export function taipeiMonthRange(at: Date): {
  firstDay: string;
  lastDay: string;
} {
  const firstDay = `${taipeiDate(at).slice(0, 7)}-01`;
  const nextMonth = new Date(`${firstDay}T00:00:00Z`);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  return {
    firstDay,
    lastDay: addDays(nextMonth.toISOString().slice(0, 10), -1),
  };
}
