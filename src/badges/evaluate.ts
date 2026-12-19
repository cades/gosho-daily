import { randomUUID } from "node:crypto";
import type { NotificationPayload } from "~/notify/types";
import type { AwardedBadge } from "~/progress/complete";

import { type PrismaClient, createOrSkip } from "~/gosho-db";
import { badgeCriteriaSchema } from "~/gosho-db/badges";

import {
  achievement,
  criterionProgress,
  describeBadge,
  isFresh,
} from "./criteria";
import { stampFace } from "./faces";
import { loadBadgeFacts } from "./facts";
import type { BadgeContent } from "./facts";

type BadgeClient = Pick<
  PrismaClient,
  | "badgeAward"
  | "badgeDefinition"
  | "completion"
  | "dailyPractice"
  | "gosho"
  | "note"
  | "notificationEvent"
  | "reading"
  | "route"
  | "routeItem"
>;

export type AwardResult = {
  newBadges: AwardedBadge[];
  backfilledIds: string[];
  badgeEventId: string | null;
};

export async function awardBadges(
  client: BadgeClient,
  memberId: string,
  actionAt: Date,
  {
    backfill = false,
    content,
  }: { backfill?: boolean; content?: BadgeContent } = {},
): Promise<AwardResult> {
  const [definitions, held] = await Promise.all([
    client.badgeDefinition.findMany({
      where: { retiredAt: null },
      orderBy: { position: "asc" },
    }),
    client.badgeAward.findMany({
      where: { memberId },
      select: { badgeId: true },
    }),
  ]);
  const heldIds = new Set(held.map((award) => award.badgeId));
  const pending = definitions.filter(
    (definition) => !heldIds.has(definition.id),
  );
  const result: AwardResult = {
    newBadges: [],
    backfilledIds: [],
    badgeEventId: null,
  };
  if (pending.length === 0) return result;

  const facts = await loadBadgeFacts(client, memberId, content);
  for (const definition of pending) {
    const parsed = badgeCriteriaSchema.safeParse(definition.criteria);
    if (!parsed.success) {
      console.warn(`Skipping badge "${definition.id}": unparseable criteria`);
      continue;
    }
    const badge = { ...definition, criteria: parsed.data };
    const earned = achievement(badge.criteria, facts);
    if (earned === null) continue;
    const fresh = !backfill && isFresh(earned, actionAt);
    const award = fresh
      ? { awardedAt: actionAt }
      : { awardedAt: earned.at, announcedAt: actionAt, backfilled: true };
    const created = await createOrSkip(() =>
      client.badgeAward.create({
        data: { memberId, badgeId: badge.id, ...award },
        select: { badgeId: true },
      }),
    );
    if (!created) continue;
    if (fresh)
      result.newBadges.push({
        id: badge.id,
        title: badge.title,
        description: describeBadge(badge, facts),
        awardedAt: actionAt,
        face: stampFace(badge, criterionProgress(badge.criteria, facts).target),
      });
    else result.backfilledIds.push(badge.id);
  }
  result.badgeEventId = await queueBadgeEvent(
    client,
    memberId,
    result.newBadges.map((badge) => badge.id),
    actionAt,
  );
  return result;
}

async function queueBadgeEvent(
  client: BadgeClient,
  memberId: string,
  badgeIds: string[],
  actionAt: Date,
): Promise<string | null> {
  if (badgeIds.length === 0) return null;
  const id = randomUUID();
  const payload: NotificationPayload = { kind: "BADGE", badgeIds };
  const created = await createOrSkip(() =>
    client.notificationEvent.create({
      data: {
        id,
        memberId,
        type: "BADGE",
        dedupeKey: `badge:${memberId}:${badgeIds.join(",")}`,
        payload,
        createdAt: actionAt,
      },
      select: { id: true },
    }),
  );
  return created ? id : null;
}
