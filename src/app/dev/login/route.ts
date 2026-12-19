import { NextResponse } from "next/server";
import { OWNER_ID } from "~/auth/owner";
import { recordLogin } from "~/auth/recordLogin";
import { sessionCookie, signSession } from "~/auth/session";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf, rememberOrigin } from "~/origin";

export async function GET(request: Request) {
  if (!getServerEnv().dev.login)
    return new NextResponse(null, { status: 404 });

  const env = getServerEnv();
  const origin = originOf(request);
  const now = new Date();
  await recordLogin(db(), OWNER_ID, now);
  await rememberOrigin(db(), origin);
  const token = await signSession(OWNER_ID, now, env.sessionSecret);

  const response = NextResponse.redirect(new URL("/", origin));
  response.cookies.set(sessionCookie(token, origin));
  return response;
}
