import { westernDate, writtenParts } from "~/orientation/dates";

import type { GoshoItem } from "./GoshoRow";

export function sameDay(items: Pick<GoshoItem, "written">[]): string | null {
  if (items.length < 2) return null;
  const days = items.map(({ written }) => {
    const parts = writtenParts(written);
    return parts && parts.day !== null ? westernDate(parts) : null;
  });
  const [first] = days;
  return first && days.every((day) => day === first) ? first : null;
}
