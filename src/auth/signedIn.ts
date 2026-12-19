import { NextResponse } from "next/server";

import { db } from "~/db";
import type { ServerEnv } from "~/env";
import { rememberOrigin } from "~/origin";
import { runInBackground, startFetchingBook } from "~/platform";
import { lineApi } from "~/line/api";
import { setUpLineWebhook } from "~/line/setup";
import { setUpTelegramBot } from "~/telegram/setup";

import { sessionCookie } from "./session";

/** After any sign-in: remember the address, see to the fetch and set up the bots. */
export async function afterSignIn(env: ServerEnv, origin: string): Promise<void> {
  await rememberOrigin(db(), origin);
  runInBackground(
    startFetchingBook().catch((error: unknown) => {
      // The Cron Trigger tries again within ten minutes.
      console.error("Could not start fetching the 御書", error);
    }),
  );
  if (env.telegram) {
    const setup = setUpTelegramBot({
      botToken: env.telegram.botToken,
      webhookSecret: env.telegram.webhookSecret,
      origin,
    }).catch(() => false);
    runInBackground(setup);
  }
  if (env.line)
    runInBackground(
      setUpLineWebhook(lineApi(env.line.accessToken), origin).catch(() => false),
    );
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
