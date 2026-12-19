import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const OUTBOX_DIR = ".outbox";

export type Reply = (chatId: string, text: string) => Promise<void>;

export function telegramReply(botToken: string): Reply {
  return async (chatId, text) => {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
      },
    );
    if (!response.ok) throw new Error(`telegram reply ${response.status}`);
  };
}

export function outboxReply(): Reply {
  return async (_chatId, text) => {
    const dir = resolve(/* turbopackIgnore: true */ process.cwd(), OUTBOX_DIR);
    await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
    await writeFile(
      join(
        /* turbopackIgnore: true */ dir,
        `${new Date().toISOString()}-TELEGRAM-reply.txt`,
      ),
      text,
      { flag: "wx" },
    );
  };
}
