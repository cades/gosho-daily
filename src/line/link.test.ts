import { describe, expect, test } from "vitest";

import { lineLinkUrl } from "./link";

describe("lineLinkUrl", () => {
  test("opens a chat with the account and the linking message typed", () => {
    expect(lineLinkUrl("@123abcde", "tok_en-1")).toBe(
      "https://line.me/R/oaMessage/%40123abcde/?%E9%80%A3%E7%B5%90%20tok_en-1",
    );
  });

  test("adds the @ when the basic ID lacks it", () => {
    expect(lineLinkUrl("123abcde", "t")).toMatch(
      /^https:\/\/line\.me\/R\/oaMessage\/%40123abcde\//,
    );
  });
});
