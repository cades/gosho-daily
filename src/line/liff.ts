import { z } from "zod";

export const LIFF_SDK_SCRIPT = "https://static.line-scdn.net/liff/edge/2/sdk.js";

/** The LINE Login channel's ID, the part of a LIFF ID before the hyphen. */
export function liffChannelId(liffId: string): string {
  return liffId.split("-")[0]!;
}

/**
 * Opens a page of the app inside LINE. LINE passes the query on to the LIFF
 * app's endpoint URL, /line, which signs in and moves on to the page.
 */
export function liffUrl(liffId: string, to: string): string {
  return `https://liff.line.me/${liffId}?to=${encodeURIComponent(to)}`;
}

export function lineEntryHref(to: string): string {
  return `/line?to=${encodeURIComponent(to)}`;
}

const verifiedSchema = z.object({
  sub: z.string().min(1),
  aud: z.string(),
});

/**
 * Asks LINE whether an ID token from liff.getIDToken() is genuine, unexpired
 * and made for this channel. Returns the LINE user's ID, or null.
 */
export async function verifyLiffIdToken(
  idToken: string,
  channelId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  let response: Response;
  try {
    response = await fetchImpl("https://api.line.me/oauth2/v2.1/verify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id_token: idToken, client_id: channelId }),
    });
  } catch {
    return null;
  }
  if (!response.ok) return null;
  const parsed = verifiedSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success || parsed.data.aud !== channelId) return null;
  return parsed.data.sub;
}
