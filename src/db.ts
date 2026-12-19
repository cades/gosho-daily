import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";

import { type PrismaClient, createGoshoClient } from "~/gosho-db";

/**
 * One Prisma client per request. A Worker must not share database clients
 * between requests, so this is cached per React render, not globally.
 */
export const db: () => PrismaClient = cache(() =>
  createGoshoClient(getCloudflareContext().env.DB),
);
