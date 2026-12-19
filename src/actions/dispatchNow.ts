import { db } from "~/db";
import { getServerEnv } from "~/env";
import { channelRegistry } from "~/notify/channels/registry";
import { buildMessageContext } from "~/notify/context";
import { dispatchEvents } from "~/notify/service";
import { requestOrigin } from "~/origin";

import type { NotificationEvent } from "~/gosho-db";

export async function dispatchNow(eventId: string, now: Date): Promise<void> {
  try {
    const client = db();
    const { actionSecret } = getServerEnv();
    const appOrigin = await requestOrigin();
    await dispatchEvents(
      {
        client,
        now,
        channels: channelRegistry(),
        buildContext: (event: NotificationEvent) =>
          buildMessageContext(client, event, {
            appOrigin,
            actionSecret,
            now,
          }),
      },
      [eventId],
    );
  } catch (error) {
    console.error(`Dispatching notification event ${eventId} failed`, error);
  }
}
