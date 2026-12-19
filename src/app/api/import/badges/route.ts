import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { SESSION_COOKIE, readSession } from "~/auth/session";
import { awardBadges } from "~/badges/evaluate";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";

/**
 * After an import, earns again the badges the imported record qualifies for.
 * A request of its own, so the import and this each stay within the free
 * plan's limit on queries per request.
 */
export async function POST(request: Request) {
  if (request.headers.get("origin") !== originOf(request))
    return new NextResponse(null, { status: 403 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await readSession(token, getServerEnv().sessionSecret);
  if (!session) return new NextResponse(null, { status: 401 });
  const result = await awardBadges(db(), session.memberId, new Date(), { backfill: true });
  return NextResponse.json({ ok: true, badges: result.backfilledIds.length });
}
