"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dispatchNow } from "~/actions/dispatchNow";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { InvalidRouteError, acceptRoute } from "~/subscription/settings";

const routeIdSchema = z.string().min(1).max(200);

export async function acceptRouteAction(formData: FormData): Promise<never> {
  const { memberId } = await requireMember("/");
  const routeId = routeIdSchema.parse(formData.get("routeId"));
  const now = new Date();
  let newReadingEventId: string | null;
  try {
    ({ newReadingEventId } = await acceptRoute(db(), memberId, routeId, now));
  } catch (error) {
    if (error instanceof InvalidRouteError) redirect("/");
    throw error;
  }
  if (newReadingEventId) await dispatchNow(newReadingEventId, now);
  revalidatePath("/");
  redirect("/");
}
