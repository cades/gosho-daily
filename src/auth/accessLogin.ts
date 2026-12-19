import type { JWTVerifyGetKey } from "jose";

import type { PrismaClient } from "~/gosho-db";

import { checkAccessToken, type AccessConfig } from "./access";
import { OWNER_ID } from "./owner";
import { recordLogin } from "./recordLogin";
import { safeReturnTo } from "./returnTo";
import { signSession } from "./session";

export type AccessLoginOutcome =
  | { kind: "ok"; sessionToken: string; redirectTo: string }
  | { kind: "access-off" | "access-invalid" | "access-not-owner" };

export async function completeAccessLogin(
  deps: {
    client: Pick<PrismaClient, "subscriber">;
    access: AccessConfig | null;
    sessionSecret: string;
    now: Date;
    keys?: JWTVerifyGetKey;
  },
  input: { token: string | null; returnTo: string | undefined },
): Promise<AccessLoginOutcome> {
  if (!deps.access) return { kind: "access-off" };
  const check = await checkAccessToken(input.token, deps.access, {
    keys: deps.keys,
    now: deps.now,
  });
  if (check === "invalid") return { kind: "access-invalid" };
  if (check === "not-owner") return { kind: "access-not-owner" };

  await recordLogin(deps.client, OWNER_ID, deps.now);
  return {
    kind: "ok",
    sessionToken: await signSession(OWNER_ID, deps.now, deps.sessionSecret),
    redirectTo: safeReturnTo(input.returnTo),
  };
}
