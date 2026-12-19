import { defineConfig } from "prisma/config";

// The database is Cloudflare D1. Prisma reads the schema here and generates
// the client; migrations are plain SQL files in ./migrations, written with
// `pnpm db:migration <name>` and applied by Wrangler. The local URL only lets
// `prisma migrate diff` know the provider; nothing is written to it.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: "file:./.wrangler/prisma-diff.sqlite" },
});
