import type { Subscriber } from "~/gosho-db";

export type SubscriberHold = "unsubscribed" | "paused" | "not-onboarded";

// The hosted version stopped sending to members who had not signed in for 45
// days, to follow the member roster. A personal copy has one owner and no
// roster, so it only holds back for the owner's own settings.
export function subscriberHold(
  subscriber: Pick<Subscriber, "status" | "onboardedAt">,
  _now: Date,
): SubscriberHold | null {
  if (subscriber.status === "UNSUBSCRIBED") return "unsubscribed";
  if (subscriber.status === "PAUSED") return "paused";
  if (!subscriber.onboardedAt) return "not-onboarded";
  return null;
}
