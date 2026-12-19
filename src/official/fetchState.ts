import type { GoshoPageId } from "./sgilibrary";

/** The `Setting` row that remembers how far the fetch has come. */
export const FETCH_STATE_KEY = "officialFetch";

export type FetchState =
  | { status: "running"; next: GoshoPageId; pagesDone: number; retryAt?: number }
  | { status: "done"; pagesDone: number; finishedAt: string };
