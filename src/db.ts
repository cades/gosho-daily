import { cache } from "react";

import { type PrismaClient, createGoshoClient } from "~/gosho-db";
import { appDatabase } from "~/platform";

/**
 * One Prisma client per request. A Worker must not share database clients
 * between requests, so this is cached per React render, not globally.
 */
export const db: () => PrismaClient = cache(() =>
  createGoshoClient(appDatabase()),
);
