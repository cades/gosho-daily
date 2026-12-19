"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dispatchNow } from "~/actions/dispatchNow";
import { removePasskey } from "~/auth/passkeys";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { parseScheduleForm } from "~/subscription/scheduleForm";
import {
  InvalidRouteError,
  pauseSubscription,
  resumeSubscription,
  setChannelEnabled,
  updateSchedule,
} from "~/subscription/settings";
import {
  createLinkToken,
  telegramStartUrl,
  unlinkTelegram,
} from "~/telegram/link";

const SETTINGS = "/settings";

export async function updateScheduleAction(formData: FormData) {
  const { memberId } = await requireMember(SETTINGS);
  const input = parseScheduleForm(formData);
  if (!input) redirect("/settings?error=invalid");
  const now = new Date();
  let newReadingEventId: string | null;
  try {
    ({ newReadingEventId } = await updateSchedule(db(), memberId, input, now));
  } catch (error) {
    if (error instanceof InvalidRouteError) redirect("/settings?error=route");
    throw error;
  }
  if (newReadingEventId) await dispatchNow(newReadingEventId, now);
  revalidatePath("/");
  redirect(
    newReadingEventId ? "/settings?saved=switched" : "/settings?saved=1",
  );
}

export async function pauseAction() {
  const { memberId } = await requireMember(SETTINGS);
  await pauseSubscription(db(), memberId);
  revalidatePath("/");
  revalidatePath(SETTINGS);
}

export async function resumeAction() {
  const { memberId } = await requireMember(SETTINGS);
  await resumeSubscription(db(), memberId, new Date());
  revalidatePath("/");
  revalidatePath(SETTINGS);
}

export async function connectTelegramAction() {
  const { memberId } = await requireMember(SETTINGS);
  const { telegram } = getServerEnv();
  if (!telegram) redirect(SETTINGS);
  const token = await createLinkToken(db(), memberId, new Date());
  redirect(telegramStartUrl(telegram.botUsername, token));
}

export async function toggleTelegramAction(formData: FormData) {
  const { memberId } = await requireMember(SETTINGS);
  const enabled = formData.get("enabled") === "1";
  const channel = await db().contactChannel.findUnique({
    where: { memberId_type: { memberId, type: "TELEGRAM" } },
  });
  if (channel && channel.disabledReason !== "BLOCKED")
    await setChannelEnabled(db(), memberId, "TELEGRAM", enabled, new Date());
  revalidatePath("/");
  revalidatePath(SETTINGS);
}

export async function toggleEmailAction(formData: FormData) {
  const { memberId } = await requireMember(SETTINGS);
  const enabled = formData.get("enabled") === "1";
  const channel = await db().contactChannel.findUnique({
    where: { memberId_type: { memberId, type: "EMAIL" } },
  });
  if (channel)
    await setChannelEnabled(db(), memberId, "EMAIL", enabled, new Date());
  revalidatePath("/");
  revalidatePath(SETTINGS);
}

export async function unlinkTelegramAction() {
  const { memberId } = await requireMember(SETTINGS);
  await unlinkTelegram(db(), memberId);
  revalidatePath("/");
  revalidatePath(SETTINGS);
}

export async function removePasskeyAction(formData: FormData) {
  const { memberId } = await requireMember(SETTINGS);
  const id = formData.get("id");
  if (typeof id === "string") await removePasskey(db(), memberId, id);
  revalidatePath(SETTINGS);
}
