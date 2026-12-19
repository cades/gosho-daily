import { OWNER_ID } from "~/auth/owner";
import { safeReturnTo } from "~/auth/returnTo";
import { signSession } from "~/auth/session";

import type { PrismaClient } from "~/gosho-db";

import { verifyInitData } from "./initData";

export type MiniAppLoginOutcome =
  | { kind: "ok"; sessionToken: string; redirectTo: string }
  | { kind: "invalid" | "not-linked" };

export async function completeMiniAppLogin(
  deps: {
    client: PrismaClient;
    botToken: string;
    sessionSecret: string;
    now: Date;
  },
  input: { initData: string; returnTo?: string },
): Promise<MiniAppLoginOutcome> {
  const verified = verifyInitData(input.initData, deps.botToken, deps.now);
  if (!verified) return { kind: "invalid" };

  const channel = await deps.client.contactChannel.findUnique({
    where: {
      type_address: { type: "TELEGRAM", address: verified.telegramUserId },
    },
    select: { memberId: true },
  });
  // Only the owner can link Telegram (it takes a signed-in session), and only
  // the owner's linked account opens the app.
  if (!channel || channel.memberId !== OWNER_ID) return { kind: "not-linked" };

  return {
    kind: "ok",
    sessionToken: await signSession(
      OWNER_ID,
      deps.now,
      deps.sessionSecret,
    ),
    redirectTo: safeReturnTo(input.returnTo),
  };
}
