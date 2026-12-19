import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { currentSession } from "~/auth/currentSession";
import { deviceName } from "~/auth/deviceName";
import { PASSKEY_CHALLENGE_COOKIE, clearedChallengeCookie } from "~/auth/passkeyChallenge";
import { finishPasskeyRegistration } from "~/auth/passkeys";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";

/** Checks the new passkey's answer and keeps it for the signed-in owner. */
export async function POST(request: Request) {
  const origin = originOf(request);
  if (request.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 });
  const session = await currentSession();
  if (!session) return new NextResponse(null, { status: 401 });

  const added = await finishPasskeyRegistration(
    { client: db(), passkeySecret: getServerEnv().passkeySecret, now: new Date() },
    {
      memberId: session.memberId,
      origin,
      challengeToken: (await cookies()).get(PASSKEY_CHALLENGE_COOKIE)?.value,
      response: await request.json().catch(() => null),
      name: deviceName(request.headers.get("user-agent")),
    },
  );
  const response = NextResponse.json({ ok: added }, { status: added ? 200 : 400 });
  response.cookies.set(clearedChallengeCookie(origin));
  return response;
}
