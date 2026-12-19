"use server";

import { z } from "zod";
import { verifyAction } from "~/actions/links";
import type { ActionName } from "~/actions/links";
import { stopEmail } from "~/actions/stopEmail";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { pauseSubscription } from "~/subscription/settings";

export type LinkActionResult = { status: "invalid" | "done" } | null;

const formSchema = z.object({ token: z.string().min(1).max(4000) });

async function claimsFor(formData: FormData, action: ActionName) {
  const parsed = formSchema.safeParse({ token: formData.get("token") });
  if (!parsed.success) return null;
  const claims = await verifyAction(
    parsed.data.token,
    getServerEnv().actionSecret,
  );
  return claims?.action === action ? claims : null;
}

export async function pauseFromLink(
  _previous: LinkActionResult,
  formData: FormData,
): Promise<LinkActionResult> {
  const claims = await claimsFor(formData, "pause");
  if (!claims) return { status: "invalid" };
  await pauseSubscription(db(), claims.memberId);
  return { status: "done" };
}

export async function stopEmailFromLink(
  _previous: LinkActionResult,
  formData: FormData,
): Promise<LinkActionResult> {
  const claims = await claimsFor(formData, "stop-email");
  if (!claims) return { status: "invalid" };
  await stopEmail(db(), claims.memberId);
  return { status: "done" };
}
