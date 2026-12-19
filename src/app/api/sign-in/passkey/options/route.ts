import { NextResponse } from "next/server";

import { challengeCookie } from "~/auth/passkeyChallenge";
import { startPasskeyLogin } from "~/auth/passkeys";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";

/** Starts a passkey sign-in. Open to anyone, so it touches no database. */
export async function POST(request: Request) {
  const origin = originOf(request);
  if (request.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 });

  const { options, challengeToken } = await startPasskeyLogin(
    { passkeySecret: getServerEnv().passkeySecret, now: new Date() },
    { origin },
  );
  const response = NextResponse.json(options);
  response.cookies.set(challengeCookie(challengeToken, origin));
  return response;
}
