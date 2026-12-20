import { resolve } from "node:path";
import { getServerEnv } from "~/env";
import { lineApi } from "~/line/api";
import { OFFERED_CHANNEL_TYPES } from "~/subscription/channels";

import type { ChannelType } from "~/gosho-db";

import { type MailSender, createMailSender } from "../mail";
import type { Channel } from "../types";
import { createEmailChannel } from "./email";
import { createLineChannel } from "./line";
import { createOutboxChannel, createOutboxMailSender } from "./outbox";
import { createTelegramChannel } from "./telegram";

const OUTBOX_DIR = ".outbox";

const outboxDir = () =>
  resolve(/* turbopackIgnore: true */ process.cwd(), OUTBOX_DIR);

export function channelRegistry(): Partial<Record<ChannelType, Channel>> {
  const { dev, telegram, email, line } = getServerEnv();
  if (dev.outbox) {
    const dir = outboxDir();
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
  if (email)
    channels.EMAIL = createEmailChannel({ sender: createMailSender(email) });
  if (line)
    channels.LINE = createLineChannel(lineApi(line.accessToken), {
      liffId: line.liffId,
    });
  return channels;
}

/** Sends mail that isn't a reading, such as the address check. */
export function mailSender(): MailSender | null {
  const { dev, email } = getServerEnv();
  if (dev.outbox) return createOutboxMailSender(outboxDir());
  return email ? createMailSender(email) : null;
}
