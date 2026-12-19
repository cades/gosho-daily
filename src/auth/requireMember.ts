import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getServerEnv } from "~/env";

import { SESSION_COOKIE, readSession } from "./session";

export async function requireMember(
  returnTo = "/",
): Promise<{ memberId: string }> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await readSession(token, getServerEnv().sessionSecret);
  if (!session) redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  return session;
}
