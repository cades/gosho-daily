import { NextResponse } from "next/server";
import { secretEquals } from "~/auth/secretEquals";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { channelRegistry } from "~/notify/channels/registry";
import { buildMessageContext } from "~/notify/context";
import { dispatchEvents, retryBacklog } from "~/notify/service";
import { storedOrigin } from "~/origin";
import { runTick } from "~/schedule/tick";

import type { NotificationEvent } from "~/gosho-db";

// The Cron Trigger in worker.ts calls this every ten minutes with the cron secret,
// which is derived from GOSHO_KEY and never leaves the Worker.
export async function POST(request: Request) {
  const { cronSecret, actionSecret } = getServerEnv();
  if (
    !cronSecret ||
    !secretEquals(request.headers.get("authorization"), `Bearer ${cronSecret}`)
  )
    return new NextResponse(null, { status: 401 });

  const client = db();
  // Until the owner has signed in once, the app does not know its own
  // address and has nobody to send to.
  const appOrigin = await storedOrigin(client);
  if (!appOrigin) return NextResponse.json({ skipped: "not-signed-in-yet" });

  const now = new Date();
  const dispatchDeps = {
    client,
    now,
    channels: channelRegistry(),
    buildContext: (event: NotificationEvent) =>
      buildMessageContext(client, event, {
        appOrigin,
        actionSecret,
        now,
      }),
  };

  const tick = await runTick({
    client,
    now,
    dispatch: (eventIds) => dispatchEvents(dispatchDeps, eventIds),
  });
  const retried = await retryBacklog(dispatchDeps);
  return NextResponse.json({ ...tick, retried });
}
