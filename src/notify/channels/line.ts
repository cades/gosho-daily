import type { LineApi } from "~/line/api";

import { type LineRenderOptions, renderLine } from "../templates/line";
import type { Channel, SendResult } from "../types";

/** Sends readings to the owner's LINE account through their Official Account. */
export function createLineChannel(
  api: Pick<LineApi, "push">,
  options: LineRenderOptions = {},
): Channel {
  return {
    type: "LINE",
    async send(userId, message): Promise<SendResult> {
      let response;
      try {
        response = await api.push(userId, [renderLine(message, options)]);
      } catch {
        return { ok: false, permanent: false, reason: "line network error" };
      }
      if (response.ok)
        return {
          ok: true,
          providerMessageId: response.sentMessageId ?? `line-${response.status}`,
        };
      const reason = `line ${response.status}${response.message ? `: ${response.message}` : ""}`;
      // 400 means LINE refused this message as written, so sending it again
      // would fail the same way. 429 is a rate limit or the month's free
      // messages running out, and 5xx is LINE's side: both can pass.
      return { ok: false, permanent: response.status === 400, reason };
    },
  };
}
