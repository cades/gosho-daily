import { NextResponse } from "next/server";

import { db } from "~/db";
import type { ServerEnv } from "~/env";
import { rememberOrigin } from "~/origin";
import { runInBackground } from "~/platform";
import { setUpTelegramBot } from "~/telegram/setup";

import { sessionCookie } from "./session";

/** After any sign-in: remember the address and set up the bot. */
export async function afterSignIn(env: ServerEnv, origin: string): Promise<void> {
  await rememberOrigin(db(), origin);
  if (env.telegram) {
    const setup = setUpTelegramBot({
      botToken: env.telegram.botToken,
      webhookSecret: env.telegram.webhookSecret,
      origin,
    }).catch(() => false);
    runInBackground(setup);
  }
}

/** Finishes a sign-in made by submitting a form or following a link. */
export async function signedInResponse(
  env: ServerEnv,
  origin: string,
  outcome: { sessionToken: string; redirectTo: string },
): Promise<NextResponse> {
  await afterSignIn(env, origin);
  const response = NextResponse.redirect(new URL(outcome.redirectTo, origin), 303);
  response.cookies.set(sessionCookie(outcome.sessionToken, origin));
  return response;
}
