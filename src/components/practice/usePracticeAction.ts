import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { PracticeActionResult } from "~/app/(app)/practiceActions";
import type { AwardedBadge } from "~/progress/complete";

const NEW_DAY_MESSAGE = "已經是新的一天了";
const FAILED_MESSAGE = "暫時無法儲存，請稍後再試。";

export function usePracticeAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [newBadges, setNewBadges] = useState<AwardedBadge[]>([]);

  const run = (
    action: () => Promise<PracticeActionResult>,
    onSaved?: () => void,
  ) =>
    startTransition(async () => {
      setMessage(null);
      try {
        const result = await action();
        if (result.ok) {
          if (result.newBadges.length > 0) setNewBadges(result.newBadges);
          onSaved?.();
        } else {
          setMessage(NEW_DAY_MESSAGE);
          router.refresh();
        }
      } catch {
        setMessage(FAILED_MESSAGE);
      }
    });

  const clearNewBadges = () => setNewBadges([]);

  return { pending, message, run, newBadges, clearNewBadges };
}
