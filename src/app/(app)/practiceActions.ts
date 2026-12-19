"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dispatchNow } from "~/actions/dispatchNow";
import { requireMember } from "~/auth/requireMember";
import type { AwardResult } from "~/badges/evaluate";
import { db } from "~/db";
import { StaleDayError, saveGoal, setGongyo } from "~/practice/daily";
import type { AwardedBadge } from "~/progress/complete";

export type PracticeActionResult =
  | { ok: true; newBadges: AwardedBadge[] }
  | { ok: false; error: "stale-day" };

const daySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const GOAL_MAX_LENGTH = 10_000;

const gongyoInput = z.object({
  day: daySchema,
  done: z.enum(["true", "false"]).transform((value) => value === "true"),
});

const goalInput = z.object({
  day: daySchema,
  goal: z.string().max(GOAL_MAX_LENGTH),
});

async function recordForToday(
  write: (now: Date) => Promise<AwardResult>,
): Promise<PracticeActionResult> {
  const now = new Date();
  let award: AwardResult;
  try {
    award = await write(now);
  } catch (error) {
    if (error instanceof StaleDayError)
      return { ok: false, error: "stale-day" };
    throw error;
  }
  if (award.badgeEventId) await dispatchNow(award.badgeEventId, now);
  revalidatePath("/");
  return { ok: true, newBadges: award.newBadges };
}

export async function toggleGongyoAction(
  formData: FormData,
): Promise<PracticeActionResult> {
  const { day, done } = gongyoInput.parse({
    day: formData.get("day"),
    done: formData.get("done"),
  });
  const { memberId } = await requireMember("/");
  return recordForToday((now) => setGongyo(db(), memberId, day, done, now));
}

export async function saveGoalAction(
  formData: FormData,
): Promise<PracticeActionResult> {
  const { day, goal } = goalInput.parse({
    day: formData.get("day"),
    goal: formData.get("goal"),
  });
  const { memberId } = await requireMember("/");
  return recordForToday((now) => saveGoal(db(), memberId, day, goal, now));
}
