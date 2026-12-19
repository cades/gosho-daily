import type { PrismaClient } from "~/gosho-db";

import { OWNER_ID } from "./owner";
import { recordLogin } from "./recordLogin";
import { safeReturnTo } from "./returnTo";
import { secretEquals } from "./secretEquals";
import { signSession } from "./session";

export type KeyLoginOutcome =
  | { kind: "ok"; sessionToken: string; redirectTo: string }
  | { kind: "wrong-key" | "no-key" };

export async function completeKeyLogin(
  deps: {
    client: Pick<PrismaClient, "subscriber">;
    loginKey: string | null;
    sessionSecret: string;
    now: Date;
  },
  input: { key: string; returnTo: string | undefined },
): Promise<KeyLoginOutcome> {
  if (!deps.loginKey) return { kind: "no-key" };
  if (!secretEquals(input.key.trim(), deps.loginKey))
    return { kind: "wrong-key" };

  await recordLogin(deps.client, OWNER_ID, deps.now);
  return {
    kind: "ok",
    sessionToken: await signSession(OWNER_ID, deps.now, deps.sessionSecret),
    redirectTo: safeReturnTo(input.returnTo),
  };
}
