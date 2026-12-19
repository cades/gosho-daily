"use client";

import { useEffect } from "react";
import { markBackfillNoticeSeenAction } from "~/app/(app)/badges/actions";

export function BackfillNotice({ count }: { count: number }) {
  useEffect(() => {
    if (count > 0) void markBackfillNoticeSeenAction();
  }, [count]);

  if (count === 0) return null;
  return (
    <p className="mt-4 rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-foreground">
      把你之前讀過的算進來，幫你補蓋了{" "}
      <strong className="font-bold">{count}</strong> 個章。
    </p>
  );
}
