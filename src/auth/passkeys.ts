import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { createHmac } from "node:crypto";
import { z } from "zod";

import type { PrismaClient } from "~/gosho-db";

import { OWNER_ID } from "./owner";
import { readChallenge, signChallenge } from "./passkeyChallenge";
import { recordLogin } from "./recordLogin";
import { safeReturnTo } from "./returnTo";
import { secretEquals } from "./secretEquals";
import { signSession } from "./session";

/**
 * Passkeys: the owner adds one in Settings while signed in, then signs in
 * with Face ID, a fingerprint or the device's PIN instead of the key.
 */

const SITE_NAME = "御書每日研讀";

type PasskeyClient = Pick<PrismaClient, "passkey">;
type StoredPasskey = {
  id: string;
  memberId: string;
  publicKey: string;
  rpId: string;
  keyMac: string;
};

/** Why a stored passkey cannot sign in here, or null when it can. */
export type PasskeyProblem = "other-address" | "old-key" | null;

export type PasskeyListItem = {
  id: string;
  name: string;
  rpId: string;
  createdAt: Date;
  lastUsedAt: Date | null;
  problem: PasskeyProblem;
};

const rpIdOf = (origin: string) => new URL(origin).hostname;

/**
 * Ties a passkey to the GOSHO_KEY it was added under. Whoever learns the key
 * can add a passkey of their own, so changing the key has to void it too.
 */
function keyMacOf(passkey: Omit<StoredPasskey, "keyMac">, passkeySecret: string): string {
  const { memberId, rpId, id, publicKey } = passkey;
  return createHmac("sha256", passkeySecret)
    .update(JSON.stringify([memberId, rpId, id, publicKey]))
    .digest("hex");
}

function problemOf(passkey: StoredPasskey, origin: string, passkeySecret: string): PasskeyProblem {
  if (!secretEquals(passkey.keyMac, keyMacOf(passkey, passkeySecret))) return "old-key";
  return passkey.rpId === rpIdOf(origin) ? null : "other-address";
}

export async function loadPasskeys(
  deps: { client: PasskeyClient; passkeySecret: string },
  { memberId, origin }: { memberId: string; origin: string },
): Promise<PasskeyListItem[]> {
  const passkeys = await deps.client.passkey.findMany({
    where: { memberId },
    orderBy: { createdAt: "asc" },
  });
  return passkeys.map((passkey) => ({
    id: passkey.id,
    name: passkey.name,
    rpId: passkey.rpId,
    createdAt: passkey.createdAt,
    lastUsedAt: passkey.lastUsedAt,
    problem: problemOf(passkey, origin, deps.passkeySecret),
  }));
}

export async function removePasskey(
  client: PasskeyClient,
  memberId: string,
  id: string,
): Promise<void> {
  await client.passkey.deleteMany({ where: { id, memberId } });
}

export async function startPasskeyRegistration(
  deps: { client: PasskeyClient; passkeySecret: string; now: Date },
  { memberId, origin }: { memberId: string; origin: string },
): Promise<{ options: PublicKeyCredentialCreationOptionsJSON; challengeToken: string }> {
  const passkeys = await loadPasskeys(deps, { memberId, origin });
  const options = await generateRegistrationOptions({
    rpName: SITE_NAME,
    rpID: rpIdOf(origin),
    userName: SITE_NAME,
    userID: new TextEncoder().encode(memberId),
    excludeCredentials: passkeys.filter(({ problem }) => !problem).map(({ id }) => ({ id })),
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });
  return {
    options,
    challengeToken: await signChallenge(options.challenge, "register", deps.now, deps.passkeySecret),
  };
}

export async function finishPasskeyRegistration(
  deps: { client: PasskeyClient; passkeySecret: string; now: Date },
  input: {
    memberId: string;
    origin: string;
    challengeToken: string | undefined;
    response: unknown;
    name: string;
  },
): Promise<boolean> {
  const expected = await readChallenge(
    input.challengeToken,
    "register",
    deps.now,
    deps.passkeySecret,
  );
  if (!expected) return false;

  const rpId = rpIdOf(input.origin);
  const result = await verifyRegistrationResponse({
    // The library checks every field and throws on what it cannot read.
    response: input.response as RegistrationResponseJSON,
    expectedChallenge: expected.challenge,
    expectedOrigin: input.origin,
    expectedRPID: rpId,
    requireUserVerification: true,
  }).catch(() => null);
  if (!result?.verified) return false;

  const { credential } = result.registrationInfo;
  const passkey = {
    id: credential.id,
    memberId: input.memberId,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    rpId,
  };
  await deps.client.passkey.create({
    data: {
      ...passkey,
      keyMac: keyMacOf(passkey, deps.passkeySecret),
      counter: credential.counter,
      name: input.name,
      createdAt: deps.now,
    },
  });
  return true;
}

export async function startPasskeyLogin(
  deps: { passkeySecret: string; now: Date },
  { origin }: { origin: string },
): Promise<{ options: PublicKeyCredentialRequestOptionsJSON; challengeToken: string }> {
  // No list of passkeys: the device finds its own, and a visitor learns nothing.
  const options = await generateAuthenticationOptions({
    rpID: rpIdOf(origin),
    userVerification: "required",
  });
  return {
    options,
    challengeToken: await signChallenge(options.challenge, "sign-in", deps.now, deps.passkeySecret),
  };
}

export type PasskeyLoginOutcome =
  | { kind: "ok"; sessionToken: string; redirectTo: string }
  | { kind: "invalid" | "unknown-passkey" };

const credentialIdSchema = z.object({ id: z.string().min(1) });

export async function completePasskeyLogin(
  deps: {
    client: Pick<PrismaClient, "passkey" | "subscriber">;
    passkeySecret: string;
    sessionSecret: string;
    now: Date;
  },
  input: {
    origin: string;
    challengeToken: string | undefined;
    response: unknown;
    returnTo: string | undefined;
  },
): Promise<PasskeyLoginOutcome> {
  const expected = await readChallenge(
    input.challengeToken,
    "sign-in",
    deps.now,
    deps.passkeySecret,
  );
  const claimed = credentialIdSchema.safeParse(input.response);
  if (!expected || !claimed.success) return { kind: "invalid" };

  const passkey = await deps.client.passkey.findFirst({
    where: { id: claimed.data.id, memberId: OWNER_ID },
  });
  if (!passkey || problemOf(passkey, input.origin, deps.passkeySecret))
    return { kind: "unknown-passkey" };
  // Synced passkeys do not count their uses, so an answer sent a second time
  // is recognised by its challenge being older than the last sign-in.
  if (passkey.lastUsedAt && expected.issuedAt <= passkey.lastUsedAt) return { kind: "invalid" };

  const result = await verifyAuthenticationResponse({
    response: input.response as AuthenticationResponseJSON,
    expectedChallenge: expected.challenge,
    expectedOrigin: input.origin,
    expectedRPID: passkey.rpId,
    credential: {
      id: passkey.id,
      publicKey: new Uint8Array(Buffer.from(passkey.publicKey, "base64url")),
      counter: passkey.counter,
    },
    requireUserVerification: true,
  }).catch(() => null);
  if (!result?.verified) return { kind: "invalid" };

  await deps.client.passkey.update({
    where: { id: passkey.id },
    data: { counter: result.authenticationInfo.newCounter, lastUsedAt: deps.now },
  });
  await recordLogin(deps.client, passkey.memberId, deps.now);
  return {
    kind: "ok",
    sessionToken: await signSession(passkey.memberId, deps.now, deps.sessionSecret),
    redirectTo: safeReturnTo(input.returnTo),
  };
}
