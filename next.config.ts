import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Type-check the app, not the tests (`pnpm typecheck` does the same).
  typescript: { tsconfigPath: "tsconfig.typecheck.json" },
  // Tools that run on your computer, never in the Worker. Leaving them out
  // keeps the Worker small enough for Cloudflare's size limit.
  outputFileTracingExcludes: {
    "*": [
      "node_modules/prisma/**",
      "node_modules/wrangler/**",
      "node_modules/@prisma/client/runtime/*{mysql,postgresql,sqlserver,cockroachdb}*",
      "node_modules/.pnpm/prisma@*/**",
      "node_modules/.pnpm/wrangler@*/**",
      "node_modules/.pnpm/miniflare@*/**",
      "node_modules/.pnpm/workerd@*/**",
      "node_modules/.pnpm/@cloudflare+workerd-*/**",
      "node_modules/.pnpm/esbuild@*/**",
      "node_modules/.pnpm/@esbuild+*/**",
      "node_modules/.pnpm/@prisma+client@*/node_modules/@prisma/client/runtime/*{mysql,postgresql,sqlserver,cockroachdb}*",
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;

// `pnpm dev` gets the same bindings as the Worker: the local D1 database
// and the secrets in .dev.vars.
initOpenNextCloudflareForDev();
