import { FETCH_DEFAULTS, type FetchStepResult } from "./fetch";

/** With one request a second and 5 pages a batch, about 20 pages a minute. */
export const REST_BETWEEN_BATCHES_MS = 10_000;

/**
 * Fetches the whole book: one batch of pages, a rest, the next batch, until
 * it is done. It knows nothing about the service that runs it. How far it has
 * come is in the database, so a run started afresh goes on from there.
 */
export async function fetchBook(host: {
  fetchPages: () => Promise<FetchStepResult>;
  rest: (ms: number) => Promise<void>;
}): Promise<void> {
  for (;;) {
    const { action } = await host.fetchPages();
    if (action === "done") return;
    await host.rest(
      action === "fetched" ? REST_BETWEEN_BATCHES_MS : FETCH_DEFAULTS.retryAfterMs,
    );
  }
}
