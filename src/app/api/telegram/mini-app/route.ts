import { NextResponse } from "next/server";
import { z } from "zod";
import { sessionCookie } from "~/auth/session";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";
import { completeMiniAppLogin } from "~/telegram/miniAppLogin";

const bodySchema = z.object({
  initData: z.string().min(1),
  returnTo: z.string().optional(),
});

export async function POST(request: Request) {
  const env = getServerEnv();
  const origin = originOf(request);
  if (request.headers.get("origin") !== origin) {
    return new NextResponse(null, { status: 403 });
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return new NextResponse(null, { status: 400 });

  if (!env.telegram) return NextResponse.json({ kind: "unavailable" });

  const outcome = await completeMiniAppLogin(
    {
      client: db(),
      botToken: env.telegram.botToken,
      sessionSecret: env.sessionSecret,
      now: new Date(),
    },
    body.data,
  );
  if (outcome.kind !== "ok") return NextResponse.json({ kind: outcome.kind });

  const response = NextResponse.json({
    kind: "ok",
    redirectTo: outcome.redirectTo,
  });
  response.cookies.set(sessionCookie(outcome.sessionToken, origin));
  return response;
}
