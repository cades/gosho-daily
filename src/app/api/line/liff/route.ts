import { NextResponse } from "next/server";
import { z } from "zod";
import { currentSession } from "~/auth/currentSession";
import { sessionCookie } from "~/auth/session";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { liffChannelId, verifyLiffIdToken } from "~/line/liff";
import { completeLiffLogin } from "~/line/liffLogin";
import { originOf } from "~/origin";

const bodySchema = z.object({
  idToken: z.string().min(1),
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

  const liffId = env.line?.liffId;
  if (!liffId) return NextResponse.json({ kind: "unavailable" });

  const channelId = liffChannelId(liffId);
  const outcome = await completeLiffLogin(
    {
      client: db(),
      sessionSecret: env.sessionSecret,
      now: new Date(),
      verify: (idToken) => verifyLiffIdToken(idToken, channelId),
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

/** Lets the LINE entry page check that the session cookie was kept. */
export async function GET() {
  return NextResponse.json({ signedIn: (await currentSession()) !== null });
}
