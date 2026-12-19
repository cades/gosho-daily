import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

/**
 * Cloudflare Access in front of the sign-in path. Access signs the visitor
 * in (an emailed one-time code, say) and passes a JWT to the Worker; the
 * app checks that JWT itself and lets in only the owner's email.
 */
export type AccessConfig = {
  /** https://<team>.cloudflareaccess.com, the issuer of Access tokens. */
  teamDomain: string;
  /** The Application Audience (AUD) tag of the Access application. */
  audience: string;
  ownerEmail: string;
};

export type AccessSettings = {
  access: AccessConfig | null;
  /** Some of the three settings are present, but not all. */
  accessProblem: "incomplete" | null;
};

/** Accepts "team", "team.cloudflareaccess.com" or the full https address. */
export function normalizeTeamDomain(value: string): string | null {
  const host = value
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(host)) return null;
  return `https://${host.includes(".") ? host : `${host}.cloudflareaccess.com`}`;
}

export function parseAccessSettings(raw: Record<string, string | undefined>): AccessSettings {
  const team = raw.ACCESS_TEAM_DOMAIN?.trim() ?? "";
  const audience = raw.ACCESS_AUD?.trim() ?? "";
  const ownerEmail = raw.OWNER_EMAIL?.trim().toLowerCase() ?? "";
  const given = [team, audience, ownerEmail].filter(Boolean).length;
  if (given === 0) return { access: null, accessProblem: null };
  const teamDomain = team ? normalizeTeamDomain(team) : null;
  if (given < 3 || !teamDomain || !ownerEmail.includes("@"))
    return { access: null, accessProblem: "incomplete" };
  return { access: { teamDomain, audience, ownerEmail }, accessProblem: null };
}

const keySets = new Map<string, JWTVerifyGetKey>();

/** The team's public keys, fetched once per isolate and refreshed by jose. */
function teamKeys(teamDomain: string): JWTVerifyGetKey {
  let keys = keySets.get(teamDomain);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`${teamDomain}/cdn-cgi/access/certs`));
    keySets.set(teamDomain, keys);
  }
  return keys;
}

/** The token Access adds to every request that passed through it. */
export function accessTokenOf(request: Request): string | null {
  const header = request.headers.get("cf-access-jwt-assertion");
  if (header) return header;
  const cookie = request.headers.get("cookie") ?? "";
  const match = /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(cookie);
  return match ? decodeURIComponent(match[1]) : null;
}

export type AccessCheck = "owner" | "not-owner" | "invalid";

export async function checkAccessToken(
  token: string | null,
  config: AccessConfig,
  options: { keys?: JWTVerifyGetKey; now?: Date } = {},
): Promise<AccessCheck> {
  if (!token) return "invalid";
  try {
    const { payload } = await jwtVerify(token, options.keys ?? teamKeys(config.teamDomain), {
      issuer: config.teamDomain,
      audience: config.audience,
      algorithms: ["RS256"],
      currentDate: options.now,
    });
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    return email && email === config.ownerEmail ? "owner" : "not-owner";
  } catch {
    return "invalid";
  }
}
