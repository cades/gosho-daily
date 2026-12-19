import { GIFT_DRAWINGS } from "./giftDrawings";
import { giftKind } from "./giftKind";

export function GiftIcon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className="size-10 shrink-0 fill-none stroke-gift-ink"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {GIFT_DRAWINGS[giftKind(name)]}
    </svg>
  );
}
