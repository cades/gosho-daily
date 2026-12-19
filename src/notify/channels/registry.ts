import { resolve } from "node:path";
import { getServerEnv } from "~/env";
import { OFFERED_CHANNEL_TYPES } from "~/subscription/channels";

import type { ChannelType } from "~/gosho-db";

import type { Channel } from "../types";
import { createOutboxChannel } from "./outbox";
import { createTelegramChannel } from "./telegram";

const OUTBOX_DIR = ".outbox";

export function channelRegistry(): Partial<Record<ChannelType, Channel>> {
  const { dev, telegram } = getServerEnv();
  if (dev.outbox) {
    const dir = resolve(/* turbopackIgnore: true */ process.cwd(), OUTBOX_DIR);
    return Object.fromEntries(
      OFFERED_CHANNEL_TYPES.map((type) => [
        type,
        createOutboxChannel(type, dir),
      ]),
    );
  }
  const channels: Partial<Record<ChannelType, Channel>> = {};
  if (telegram)
    channels.TELEGRAM = createTelegramChannel({ token: telegram.botToken });
  return channels;
}
