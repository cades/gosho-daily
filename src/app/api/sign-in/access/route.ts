import { NextResponse } from "next/server";

import { accessTokenOf } from "~/auth/access";
import { completeAccessLogin } from "~/auth/accessLogin";
import { signedInResponse } from "~/auth/signedIn";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";

/**
 * Cloudflare Access guards this one path. By the time a request gets here,
 * Access has signed the visitor in; the app checks Access's token and that
 * the email is the owner's, then gives its own 30-day session cookie.
 */
export async function GET(request: Request) {
  const env = getServerEnv();
  const origin = originOf(request);
  const returnTo = new URL(request.url).searchParams.get("returnTo") ?? undefined;

  const outcome = await completeAccessLogin(
    {
      client: db(),
      access: env.access,
      sessionSecret: env.sessionSecret,
      now: new Date(),
    },
    { token: accessTokenOf(request), returnTo },
  );

  if (outcome.kind !== "ok") {
    const login = new URL("/login", origin);
    login.searchParams.set("error", outcome.kind);
    if (returnTo) login.searchParams.set("returnTo", returnTo);
    return NextResponse.redirect(login, 303);
  }
  return signedInResponse(env, origin, outcome);
}
