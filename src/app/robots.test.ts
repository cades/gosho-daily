import { expect, test } from "vitest";

import robots from "./robots";

test("robots.txt disallows everything", () => {
  expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
});
