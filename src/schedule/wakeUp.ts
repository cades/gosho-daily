import {
  FETCH_STATE_KEY,
  type FetchState,
  fetchIsDue,
} from "../official/fetchState";

// Send times fall on the hour and the half hour. The runs in between retry
// notices that could not be sent.
const TICK_EVERY_MINUTES = 10;

/**
 * Which of the app's cron routes have work at this minute. It asks D1
 * directly, so that a minute with nothing to do never starts the app:
 * starting it takes far more CPU than a free Worker is meant to use.
 */
export async function cronPathsDue(
  database: D1Database,
  scheduledAt: Date,
): Promise<string[]> {
  const stored = await database
    .prepare('SELECT "value" FROM "Setting" WHERE "key" = ?')
    .bind(FETCH_STATE_KEY)
    .first<string>("value");
  const fetchState = stored ? (JSON.parse(stored) as FetchState) : null;

  const paths = [];
  if (fetchIsDue(fetchState, scheduledAt)) paths.push("/api/cron/fetch");
  if (scheduledAt.getUTCMinutes() % TICK_EVERY_MINUTES === 0)
    paths.push("/api/cron/tick");
  return paths;
}
