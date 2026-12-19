import type { GoshoPageId } from "./sgilibrary";

/** The `Setting` row that remembers how far the fetch has come. */
export const FETCH_STATE_KEY = "officialFetch";

export type FetchState =
  | { status: "running"; next: GoshoPageId; pagesDone: number; retryAt?: number }
  | { status: "done"; pagesDone: number; finishedAt: string };

/** `state` is null on a new site, before the first page. */
export function fetchIsDue(state: FetchState | null, now: Date): boolean {
  if (!state) return true;
  if (state.status === "done") return false;
  return !state.retryAt || state.retryAt <= now.getTime();
}
