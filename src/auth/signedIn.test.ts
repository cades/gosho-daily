import { beforeEach, expect, test, vi } from "vitest";

import type { ServerEnv } from "~/env";

const startFetchingBook = vi.fn(async () => {});
const background: Promise<unknown>[] = [];
vi.mock("~/platform", () => ({
  startFetchingBook: () => startFetchingBook(),
  runInBackground: (work: Promise<unknown>) => void background.push(work),
}));
vi.mock("~/db", () => ({ db: () => ({}) }));
vi.mock("~/origin", () => ({ rememberOrigin: async () => {} }));

const { afterSignIn } = await import("./signedIn");
const env = { telegram: null } as unknown as ServerEnv;

beforeEach(() => {
  startFetchingBook.mockReset().mockResolvedValue(undefined);
  background.length = 0;
});

test("signing in starts fetching the 御書 without making the owner wait", async () => {
  let finish = () => {};
  startFetchingBook.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  await afterSignIn(env, "https://gosho.example");
  expect(startFetchingBook).toHaveBeenCalledOnce();
  finish();
  await Promise.all(background);
});

test("signing in works when the fetch cannot be started", async () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  startFetchingBook.mockRejectedValue(new Error("rate limited"));
  await afterSignIn(env, "https://gosho.example");
  await expect(Promise.all(background)).resolves.toBeDefined();
  expect(logged).toHaveBeenCalled();
  logged.mockRestore();
});
