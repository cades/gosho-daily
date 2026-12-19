import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import type { LineApi } from "./api";

const OUTBOX_DIR = ".outbox";

export type LineReply = (replyToken: string, text: string) => Promise<void>;

/** Answers in the chat. Replies are free; only pushes count toward the plan. */
export function lineReply(api: Pick<LineApi, "reply">): LineReply {
  return async (replyToken, text) => {
    const response = await api.reply(replyToken, [{ type: "text", text }]);
    if (!response.ok) throw new Error(`line reply ${response.status}`);
  };
}

export function outboxLineReply(): LineReply {
  return async (_replyToken, text) => {
    const dir = resolve(/* turbopackIgnore: true */ process.cwd(), OUTBOX_DIR);
    await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
    await writeFile(
      join(
        /* turbopackIgnore: true */ dir,
        `${new Date().toISOString()}-LINE-reply.txt`,
      ),
      text,
      { flag: "wx" },
    );
  };
}
