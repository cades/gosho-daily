import { OWNER_ID } from "~/auth/owner";
import { safeReturnTo } from "~/auth/returnTo";
import { signSession } from "~/auth/session";

import type { PrismaClient } from "~/gosho-db";

export type LiffLoginOutcome =
  | { kind: "ok"; sessionToken: string; redirectTo: string }
  | { kind: "invalid" | "not-linked" };

export async function completeLiffLogin(
  deps: {
    client: PrismaClient;
    sessionSecret: string;
    now: Date;
    /** Checks the ID token with LINE and returns the LINE user's ID. */
    verify: (idToken: string) => Promise<string | null>;
  },
  input: { idToken: string; returnTo?: string },
): Promise<LiffLoginOutcome> {
  const lineUserId = await deps.verify(input.idToken);
  if (!lineUserId) return { kind: "invalid" };

  const channel = await deps.client.contactChannel.findUnique({
    where: { type_address: { type: "LINE", address: lineUserId } },
    select: { memberId: true },
  });
  // Only the owner can link LINE (it takes a signed-in session), and only the
  // owner's linked account opens the app.
  if (!channel || channel.memberId !== OWNER_ID) return { kind: "not-linked" };

  return {
    kind: "ok",
    sessionToken: await signSession(OWNER_ID, deps.now, deps.sessionSecret),
    redirectTo: safeReturnTo(input.returnTo),
  };
}
