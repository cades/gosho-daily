import { holdHint } from "~/subscription/copy";
import type { NotificationState } from "~/subscription/settings";

export function HoldHint({ reason }: { reason: NotificationState["reason"] }) {
  const hint = holdHint(reason);
  if (!hint) return null;
  return <p className="text-sm text-foreground">{hint}</p>;
}
