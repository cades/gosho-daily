"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dispatchNow } from "~/actions/dispatchNow";
import { removePasskey } from "~/auth/passkeys";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { lineApi } from "~/line/api";
import { lineLinkUrl } from "~/line/link";
import { renderVerificationEmail } from "~/notify/templates/email";
import { mailSender } from "~/notify/channels/registry";
import { requestOrigin } from "~/origin";
import {
  UNVERIFIED,
  normalizeAddress,
  removeEmail,
  startEmailVerification,
  verifyEmailHref,
} from "~/subscription/email";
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
  unlinkChannel,
  unlinkTelegram,
} from "~/telegram/link";

const CHALLENGE = "/settings/challenge";
const NOTIFICATIONS = "/settings/notifications";
const SIGN_IN = "/settings/sign-in";

function refreshNotificationPages() {
  revalidatePath("/");
  revalidatePath("/settings");
  revalidatePath(NOTIFICATIONS);
}

export async function updateScheduleAction(formData: FormData) {
  const { memberId } = await requireMember(CHALLENGE);
  const input = parseScheduleForm(formData);
  if (!input) redirect(`${CHALLENGE}?error=invalid`);
  const now = new Date();
  let newReadingEventId: string | null;
  try {
    ({ newReadingEventId } = await updateSchedule(db(), memberId, input, now));
  } catch (error) {
    if (error instanceof InvalidRouteError) redirect(`${CHALLENGE}?error=route`);
    throw error;
  }
  if (newReadingEventId) await dispatchNow(newReadingEventId, now);
  revalidatePath("/");
  revalidatePath("/settings");
  redirect(`${CHALLENGE}?saved=${newReadingEventId ? "switched" : "1"}`);
}

export async function pauseAction() {
  const { memberId } = await requireMember(NOTIFICATIONS);
  await pauseSubscription(db(), memberId);
  refreshNotificationPages();
}

export async function resumeAction() {
  const { memberId } = await requireMember(NOTIFICATIONS);
  await resumeSubscription(db(), memberId, new Date());
  refreshNotificationPages();
}

export async function connectTelegramAction() {
  const { memberId } = await requireMember(NOTIFICATIONS);
  const { telegram } = getServerEnv();
  if (!telegram) redirect(NOTIFICATIONS);
  const token = await createLinkToken(db(), memberId, new Date());
  redirect(telegramStartUrl(telegram.botUsername, token));
}

export async function toggleTelegramAction(formData: FormData) {
  const { memberId } = await requireMember(NOTIFICATIONS);
  const enabled = formData.get("enabled") === "1";
  const channel = await db().contactChannel.findUnique({
    where: { memberId_type: { memberId, type: "TELEGRAM" } },
  });
  if (channel && channel.disabledReason !== "BLOCKED")
    await setChannelEnabled(db(), memberId, "TELEGRAM", enabled, new Date());
  refreshNotificationPages();
}

export async function unlinkTelegramAction() {
  const { memberId } = await requireMember(NOTIFICATIONS);
  await unlinkTelegram(db(), memberId);
  refreshNotificationPages();
}

async function sendVerification(
  memberId: string,
  address: string,
): Promise<never> {
  const sender = mailSender();
  if (!sender) redirect(NOTIFICATIONS);
  const started = await startEmailVerification(db(), memberId, address, new Date());
  refreshNotificationPages();
  if (started.status === "taken") redirect(`${NOTIFICATIONS}?email=taken`);
  const confirmUrl = `${await requestOrigin()}${verifyEmailHref(started.token)}`;
  const result = await sender.send({
    to: address,
    ...renderVerificationEmail(confirmUrl),
  });
  if (result.ok) redirect(`${NOTIFICATIONS}?email=sent`);
  console.error(`email verification not sent: ${result.reason}`);
  const testSender = getServerEnv().email?.usingTestSender ?? false;
  redirect(
    `${NOTIFICATIONS}?email=${testSender && result.permanent ? "test-sender" : "failed"}`,
  );
}

export async function addEmailAction(formData: FormData) {
  const { memberId } = await requireMember(NOTIFICATIONS);
  const address = normalizeAddress(formData.get("address"));
  if (!address) redirect(`${NOTIFICATIONS}?email=invalid`);
  await sendVerification(memberId, address);
}

export async function resendEmailVerificationAction() {
  const { memberId } = await requireMember(NOTIFICATIONS);
  const channel = await db().contactChannel.findUnique({
    where: { memberId_type: { memberId, type: "EMAIL" } },
  });
  if (!channel) redirect(NOTIFICATIONS);
  await sendVerification(memberId, channel.address);
}

export async function toggleEmailAction(formData: FormData) {
  const { memberId } = await requireMember(NOTIFICATIONS);
  const enabled = formData.get("enabled") === "1";
  const channel = await db().contactChannel.findUnique({
    where: { memberId_type: { memberId, type: "EMAIL" } },
  });
  if (channel && channel.disabledReason !== UNVERIFIED)
    await setChannelEnabled(db(), memberId, "EMAIL", enabled, new Date());
  refreshNotificationPages();
}

export async function removeEmailAction() {
  const { memberId } = await requireMember(NOTIFICATIONS);
  await removeEmail(db(), memberId);
  refreshNotificationPages();
}

export async function connectLineAction() {
  const { memberId } = await requireMember(NOTIFICATIONS);
  const { line } = getServerEnv();
  if (!line) redirect(NOTIFICATIONS);
  const basicId = await lineApi(line.accessToken)
    .basicId()
    .catch(() => null);
  if (!basicId) redirect(`${NOTIFICATIONS}?line=unreachable`);
  const token = await createLinkToken(db(), memberId, new Date(), "LINE");
  redirect(lineLinkUrl(basicId, token));
}

export async function toggleLineAction(formData: FormData) {
  const { memberId } = await requireMember(NOTIFICATIONS);
  const enabled = formData.get("enabled") === "1";
  const channel = await db().contactChannel.findUnique({
    where: { memberId_type: { memberId, type: "LINE" } },
  });
  if (channel && channel.disabledReason !== "BLOCKED")
    await setChannelEnabled(db(), memberId, "LINE", enabled, new Date());
  refreshNotificationPages();
}

export async function unlinkLineAction() {
  const { memberId } = await requireMember(NOTIFICATIONS);
  await unlinkChannel(db(), memberId, "LINE");
  refreshNotificationPages();
}

export async function removePasskeyAction(formData: FormData) {
  const { memberId } = await requireMember(SIGN_IN);
  const id = formData.get("id");
  if (typeof id === "string") await removePasskey(db(), memberId, id);
  revalidatePath("/settings");
  revalidatePath(SIGN_IN);
}
