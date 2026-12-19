import { cookies } from "next/headers";

import { getServerEnv } from "~/env";

import { SESSION_COOKIE, readSession } from "./session";

/** Who is signed in, or null. Pages use requireMember, which redirects. */
export async function currentSession(): Promise<{ memberId: string } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return readSession(token, getServerEnv().sessionSecret);
}
