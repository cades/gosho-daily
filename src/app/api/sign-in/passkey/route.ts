import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { PASSKEY_CHALLENGE_COOKIE, clearedChallengeCookie } from "~/auth/passkeyChallenge";
import { completePasskeyLogin } from "~/auth/passkeys";
import { sessionCookie } from "~/auth/session";
import { afterSignIn } from "~/auth/signedIn";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";

const bodySchema = z.object({ response: z.unknown(), returnTo: z.string().optional() });

export async function POST(request: Request) {
  const env = getServerEnv();
  const origin = originOf(request);
  if (request.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return new NextResponse(null, { status: 400 });

  const outcome = await completePasskeyLogin(
    {
      client: db(),
      passkeySecret: env.passkeySecret,
      sessionSecret: env.sessionSecret,
      now: new Date(),
    },
    {
      origin,
      challengeToken: (await cookies()).get(PASSKEY_CHALLENGE_COOKIE)?.value,
      response: body.data.response,
      returnTo: body.data.returnTo,
    },
  );

  if (outcome.kind !== "ok") {
    const refused = NextResponse.json({ kind: outcome.kind });
    refused.cookies.set(clearedChallengeCookie(origin));
    return refused;
  }
  await afterSignIn(env, origin);
  const response = NextResponse.json({ kind: "ok", redirectTo: outcome.redirectTo });
  response.cookies.set(sessionCookie(outcome.sessionToken, origin));
  response.cookies.set(clearedChallengeCookie(origin));
  return response;
}
