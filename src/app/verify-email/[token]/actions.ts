"use server";

import { z } from "zod";
import { db } from "~/db";
import { confirmEmail } from "~/subscription/email";

import type { LinkActionResult } from "~/app/a/[token]/actions";

const formSchema = z.object({ token: z.string().min(1).max(200) });

export async function confirmEmailFromLink(
  _previous: LinkActionResult,
  formData: FormData,
): Promise<LinkActionResult> {
  const parsed = formSchema.safeParse({ token: formData.get("token") });
  if (!parsed.success) return { status: "invalid" };
  const result = await confirmEmail(db(), parsed.data.token, new Date());
  return { status: result === "verified" ? "done" : "invalid" };
}
