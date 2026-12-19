import { addDays, slotOn, slotOnOrAfter, taipeiDate } from "~/time/taipei";

export const SEND_MINUTE_STEP = 30;
export const INTERVAL_DAYS = { min: 1, max: 30 };
export const DEFAULT_SEND_MINUTE = 420;
export const REMINDER_OFFSETS_DAYS = [3, 10] as const;

const DAY_MS = 86_400_000;

export function nextSendAt(s: {
  sendMinute: number;
  intervalDays: number;
  lastSentAt: Date | null;
  readyAt: Date;
}): Date {
  const earliest = s.lastSentAt
    ? slotOn(addDays(taipeiDate(s.lastSentAt), s.intervalDays), s.sendMinute)
    : s.readyAt;
  const notBefore =
    earliest.getTime() > s.readyAt.getTime() ? earliest : s.readyAt;
  return slotOnOrAfter(notBefore, s.sendMinute);
}

export function nextReminderAt(d: {
  sendMinute: number;
  reminderBaseAt: Date;
  remindersSent: number;
  lastReminderAt: Date | null;
}): Date | null {
  if (d.remindersSent >= REMINDER_OFFSETS_DAYS.length) return null;
  const planned = slotOn(
    addDays(
      taipeiDate(d.reminderBaseAt),
      REMINDER_OFFSETS_DAYS[d.remindersSent],
    ),
    d.sendMinute,
  );
  if (!d.lastReminderAt) return planned;
  const spaced = slotOnOrAfter(
    new Date(d.lastReminderAt.getTime() + DAY_MS),
    d.sendMinute,
  );
  return planned.getTime() >= spaced.getTime() ? planned : spaced;
}

export function frequencyLabel(intervalDays: number): string {
  if (intervalDays === 1) return "每天";
  if (intervalDays === 7) return "每週";
  return `每 ${intervalDays} 天`;
}
