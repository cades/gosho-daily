import { z } from "zod";

const API = "https://api.line.me/v2/bot";

export type LineMessage = Record<string, unknown>;

export type LineResponse = {
  status: number;
  ok: boolean;
  /** The error message LINE gave, if any. */
  message?: string;
  /** The id of the first message LINE sent, when it says. */
  sentMessageId?: string;
};

const responseSchema = z.object({
  message: z.string().optional(),
  sentMessages: z.array(z.object({ id: z.string() })).optional(),
});
const botInfoSchema = z.object({ basicId: z.string().min(1) });
const profileSchema = z.object({ displayName: z.string().optional() });

/** The few Messaging API calls the app makes with the owner's channel. */
export function lineApi(accessToken: string, fetchImpl: typeof fetch = fetch) {
  const call = (method: "GET" | "POST" | "PUT", path: string, body?: object) =>
    fetchImpl(`${API}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${accessToken}`,
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

  const outcome = async (response: Response): Promise<LineResponse> => {
    const parsed = responseSchema.safeParse(
      await response.json().catch(() => null),
    );
    const body = parsed.success ? parsed.data : {};
    if (response.ok)
      return {
        status: response.status,
        ok: true,
        sentMessageId: body.sentMessages?.[0]?.id,
      };
    return { status: response.status, ok: false, message: body.message };
  };

  return {
    async push(to: string, messages: LineMessage[]): Promise<LineResponse> {
      return outcome(await call("POST", "/message/push", { to, messages }));
    },
    async reply(
      replyToken: string,
      messages: LineMessage[],
    ): Promise<LineResponse> {
      return outcome(
        await call("POST", "/message/reply", { replyToken, messages }),
      );
    },
    /** The account's basic ID, such as @123abcde, or null if LINE says no. */
    async basicId(): Promise<string | null> {
      const response = await call("GET", "/info");
      if (!response.ok) return null;
      const parsed = botInfoSchema.safeParse(await response.json());
      return parsed.success ? parsed.data.basicId : null;
    },
    async displayName(userId: string): Promise<string | null> {
      const response = await call(
        "GET",
        `/profile/${encodeURIComponent(userId)}`,
      );
      if (!response.ok) return null;
      const parsed = profileSchema.safeParse(await response.json());
      return parsed.success ? (parsed.data.displayName ?? null) : null;
    },
    async setWebhook(endpoint: string): Promise<boolean> {
      const response = await call("PUT", "/channel/webhook/endpoint", {
        endpoint,
      });
      return response.ok;
    },
  };
}

export type LineApi = ReturnType<typeof lineApi>;
