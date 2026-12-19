import { createHmac } from "node:crypto";
import { describe, expect, test } from "vitest";

import { INIT_DATA_MAX_AGE_SECONDS, verifyInitData } from "./initData";

// Published example from telegram-mini-apps/init-data-golang (README, "Sign").
const PUBLISHED_TOKEN = "7342037359:AAHI25ES9xCOMPokpYoz-p8XVrZUdygo2J4";
const PUBLISHED_INIT_DATA =
  "user=%7B%22id%22%3A279058397%2C%22first_name%22%3A%22Vladislav%20%2B%20-%20%3F%20%5C%2F%22%2C%22last_name%22%3A%22Kibenko%22%2C%22username%22%3A%22vdkfrost%22%2C%22language_code%22%3A%22ru%22%2C%22is_premium%22%3Atrue%2C%22allows_write_to_pm%22%3Atrue%2C%22photo_url%22%3A%22https%3A%5C%2F%5C%2Ft.me%5C%2Fi%5C%2Fuserpic%5C%2F320%5C%2F4FPEE4tmP3ATHa57u6MqTDih13LTOiMoKoLDRG4PnSA.svg%22%7D&chat_instance=8134722200314281151&chat_type=private&auth_date=1733509682&signature=TYJxVcisqbWjtodPepiJ6ghziUL94-KNpG8Pau-X7oNNLNBM72APCpi_RKiUlBvcqo5L-LAxIc3dnTzcZX_PDg&hash=a433d8f9847bd6addcc563bff7cc82c89e97ea0d90c11fe5729cae6796a36d73";
const PUBLISHED_AUTH = new Date(1733509682 * 1000);

const TOKEN = "123:test-token";
const NOW = new Date("2026-11-17T09:00:00Z");
const nowSeconds = NOW.getTime() / 1000;

function signed(fields: Record<string, string>, token = TOKEN): string {
  const params = new URLSearchParams(fields);
  const check = [...params.entries()]
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  params.set("hash", createHmac("sha256", secret).update(check).digest("hex"));
  return params.toString();
}

const fields = (overrides: Record<string, string> = {}) => ({
  query_id: "AAE",
  user: JSON.stringify({ id: 555, first_name: "宏任" }),
  auth_date: String(nowSeconds - 60),
  signature: "sig",
  ...overrides,
});

describe("verifyInitData", () => {
  test("accepts the published example, signature field included", () => {
    expect(
      verifyInitData(PUBLISHED_INIT_DATA, PUBLISHED_TOKEN, PUBLISHED_AUTH),
    ).toEqual({ telegramUserId: "279058397" });
  });

  test("returns the Telegram user id of fresh, signed data", () => {
    expect(verifyInitData(signed(fields()), TOKEN, NOW)).toEqual({
      telegramUserId: "555",
    });
  });

  test("rejects data signed with another bot token", () => {
    expect(
      verifyInitData(signed(fields(), "999:other"), TOKEN, NOW),
    ).toBeNull();
  });

  test("rejects a tampered field", () => {
    const tampered = signed(fields()).replace("555", "556");
    expect(verifyInitData(tampered, TOKEN, NOW)).toBeNull();
  });

  test.each([
    ["missing", ""],
    ["not hex", "zz"],
  ])("rejects a %s hash", (_, hash) => {
    const params = new URLSearchParams(signed(fields()));
    params.set("hash", hash);
    expect(verifyInitData(params.toString(), TOKEN, NOW)).toBeNull();
  });

  test("rejects data older than a day", () => {
    const stale = String(nowSeconds - INIT_DATA_MAX_AGE_SECONDS - 1);
    expect(
      verifyInitData(signed(fields({ auth_date: stale })), TOKEN, NOW),
    ).toBeNull();
  });

  test("rejects data without a usable user", () => {
    for (const user of ["", "not json", JSON.stringify({ id: "555" })]) {
      expect(verifyInitData(signed(fields({ user })), TOKEN, NOW)).toBeNull();
    }
  });
});
