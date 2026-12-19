// Writes the next D1 migration from the difference between the migrations
// already in ./migrations and prisma/schema.prisma.
//
//   pnpm db:migration add_something
//
// Wrangler applies the files in order (`wrangler d1 migrations apply`).
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const name = process.argv[2];
if (!name || !/^[a-z0-9_]+$/.test(name)) {
  console.error("Usage: pnpm db:migration <name, in lower_snake_case>");
  process.exit(1);
}

const dir = "migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const next = String(files.length + 1).padStart(4, "0");

// Build the current schema from the existing migrations in the throwaway
// SQLite file that prisma.config.ts names, then let Prisma diff it against
// the schema.
const dbFile = join(".wrangler", "prisma-diff.sqlite");
mkdirSync(".wrangler", { recursive: true });
rmSync(dbFile, { force: true });
const db = new DatabaseSync(dbFile);
for (const file of files) db.exec(readFileSync(join(dir, file), "utf8"));
db.close();

const sql = execFileSync(
  "npx",
  [
    "prisma",
    "migrate",
    "diff",
    "--from-config-datasource",
    "--to-schema",
    "prisma/schema.prisma",
    "--script",
  ],
  { encoding: "utf8" },
);
rmSync(dbFile, { force: true });

const body = fixJsonDefaults(sql).trim();
if (!body || body === "-- This is an empty migration.") {
  console.log("The schema matches the migrations; nothing to write.");
  process.exit(0);
}
const file = join(dir, `${next}_${name}.sql`);
writeFileSync(file, `${body}\n`);
console.log(`Wrote ${file}. Read it before committing.`);

// Prisma writes `DEFAULT []` for a Json default on SQLite, which SQLite reads
// as an identifier. Quote it.
export function fixJsonDefaults(text) {
  return text.replace(/DEFAULT (\[\]|\{\})/g, "DEFAULT '$1'");
}
