"use server";

import { redirect } from "next/navigation";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { parseScheduleForm } from "~/subscription/scheduleForm";
import { InvalidRouteError, completeOnboarding } from "~/subscription/settings";

export async function completeOnboardingAction(formData: FormData) {
  const { memberId } = await requireMember("/welcome");
  const input = parseScheduleForm(formData);
  if (!input) redirect("/welcome?error=invalid");
  try {
    await completeOnboarding(db(), memberId, input, new Date(), {
      email: formData.get("email") === "1",
    });
  } catch (error) {
    if (error instanceof InvalidRouteError) redirect("/welcome?error=route");
    throw error;
  }
  redirect("/");
}
