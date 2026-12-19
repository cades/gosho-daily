import { getCloudflareContext } from "@opennextjs/cloudflare";

import { startFetching } from "~/official/startFetching";

/**
 * What the running app needs from its host. Requests reach Cloudflare only
 * through this file, so moving to another host starts here.
 */

export function appDatabase(): D1Database {
  return getCloudflareContext().env.DB;
}

/** The Worker's variables and secrets (also from .dev.vars under `pnpm dev`). */
export function hostVars(): Record<string, string> {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(env).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
  } catch {
    // Outside a request, as in tests and scripts.
    return {};
  }
}

/** Makes sure the 御書 is being fetched, unless the whole book is in. */
export async function startFetchingBook(): Promise<void> {
  const { DB, FETCH_BOOK } = getCloudflareContext().env;
  // `pnpm dev` has no Workflows.
  if (FETCH_BOOK) await startFetching(DB, FETCH_BOOK);
}

/** Lets work finish after the response has been sent. */
export function runInBackground(work: Promise<unknown>): void {
  getCloudflareContext().ctx.waitUntil(work);
}
