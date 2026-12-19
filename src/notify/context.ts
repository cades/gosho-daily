import { signAction } from "~/actions/links";
import { describeBadge } from "~/badges/criteria";
import { loadBadgeFacts } from "~/badges/facts";
import { readingHref } from "~/content/labels";
import { paragraphTexts, readingMinutes } from "~/practice/minutes";
import { telegramEntryHref } from "~/telegram/entry";

import type { NotificationEvent, PrismaClient } from "~/gosho-db";
import { badgeCriteriaSchema } from "~/gosho-db/badges";

import type {
  BadgeMessage,
  EmailLinks,
  MessageContext,
  MessageLinks,
  NotificationPayload,
  ReadingMessage,
} from "./types";

export type MessageContextDeps = {
  appOrigin: string;
  actionSecret: string;
  now: Date;
};

function readingLinks(appOrigin: string, readingId: string): MessageLinks {
  const read = readingHref(readingId);
  return {
    read: `${appOrigin}${read}`,
    readInTelegram: `${appOrigin}${telegramEntryHref(read)}`,
  };
}

async function emailLinksFor(
  memberId: string,
  { appOrigin, actionSecret, now }: MessageContextDeps,
): Promise<EmailLinks> {
  const token = await signAction(
    { memberId, action: "stop-email" },
    actionSecret,
    now,
  );
  const stopEmail = `${appOrigin}/a/${token}`;
  return {
    settings: `${appOrigin}/settings/notifications`,
    stopEmail,
    stopEmailOneClick: `${stopEmail}/one-click`,
  };
}

async function routeChangeOf(
  client: PrismaClient,
  fromRouteId: string | null,
  toRouteId: string | null,
): Promise<ReadingMessage["routeChange"]> {
  if (!fromRouteId || !toRouteId) return null;
  const routes = await client.route.findMany({
    where: { id: { in: [fromRouteId, toRouteId] } },
    select: { id: true, title: true },
  });
  const from = routes.find((route) => route.id === fromRouteId);
  const to = routes.find((route) => route.id === toRouteId);
  return from && to ? { from: from.title, to: to.title } : null;
}

async function badgeMessage(
  client: PrismaClient,
  memberId: string,
  badgeIds: string[],
  deps: MessageContextDeps,
): Promise<BadgeMessage> {
  const [definitions, facts] = await Promise.all([
    client.badgeDefinition.findMany({
      where: { id: { in: badgeIds } },
      orderBy: [{ position: "asc" }, { id: "asc" }],
    }),
    loadBadgeFacts(client, memberId),
  ]);
  const badges = definitions.flatMap((definition) => {
    const parsed = badgeCriteriaSchema.safeParse(definition.criteria);
    if (!parsed.success) return [];
    const badge = { ...definition, criteria: parsed.data };
    return [{ title: badge.title, description: describeBadge(badge, facts) }];
  });
  return {
    kind: "BADGE",
    badges,
    links: {
      badges: `${deps.appOrigin}/badges`,
      badgesInTelegram: `${deps.appOrigin}${telegramEntryHref("/badges")}`,
    },
    emailLinks: await emailLinksFor(memberId, deps),
  };
}

export async function buildMessageContext(
  client: PrismaClient,
  event: NotificationEvent,
  deps: MessageContextDeps,
): Promise<MessageContext> {
  const payload = event.payload as NotificationPayload;
  if (payload.kind === "BADGE")
    return badgeMessage(client, event.memberId, payload.badgeIds, deps);
  const delivery = await client.delivery.findUniqueOrThrow({
    where: { id: payload.deliveryId },
    include: { reading: { include: { gosho: true } } },
  });
  const { reading } = delivery;
  const { gosho } = reading;

  const [total, minutes, emailLinks] = await Promise.all([
    client.reading.count({ where: { goshoId: gosho.id, retiredAt: null } }),
    paragraphTexts(client, delivery.paragraphIds).then((paragraphs) =>
      readingMinutes({
        seq: reading.seq,
        figureChars: reading.figureChars,
        gosho,
        paragraphs,
      }),
    ),
    emailLinksFor(event.memberId, deps),
  ]);

  const base = {
    gosho: {
      title: gosho.title,
      recipient: gosho.recipient,
      writtenText: gosho.writtenText,
      age: gosho.age,
    },
    reading: { seq: reading.seq, total, minutes },
    links: readingLinks(deps.appOrigin, reading.id),
    emailLinks,
  };
  if (payload.kind === "REMINDER")
    return {
      kind: "REMINDER",
      reminderNumber: payload.reminderNumber,
      ...base,
      routeChange: null,
    };
  return {
    kind: "NEW_READING",
    ...base,
    routeChange: await routeChangeOf(
      client,
      payload.routeChangedFrom,
      delivery.routeId,
    ),
  };
}
