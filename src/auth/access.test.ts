import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { beforeAll, describe, expect, test, vi } from "vitest";

import {
  accessTokenOf,
  checkAccessToken,
  normalizeTeamDomain,
  parseAccessSettings,
  type AccessConfig,
} from "./access";
import { completeAccessLogin } from "./accessLogin";
import { readSession } from "./session";

const now = new Date("2026-12-19T11:00:00Z");
const config: AccessConfig = {
  teamDomain: "https://myteam.cloudflareaccess.com",
  audience: "aud-tag-123",
  ownerEmail: "owner@example.com",
};

let privateKey: CryptoKey;
let otherKey: CryptoKey;
let keys: ReturnType<typeof createLocalJWKSet>;

beforeAll(async () => {
  const pair = await generateKeyPair("RS256");
  privateKey = pair.privateKey;
  otherKey = (await generateKeyPair("RS256")).privateKey;
  keys = createLocalJWKSet({
    keys: [{ ...(await exportJWK(pair.publicKey)), kid: "k1", alg: "RS256" }],
  });
});

function token(
  claims: { email?: string; aud?: string; iss?: string; exp?: number } = {},
  key = privateKey,
) {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({ email: claims.email ?? "Owner@Example.com" })
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuer(claims.iss ?? config.teamDomain)
    .setAudience(claims.aud ?? config.audience)
    .setIssuedAt(issuedAt)
    .setExpirationTime(claims.exp ?? issuedAt + 3600)
    .sign(key);
}

describe("Cloudflare Access settings", () => {
  test("all three settings turn Access on", () => {
    expect(
      parseAccessSettings({
        ACCESS_TEAM_DOMAIN: "myteam",
        ACCESS_AUD: " aud-tag-123 ",
        OWNER_EMAIL: "Owner@Example.com",
      }),
    ).toEqual({ access: config, accessProblem: null });
  });

  test("none of them leaves Access off", () => {
    expect(parseAccessSettings({})).toEqual({ access: null, accessProblem: null });
  });

  test("some of them is a problem, not half-on", () => {
    expect(parseAccessSettings({ ACCESS_AUD: "x" })).toEqual({
      access: null,
      accessProblem: "incomplete",
    });
  });

  test.each([
    ["myteam", "https://myteam.cloudflareaccess.com"],
    ["myteam.cloudflareaccess.com", "https://myteam.cloudflareaccess.com"],
    ["https://MyTeam.cloudflareaccess.com/", "https://myteam.cloudflareaccess.com"],
    ["not a domain", null],
  ])("team domain %s", (input, expected) => {
    expect(normalizeTeamDomain(input)).toBe(expected);
  });
});

describe("checkAccessToken", () => {
  test("the owner's email passes, whatever its case", async () => {
    expect(await checkAccessToken(await token(), config, { keys, now })).toBe("owner");
  });

  test("someone else's email is refused", async () => {
    expect(
      await checkAccessToken(await token({ email: "someone@example.com" }), config, { keys, now }),
    ).toBe("not-owner");
  });

  test.each([
    ["another application's audience", { aud: "other-aud" }],
    ["another team", { iss: "https://other.cloudflareaccess.com" }],
    ["an expired token", { exp: Math.floor(now.getTime() / 1000) - 60 }],
  ])("%s is invalid", async (_name, claims) => {
    expect(await checkAccessToken(await token(claims), config, { keys, now })).toBe("invalid");
  });

  test("a token signed by another key is invalid", async () => {
    expect(await checkAccessToken(await token({}, otherKey), config, { keys, now })).toBe(
      "invalid",
    );
  });

  test("no token is invalid", async () => {
    expect(await checkAccessToken(null, config, { keys, now })).toBe("invalid");
  });
});

describe("accessTokenOf", () => {
  test("reads the header Access adds", () => {
    const request = new Request("https://x.test/", {
      headers: { "cf-access-jwt-assertion": "abc" },
    });
    expect(accessTokenOf(request)).toBe("abc");
  });

  test("falls back to the CF_Authorization cookie", () => {
    const request = new Request("https://x.test/", {
      headers: { cookie: "a=1; CF_Authorization=def; b=2" },
    });
    expect(accessTokenOf(request)).toBe("def");
  });
});

describe("completeAccessLogin", () => {
  const secret = "s".repeat(64);

  function deps(access: AccessConfig | null) {
    const upsert = vi.fn().mockResolvedValue({});
    return {
      upsert,
      deps: { client: { subscriber: { upsert } } as never, access, sessionSecret: secret, now, keys },
    };
  }

  test("the owner gets a session and the login is recorded", async () => {
    const { deps: d, upsert } = deps(config);
    const outcome = await completeAccessLogin(d, { token: await token(), returnTo: "/settings" });
    expect(outcome.kind).toBe("ok");
    if (outcome.kind !== "ok") return;
    expect(outcome.redirectTo).toBe("/settings");
    expect(await readSession(outcome.sessionToken, secret, now)).toEqual({ memberId: "owner" });
    expect(upsert).toHaveBeenCalledOnce();
  });

  test("anyone else gets no session", async () => {
    const { deps: d, upsert } = deps(config);
    const outcome = await completeAccessLogin(d, {
      token: await token({ email: "someone@example.com" }),
      returnTo: undefined,
    });
    expect(outcome).toEqual({ kind: "access-not-owner" });
    expect(upsert).not.toHaveBeenCalled();
  });

  test("without Access settings it refuses", async () => {
    const { deps: d } = deps(null);
    expect(await completeAccessLogin(d, { token: await token(), returnTo: undefined })).toEqual({
      kind: "access-off",
    });
  });

  test("an unsafe return address goes home", async () => {
    const { deps: d } = deps(config);
    const outcome = await completeAccessLogin(d, {
      token: await token(),
      returnTo: "https://evil.example/",
    });
    expect(outcome.kind === "ok" && outcome.redirectTo).toBe("/");
  });
});
