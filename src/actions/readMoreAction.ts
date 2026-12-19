"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "~/auth/requireMember";
import { readingHref } from "~/content/labels";
import { db } from "~/db";
import { readOneMore } from "~/practice/readMore";

export async function readOneMoreAction(): Promise<never> {
  const { memberId } = await requireMember("/");
  const result = await readOneMore(db(), memberId, new Date());
  if (!result.ok) {
    redirect(
      result.reason === "not-onboarded" ? "/welcome" : "/?more=nothing-left",
    );
  }
  revalidatePath("/");
  redirect(readingHref(result.readingId));
}
