import { z } from "zod";
import { holdHint, notReceivingLine } from "~/subscription/copy";
import { type SubscriberHold, subscriberHold } from "~/subscription/receiving";
import { pauseSubscription, resumeSubscription } from "~/subscription/settings";

import type { PrismaClient } from "~/gosho-db";

import { consumeLinkToken, unlinkChat } from "./link";

const updateSchema = z.object({
  message: z.object({
    text: z.string(),
    chat: z.object({ id: z.number(), type: z.string() }),
    from: z
      .object({
        first_name: z.string().optional(),
        username: z.string().optional(),
      })
      .optional(),
  }),
});

const COMMAND = /^\/(start|stop|pause|resume)(?:@\w+)?(?:\s+(\S+))?\s*$/;

export const REPLIES = {
  linked: "連結好了。之後會照你設定的頻率和時間，把下一段御書送到這裡。",
  invalid: "請到御書網站的通知設定頁，按「連結 Telegram」。",
  stopped: "已解除連結，不會再從這裡收到通知。",
  paused:
    "暫停了，進度會保留。想恢復時傳 /resume，或從左下角的選單打開設定頁。",
  alreadyUnsubscribed: "已經取消訂閱了，不會再收到通知。想再訂閱時傳 /resume。",
  resumed: "恢復了。下一段會照你設定的頻率和時間送到這裡。",
  notPaused: "目前沒有暫停，會照你設定的頻率和時間送到這裡。",
};

function resumeReply(resumed: boolean, hold: SubscriberHold | null): string {
  const hint = hold && holdHint(hold);
  if (hold && hint)
    return `${resumed ? "已解除暫停，不過" : ""}${notReceivingLine(hold)}。${hint}`;
  return resumed ? REPLIES.resumed : REPLIES.notPaused;
}

async function setReceiving(
  { client, reply, now }: Deps,
  chatId: string,
  receiving: boolean,
): Promise<void> {
  const channel = await client.contactChannel.findUnique({
    where: { type_address: { type: "TELEGRAM", address: chatId } },
    select: { memberId: true },
  });
  if (!channel) {
    await reply(chatId, REPLIES.invalid);
    return;
  }
  if (receiving) {
    const resumed = await resumeSubscription(client, channel.memberId, now);
    const subscriber = await client.subscriber.findUnique({
      where: { memberId: channel.memberId },
      select: { status: true, onboardedAt: true, lastVerifiedAt: true },
    });
    const hold = subscriber ? subscriberHold(subscriber, now) : null;
    await reply(chatId, resumeReply(resumed, hold));
    return;
  }
  const subscriber = await client.subscriber.findUnique({
    where: { memberId: channel.memberId },
    select: { status: true },
  });
  if (subscriber?.status === "UNSUBSCRIBED") {
    await reply(chatId, REPLIES.alreadyUnsubscribed);
    return;
  }
  await pauseSubscription(client, channel.memberId);
  await reply(chatId, REPLIES.paused);
}

type Deps = {
  client: PrismaClient;
  reply: (chatId: string, text: string) => Promise<void>;
  now: Date;
};

export async function handleTelegramUpdate(
  deps: Deps,
  update: unknown,
): Promise<void> {
  const { client, reply, now } = deps;
  const parsed = updateSchema.safeParse(update);
  if (!parsed.success) return;
  const { text, chat, from } = parsed.data.message;
  if (chat.type !== "private") return;
  const command = COMMAND.exec(text.trim());
  if (!command) return;

  const chatId = String(chat.id);
  if (command[1] === "stop") {
    await unlinkChat(client, chatId);
    await reply(chatId, REPLIES.stopped);
    return;
  }
  if (command[1] === "pause" || command[1] === "resume") {
    await setReceiving(deps, chatId, command[1] === "resume");
    return;
  }

  const token = command[2];
  const displayName = from?.username
    ? `@${from.username}`
    : (from?.first_name ?? null);
  const outcome = token
    ? await consumeLinkToken(client, token, { chatId, displayName }, now)
    : "invalid";
  await reply(chatId, outcome === "linked" ? REPLIES.linked : REPLIES.invalid);
}
