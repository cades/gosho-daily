import { beforeEach, expect, test, vi } from "vitest";
import { signAction } from "~/actions/links";

import { GET, POST } from "./route";

const ACTION_SECRET = "a".repeat(40);
const now = new Date();

vi.mock("~/env", () => ({
  getServerEnv: () => ({
    appOrigin: "https://gosho.example",
    actionSecret: "a".repeat(40),
  }),
}));
vi.mock("~/db", () => ({ db: () => ({}) }));

const stopEmail = vi.fn();
vi.mock("~/actions/stopEmail", () => ({
  stopEmail: (...args: unknown[]) => stopEmail(...args),
}));

beforeEach(() => {
  stopEmail.mockReset();
});

const url = (token: string) => `https://gosho.example/a/${token}/one-click`;
const params = (token: string) => ({ params: Promise.resolve({ token }) });

const post = (token: string) =>
  POST(
    new Request(url(token), {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "List-Unsubscribe=One-Click",
    }),
    params(token),
  );

test("a one-click POST stops email for the member in the token", async () => {
  const token = await signAction(
    { memberId: "m1", action: "stop-email" },
    ACTION_SECRET,
    now,
  );
  const response = await post(token);
  expect(response.status).toBe(200);
  expect(stopEmail).toHaveBeenCalledExactlyOnceWith({}, "m1");
});

test.each([
  [
    "a pause token",
    () => signAction({ memberId: "m1", action: "pause" }, ACTION_SECRET, now),
  ],
  ["a forged token", async () => "not-a-token"],
])("%s is refused", async (_, makeToken) => {
  const response = await post(await makeToken());
  expect(response.status).toBe(400);
  expect(stopEmail).not.toHaveBeenCalled();
});

test("GET only redirects to the confirmation page", async () => {
  const token = await signAction(
    { memberId: "m1", action: "stop-email" },
    ACTION_SECRET,
    now,
  );
  const response = await GET(new Request(url(token)), params(token));
  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(
    `https://gosho.example/a/${token}`,
  );
  expect(stopEmail).not.toHaveBeenCalled();
});
