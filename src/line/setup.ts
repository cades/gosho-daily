import type { LineApi } from "./api";

/** Points the owner's LINE account at this site's webhook. Runs at each sign-in. */
export function setUpLineWebhook(
  api: Pick<LineApi, "setWebhook">,
  origin: string,
): Promise<boolean> {
  return api.setWebhook(`${origin}/api/line/webhook`);
}
