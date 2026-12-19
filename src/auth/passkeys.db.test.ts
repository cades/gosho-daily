import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";

import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import { OWNER_ID } from "./owner";
import {
  completePasskeyLogin,
  finishPasskeyRegistration,
  loadPasskeys,
  removePasskey,
  startPasskeyLogin,
  startPasskeyRegistration,
} from "./passkeys";
import { TestPasskey } from "./passkeyTesting";
import { readSession } from "./session";

const origin = "https://gosho-daily.example.workers.dev";
const now = new Date("2026-12-19T12:00:00Z");
const later = (seconds: number) => new Date(now.getTime() + seconds * 1000);
const passkeySecret = "passkey-secret";
const sessionSecret = "session-secret";

let database: TestDatabase;

beforeAll(async () => {
  database = await startTestDatabase();
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(database.client);
});

const deps = (overrides: { now?: Date; passkeySecret?: string } = {}) => ({
  client: database.client,
  passkeySecret,
  sessionSecret,
  now,
  ...overrides,
});

const startRegistration = (at = origin) =>
  startPasskeyRegistration(deps(), { memberId: OWNER_ID, origin: at });

async function register(passkey: TestPasskey, at = origin) {
  const { options, challengeToken } = await startRegistration(at);
  return finishPasskeyRegistration(deps(), {
    memberId: OWNER_ID,
    origin: at,
    challengeToken,
    response: passkey.register(options, { origin: at }),
    name: "iPhone",
  });
}

async function signIn(passkey: TestPasskey, overrides = {}) {
  const { options, challengeToken } = await startPasskeyLogin(deps(overrides), { origin });
  return completePasskeyLogin(deps(overrides), {
    origin,
    challengeToken,
    response: passkey.signIn(options, { origin }),
    returnTo: "/notes",
  });
}

const list = (overrides = {}, at = origin) =>
  loadPasskeys(deps(overrides), { memberId: OWNER_ID, origin: at });

describe("adding a passkey", () => {
  test("keeps it under the device's name", async () => {
    expect(await register(new TestPasskey())).toBe(true);
    expect(await list()).toMatchObject([{ name: "iPhone", lastUsedAt: null, problem: null }]);
  });

  test("asks the device to check it is the owner and to keep the passkey", async () => {
    const { options } = await startRegistration();
    expect(options.rp.id).toBe("gosho-daily.example.workers.dev");
    expect(options.authenticatorSelection).toMatchObject({
      residentKey: "required",
      userVerification: "required",
    });
  });

  test("tells the device which passkeys this site already has", async () => {
    const passkey = new TestPasskey();
    await register(passkey);
    const { options } = await startRegistration();
    expect(options.excludeCredentials?.map(({ id }) => id)).toEqual([
      passkey.id.toString("base64url"),
    ]);
  });

  test("refuses an answer made for another site, another attempt, or too late", async () => {
    const { options, challengeToken } = await startRegistration();
    const other = await startRegistration();
    const passkey = new TestPasskey();
    const finish = (overrides: object, at = now) =>
      finishPasskeyRegistration(deps({ now: at }), {
        memberId: OWNER_ID,
        origin,
        challengeToken,
        response: passkey.register(options, { origin }),
        name: "iPhone",
        ...overrides,
      });

    expect(
      await finish({ response: passkey.register(options, { origin: "https://evil.example" }) }),
    ).toBe(false);
    expect(await finish({ challengeToken: other.challengeToken })).toBe(false);
    expect(await finish({ challengeToken: undefined })).toBe(false);
    expect(await finish({}, later(301))).toBe(false);
    expect(await finish({ response: { id: "x" } })).toBe(false);
    expect(
      await finish({ response: passkey.register(options, { origin, verifyUser: false }) }),
    ).toBe(false);
    expect(await list()).toEqual([]);
    expect(await finish({})).toBe(true);
  });
});

describe("signing in", () => {
  test("gives the owner a session and returns to the page asked for", async () => {
    const passkey = new TestPasskey();
    await register(passkey);

    const outcome = await signIn(passkey);

    expect(outcome).toMatchObject({ kind: "ok", redirectTo: "/notes" });
    if (outcome.kind !== "ok") return;
    expect(await readSession(outcome.sessionToken, sessionSecret, now)).toEqual({
      memberId: OWNER_ID,
    });
    expect(await list()).toMatchObject([{ lastUsedAt: now }]);
    expect(
      await database.client.subscriber.findUniqueOrThrow({ where: { memberId: OWNER_ID } }),
    ).toMatchObject({ lastVerifiedAt: now });
  });

  test("works again and again", async () => {
    const passkey = new TestPasskey();
    await register(passkey);
    expect(await signIn(passkey)).toMatchObject({ kind: "ok" });
    expect(await signIn(passkey, { now: later(60) })).toMatchObject({ kind: "ok" });
  });

  test("does not tell a visitor which passkeys exist", async () => {
    await register(new TestPasskey());
    const { options } = await startPasskeyLogin(deps(), { origin });
    expect(options.allowCredentials ?? []).toEqual([]);
    expect(options.userVerification).toBe("required");
  });

  test("refuses a passkey this site does not have", async () => {
    await register(new TestPasskey());
    expect(await signIn(new TestPasskey())).toEqual({ kind: "unknown-passkey" });
  });

  test("refuses a removed passkey", async () => {
    const passkey = new TestPasskey();
    await register(passkey);
    await removePasskey(database.client, OWNER_ID, passkey.id.toString("base64url"));
    expect(await signIn(passkey)).toEqual({ kind: "unknown-passkey" });
  });

  test("refuses another key that claims the same id", async () => {
    const passkey = new TestPasskey();
    await register(passkey);
    const impostor = new TestPasskey();
    Object.assign(impostor, { id: passkey.id });
    expect(await signIn(impostor)).toEqual({ kind: "invalid" });
  });

  test("refuses an answer for another site, another attempt, too late, or without the owner's face or PIN", async () => {
    const passkey = new TestPasskey();
    await register(passkey);
    const { options, challengeToken } = await startPasskeyLogin(deps(), { origin });
    const other = await startPasskeyLogin(deps(), { origin });
    const complete = (overrides: object, at = now) =>
      completePasskeyLogin(deps({ now: at }), {
        origin,
        challengeToken,
        response: passkey.signIn(options, { origin }),
        returnTo: undefined,
        ...overrides,
      });

    const invalid = { kind: "invalid" };
    expect(
      await complete({ response: passkey.signIn(options, { origin: "https://evil.example" }) }),
    ).toEqual(invalid);
    expect(await complete({ challengeToken: other.challengeToken })).toEqual(invalid);
    expect(await complete({ challengeToken: undefined })).toEqual(invalid);
    expect(await complete({}, later(301))).toEqual(invalid);
    expect(await complete({ response: null })).toEqual(invalid);
    expect(
      await complete({ response: passkey.signIn(options, { origin, verifyUser: false }) }),
    ).toEqual(invalid);
    expect(await complete({})).toMatchObject({ kind: "ok" });
  });

  test("does not take a challenge that was given for adding a passkey", async () => {
    const passkey = new TestPasskey();
    await register(passkey);
    const registration = await startRegistration();
    const response = passkey.signIn(
      { challenge: registration.options.challenge, rpId: registration.options.rp.id },
      { origin },
    );
    expect(
      await completePasskeyLogin(deps(), {
        origin,
        challengeToken: registration.challengeToken,
        response,
        returnTo: undefined,
      }),
    ).toEqual({ kind: "invalid" });
  });

  test("refuses the same answer a second time", async () => {
    const passkey = new TestPasskey();
    await register(passkey);
    const { options, challengeToken } = await startPasskeyLogin(deps(), { origin });
    const input = {
      origin,
      challengeToken,
      response: passkey.signIn(options, { origin }),
      returnTo: undefined,
    };
    expect(await completePasskeyLogin(deps({ now: later(5) }), input)).toMatchObject({ kind: "ok" });
    expect(await completePasskeyLogin(deps({ now: later(6) }), input)).toEqual({ kind: "invalid" });
  });

  test("refuses a security key whose use count went backwards, as a copy's would", async () => {
    const passkey = new TestPasskey(true);
    await register(passkey);
    expect(await signIn(passkey)).toMatchObject({ kind: "ok" });
    passkey.counter = 0;
    expect(await signIn(passkey, { now: later(60) })).toEqual({ kind: "invalid" });
  });
});

describe("a passkey that no longer works", () => {
  test("changing GOSHO_KEY voids every passkey added under the old key", async () => {
    const passkey = new TestPasskey();
    await register(passkey);
    const changed = { passkeySecret: "secret-of-the-new-key" };
    expect(await signIn(passkey, changed)).toEqual({ kind: "unknown-passkey" });
    expect(await list(changed)).toMatchObject([{ problem: "old-key" }]);
  });

  test("a passkey made at another address is listed as such", async () => {
    await register(new TestPasskey(), "https://old.example");
    expect(await list()).toMatchObject([{ problem: "other-address", rpId: "old.example" }]);
    const { options } = await startRegistration();
    expect(options.excludeCredentials).toEqual([]);
  });
});

test("another member's passkeys are neither listed nor removed", async () => {
  const passkey = new TestPasskey();
  await register(passkey);
  const id = passkey.id.toString("base64url");
  await removePasskey(database.client, "someone-else", id);
  expect(await loadPasskeys(deps(), { memberId: "someone-else", origin })).toEqual([]);
  expect(await list()).toHaveLength(1);
});
