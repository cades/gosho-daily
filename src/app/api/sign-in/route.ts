import { NextResponse } from "next/server";
import { completeKeyLogin } from "~/auth/keyLogin";
import { signedInResponse } from "~/auth/signedIn";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";

const WRONG_KEY_DELAY_MS = 1_000;

export async function POST(request: Request) {
  const env = getServerEnv();
  const origin = originOf(request);
  if (request.headers.get("origin") !== origin)
    return new NextResponse(null, { status: 403 });

  const form = await request.formData();
  const key = form.get("key");
  const returnTo = form.get("returnTo");
  const outcome = await completeKeyLogin(
    {
      client: db(),
      loginKey: env.loginKey,
      sessionSecret: env.sessionSecret,
      now: new Date(),
    },
    {
      key: typeof key === "string" ? key : "",
      returnTo: typeof returnTo === "string" ? returnTo : undefined,
    },
  );

  if (outcome.kind !== "ok") {
    // Slows down anyone guessing the key.
    await new Promise((resolve) => setTimeout(resolve, WRONG_KEY_DELAY_MS));
    const login = new URL("/login", origin);
    login.searchParams.set("error", outcome.kind);
    if (typeof returnTo === "string") login.searchParams.set("returnTo", returnTo);
    return NextResponse.redirect(login, 303);
  }

  return signedInResponse(env, origin, outcome);
}
