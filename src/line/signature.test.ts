import { createHmac } from "node:crypto";
import { describe, expect, test } from "vitest";

import { validLineSignature } from "./signature";

const secret = "channel-secret";
const body = '{"destination":"U1","events":[]}';
const sign = (text: string, key = secret) =>
  createHmac("sha256", key).update(text).digest("base64");

describe("validLineSignature", () => {
  test("accepts the body LINE signed", () => {
    expect(validLineSignature(body, secret, sign(body))).toBe(true);
  });

  test("refuses a missing, wrong or truncated signature", () => {
    expect(validLineSignature(body, secret, null)).toBe(false);
    expect(validLineSignature(body, secret, sign(body, "other"))).toBe(false);
    expect(validLineSignature(`${body} `, secret, sign(body))).toBe(false);
    expect(validLineSignature(body, secret, sign(body).slice(0, 10))).toBe(false);
  });
});
