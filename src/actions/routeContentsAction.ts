"use server";

import { z } from "zod";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { loadRouteContents } from "~/subscription/loadRouteContents";
import type { RouteContents } from "~/subscription/routeContents";

const routeIdSchema = z.string().min(1).max(200);

export async function routeContentsAction(
  routeId: string,
): Promise<RouteContents | null> {
  const { memberId } = await requireMember("/");
  return loadRouteContents(db(), memberId, routeIdSchema.parse(routeId));
}
