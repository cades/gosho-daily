import { z } from "zod";

import { renderTelegram } from "../templates/telegram";
import type { Channel, MessageContext, SendResult } from "../types";

const MAX_INLINE_RETRY_SECONDS = 30;

const responseSchema = z.object({
  description: z.string().optional(),
  parameters: z.object({ retry_after: z.number().optional() }).optional(),
  result: z.object({ message_id: z.number() }).optional(),
});

type Deps = {
  token: string;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

type Attempt =
  | { kind: "sent"; messageId: string }
  | {
      kind: "failed";
      status: number;
      description?: string;
      retryAfter?: number;
    }
  | { kind: "network-error" };

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createTelegramChannel({
  token,
  fetch: fetchImpl = fetch,
  sleep = defaultSleep,
}: Deps): Channel {
  const scrub = (text: string) => text.split(token).join("[redacted]");

  async function attempt(
    chatId: string,
    message: MessageContext,
  ): Promise<Attempt> {
    const { text, buttons } = renderTelegram(message);
    let response: Response;
    try {
      response = await fetchImpl(
        `https://api.telegram.org/bot${token}/sendMessage`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: buttons },
            link_preview_options: { is_disabled: true },
          }),
        },
      );
    } catch {
      return { kind: "network-error" };
    }
    const parsed = responseSchema.safeParse(
      await response.json().catch(() => null),
    );
    const body = parsed.success ? parsed.data : {};
    if (response.ok && body.result)
      return { kind: "sent", messageId: String(body.result.message_id) };
    return {
      kind: "failed",
      status: response.status,
      description: body.description,
      retryAfter: body.parameters?.retry_after,
    };
  }

  function toResult(outcome: Exclude<Attempt, { kind: "sent" }>): SendResult {
    if (outcome.kind === "network-error")
      return { ok: false, permanent: false, reason: "telegram network error" };
    const reason = scrub(
      `telegram ${outcome.status}${outcome.description ? `: ${outcome.description}` : ""}`,
    );
    if (outcome.status === 403)
      return { ok: false, permanent: true, disableChannel: "BLOCKED", reason };
    return { ok: false, permanent: false, reason };
  }

  return {
    type: "TELEGRAM",
    async send(chatId, message) {
      let outcome = await attempt(chatId, message);
      if (
        outcome.kind === "failed" &&
        outcome.status === 429 &&
        outcome.retryAfter !== undefined &&
        outcome.retryAfter <= MAX_INLINE_RETRY_SECONDS
      ) {
        await sleep(outcome.retryAfter * 1000);
        outcome = await attempt(chatId, message);
      }
      if (outcome.kind === "sent")
        return { ok: true, providerMessageId: outcome.messageId };
      return toResult(outcome);
    },
  };
}
