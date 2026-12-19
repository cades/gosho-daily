import { headers } from "next/headers";

import type { PrismaClient } from "~/gosho-db";

import { getServerEnv } from "./env";

const APP_ORIGIN_SETTING = "appOrigin";

/** The site's own address as the browser reached it. */
export function originOf(request: Request): string {
  return getServerEnv().appOrigin ?? new URL(request.url).origin;
}

/** The same, inside a page or a server action. */
export async function requestOrigin(): Promise<string> {
  const fixed = getServerEnv().appOrigin;
  if (fixed) return fixed;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  const proto =
    list.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Remembers the address the owner signed in at, so that work started by the
 * Cron Trigger, which has no request to look at, can still build links.
 */
export async function rememberOrigin(
  client: Pick<PrismaClient, "setting">,
  origin: string,
): Promise<void> {
  await client.setting.upsert({
    where: { key: APP_ORIGIN_SETTING },
    create: { key: APP_ORIGIN_SETTING, value: origin },
    update: { value: origin },
  });
}

export async function storedOrigin(
  client: Pick<PrismaClient, "setting">,
): Promise<string | null> {
  const fixed = getServerEnv().appOrigin;
  if (fixed) return fixed;
  const row = await client.setting.findUnique({
    where: { key: APP_ORIGIN_SETTING },
  });
  return row?.value ?? null;
}
