import { FETCH_STATE_KEY, type FetchState } from "./fetchState";

/** There is one book to fetch, so a fixed id keeps a second run from starting. */
const RUN_ID = "whole-book";

/** Runs that will not go on by themselves. */
const STOPPED: InstanceStatus["status"][] = ["errored", "terminated", "complete"];

/**
 * Makes sure the 御書 is being fetched, unless the whole book is in. It can be
 * called at any time: a run in progress is left alone, and one that stopped
 * halfway starts again from the page it had reached.
 */
export async function startFetching(
  database: D1Database,
  workflow: Workflow,
): Promise<void> {
  if (await wholeBookIsIn(database)) return;
  try {
    await workflow.create({ id: RUN_ID });
  } catch (error) {
    if (!String(error).includes("instance.already_exists")) throw error;
    const run = await workflow.get(RUN_ID);
    const { status } = await run.status();
    if (STOPPED.includes(status)) await run.restart();
  }
}

async function wholeBookIsIn(database: D1Database): Promise<boolean> {
  const stored = await database
    .prepare('SELECT "value" FROM "Setting" WHERE "key" = ?')
    .bind(FETCH_STATE_KEY)
    .first<string>("value");
  return stored !== null && (JSON.parse(stored) as FetchState).status === "done";
}
