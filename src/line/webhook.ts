import { z } from "zod";
import { hasEnabledOfferedChannel } from "~/subscription/channels";
import { type ReceivingOutcome, setReceivingFromChat } from "~/subscription/chatCommands";
import { holdHint, notReceivingLine } from "~/subscription/copy";
import { restartTimers } from "~/subscription/settings";
import { consumeLinkToken, unlinkAddress } from "~/telegram/link";

import { type PrismaClient, inSequence } from "~/gosho-db";

import { LINK_WORD } from "./link";

const sourceSchema = z.object({ type: z.literal("user"), userId: z.string().min(1) });

const eventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("message"),
    replyToken: z.string(),
    source: sourceSchema,
    message: z.object({ type: z.string(), text: z.string().optional() }),
  }),
  z.object({
    type: z.literal("follow"),
    replyToken: z.string(),
    source: sourceSchema,
  }),
  z.object({ type: z.literal("unfollow"), source: sourceSchema }),
]);

const bodySchema = z.object({ events: z.array(z.unknown()) });

const LINK = new RegExp(`^${LINK_WORD}\\s+(\\S+)$`);
const PAUSE = /^(暫停|\/pause)$/i;
const RESUME = /^(恢復|\/resume)$/i;
const STOP = /^(解除連結|\/stop)$/i;

export const LINE_REPLIES = {
  linked: "連結好了。之後會照你設定的頻率和時間，把下一段御書送到這裡。",
  invalid: "請到御書網站的通知設定頁，按「連結 LINE」。",
  stopped: "已解除連結，不會再從這裡收到通知。",
  paused: "暫停了，進度會保留。想恢復時傳「恢復」。",
  alreadyUnsubscribed: "已經取消訂閱了，不會再收到通知。想再訂閱時傳「恢復」。",
  resumed: "恢復了。下一段會照你設定的頻率和時間送到這裡。",
  notPaused: "目前沒有暫停，會照你設定的頻率和時間送到這裡。",
  welcomeBack: "歡迎回來。之後會照你設定的頻率和時間，把下一段御書送到這裡。",
  help: "想暫停推播就傳「暫停」，想恢復就傳「恢復」；傳「解除連結」就不會再從這裡收到通知。",
};

export type LineWebhookDeps = {
  client: PrismaClient;
  reply: (replyToken: string, text: string) => Promise<void>;
  displayName: (userId: string) => Promise<string | null>;
  now: Date;
};

function receivingReply(outcome: ReceivingOutcome): string {
  switch (outcome.kind) {
    case "not-linked":
      return LINE_REPLIES.invalid;
    case "paused":
      return LINE_REPLIES.paused;
    case "already-unsubscribed":
      return LINE_REPLIES.alreadyUnsubscribed;
    case "resumed": {
      const hint = outcome.hold && holdHint(outcome.hold);
      if (outcome.hold && hint)
        return `${outcome.resumed ? "已解除暫停，不過" : ""}${notReceivingLine(outcome.hold)}。${hint}`;
      return outcome.resumed ? LINE_REPLIES.resumed : LINE_REPLIES.notPaused;
    }
  }
}

async function isLinked(client: PrismaClient, userId: string): Promise<boolean> {
  const channel = await client.contactChannel.findUnique({
    where: { type_address: { type: "LINE", address: userId } },
    select: { id: true },
  });
  return channel !== null;
}

async function textReply(
  deps: LineWebhookDeps,
  userId: string,
  text: string,
): Promise<string> {
  const { client, now } = deps;
  const link = LINK.exec(text);
  if (link) {
    const displayName = await deps.displayName(userId).catch(() => null);
    const outcome = await consumeLinkToken(
      client,
      link[1]!,
      { chatId: userId, displayName },
      now,
      "LINE",
    );
    return outcome === "linked" ? LINE_REPLIES.linked : LINE_REPLIES.invalid;
  }
  if (STOP.test(text)) {
    await unlinkAddress(client, "LINE", userId);
    return LINE_REPLIES.stopped;
  }
  if (PAUSE.test(text) || RESUME.test(text))
    return receivingReply(
      await setReceivingFromChat(client, "LINE", userId, RESUME.test(text), now),
    );
  return (await isLinked(client, userId)) ? LINE_REPLIES.help : LINE_REPLIES.invalid;
}

/** Turns the account back on when the owner unblocks it. */
async function welcomeBack(
  { client, now }: LineWebhookDeps,
  userId: string,
): Promise<"restored" | "linked" | "not-linked"> {
  return inSequence(client, async (tx) => {
    const channel = await tx.contactChannel.findUnique({
      where: { type_address: { type: "LINE", address: userId } },
    });
    if (!channel) return "not-linked";
    if (channel.disabledReason !== "BLOCKED") return "linked";
    const hadChannel = await hasEnabledOfferedChannel(tx, channel.memberId);
    await tx.contactChannel.update({
      where: { id: channel.id },
      data: { enabled: true, disabledReason: null },
    });
    if (!hadChannel) await restartTimers(tx, channel.memberId, now);
    return "restored";
  });
}

async function handleEvent(deps: LineWebhookDeps, raw: unknown): Promise<void> {
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) return;
  const event = parsed.data;
  const { userId } = event.source;
  switch (event.type) {
    case "unfollow":
      await deps.client.contactChannel.updateMany({
        where: { type: "LINE", address: userId },
        data: { enabled: false, disabledReason: "BLOCKED" },
      });
      return;
    case "follow": {
      const state = await welcomeBack(deps, userId);
      await deps.reply(
        event.replyToken,
        state === "restored"
          ? LINE_REPLIES.welcomeBack
          : state === "linked"
            ? LINE_REPLIES.help
            : LINE_REPLIES.invalid,
      );
      return;
    }
    case "message": {
      if (event.message.type !== "text" || event.message.text === undefined) return;
      await deps.reply(
        event.replyToken,
        await textReply(deps, userId, event.message.text.trim()),
      );
      return;
    }
  }
}

/** Handles one webhook request from LINE, whose signature was checked. */
export async function handleLineWebhook(
  deps: LineWebhookDeps,
  body: unknown,
): Promise<void> {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return;
  for (const event of parsed.data.events) await handleEvent(deps, event);
}
