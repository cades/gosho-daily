import { expect, test } from "vitest";

import nextConfig from "./next.config";

test("every response carries X-Robots-Tag", async () => {
  const rules = await nextConfig.headers!();
  expect(rules).toContainEqual({
    source: "/:path*",
    headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
  });
});
