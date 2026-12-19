"use server";

import { requireMember } from "~/auth/requireMember";
import { markBackfillNoticeSeen } from "~/badges/notice";
import { db } from "~/db";

export async function markBackfillNoticeSeenAction(): Promise<void> {
  const { memberId } = await requireMember("/badges");
  await markBackfillNoticeSeen(db(), memberId, new Date());
}
