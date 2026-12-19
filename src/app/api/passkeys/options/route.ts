import { NextResponse } from "next/server";

import { currentSession } from "~/auth/currentSession";
import { challengeCookie } from "~/auth/passkeyChallenge";
import { startPasskeyRegistration } from "~/auth/passkeys";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";

/** Starts adding a passkey for the signed-in owner. */
export async function POST(request: Request) {
  const origin = originOf(request);
  if (request.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 });
  const session = await currentSession();
  if (!session) return new NextResponse(null, { status: 401 });

  const { options, challengeToken } = await startPasskeyRegistration(
    { client: db(), passkeySecret: getServerEnv().passkeySecret, now: new Date() },
    { memberId: session.memberId, origin },
  );
  const response = NextResponse.json(options);
  response.cookies.set(challengeCookie(challengeToken, origin));
  return response;
}
