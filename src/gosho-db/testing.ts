import { getPlatformProxy } from "wrangler";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { createGoshoClient } from "./index";
import type { PrismaClient } from "./index";

const MIGRATIONS_DIR = fileURLToPath(
  new URL("../../migrations", import.meta.url),
);

export interface TestDatabase {
  client: PrismaClient;
  /** The raw D1 binding, for tests that need SQL Prisma cannot express. */
  d1: D1Database;
  stop(): Promise<void>;
}

const bindings = new WeakMap<PrismaClient, D1Database>();

async function migrationSql(): Promise<string[]> {
  const files = (await readdir(MIGRATIONS_DIR))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  return Promise.all(
    files.map((file) => readFile(`${MIGRATIONS_DIR}/${file}`, "utf8")),
  );
}

/** Splits a migration into statements, the way `wrangler d1 migrations` runs them. */
function statements(sql: string): string[] {
  return sql
    .split(/;\s*$/m)
    .map((statement) =>
      statement
        .split("\n")
        .filter((line) => !line.trim().startsWith("--"))
        .join("\n")
        .trim(),
    )
    .filter(Boolean);
}

/**
 * A real, in-memory Cloudflare D1 database from Wrangler (the same engine
 * as `wrangler dev`), with every migration applied. Tests run against D1
 * itself, so they see its limits, such as having no transactions.
 */
export async function startTestDatabase(): Promise<TestDatabase> {
  const proxy = await getPlatformProxy<{ DB: D1Database }>({
    configPath: fileURLToPath(new URL("../../wrangler.jsonc", import.meta.url)),
    persist: false,
  });
  const d1 = proxy.env.DB;
  for (const sql of await migrationSql()) {
    await d1.batch(statements(sql).map((statement) => d1.prepare(statement)));
  }
  const client = createGoshoClient(d1);
  bindings.set(client, d1);
  return {
    client,
    d1,
    async stop() {
      await client.$disconnect();
      await proxy.dispose();
    },
  };
}

export async function truncateAll(client: PrismaClient): Promise<void> {
  const d1 = bindings.get(client);
  if (!d1) throw new Error("truncateAll needs a client from startTestDatabase");
  const { results } = await d1
    .prepare(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations'`,
    )
    .all<{ name: string }>();
  // One batch is one D1 transaction, so deferred foreign keys let the
  // tables be emptied in any order.
  await d1.batch([
    d1.prepare("PRAGMA defer_foreign_keys = on"),
    ...results.map(({ name }) => d1.prepare(`DELETE FROM "${name}"`)),
  ]);
}
