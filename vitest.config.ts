import { readFile } from "node:fs/promises";
import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: { "~": new URL("./src", import.meta.url).pathname },
  },
  plugins: [
    {
      // The Prisma client is generated for Workers, which import WebAssembly
      // as `*.wasm?module`. Give Node the same compiled module.
      name: "wasm-module",
      enforce: "pre",
      async load(id) {
        if (!id.endsWith(".wasm?module")) return null;
        const path = id.slice(0, -"?module".length);
        const bytes = (await readFile(path)).toString("base64");
        return `export default new WebAssembly.Module(Buffer.from(${JSON.stringify(bytes)}, "base64"));`;
      },
    },
  ],
  test: {
    include: ["src/**/*.test.ts", "*.test.ts"],
    // Database tests each start an in-memory D1 through Wrangler.
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});
