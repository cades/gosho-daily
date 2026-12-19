import { loadPickHistory, loadRoutesForPick } from "~/schedule/deliver";
import { finishEstimate } from "~/schedule/estimate";
import { pickNextReading } from "~/schedule/pickNext";
import { loadRouteChoices } from "~/subscription/loadRouteChoices";

import type { PrismaClient } from "~/gosho-db";

export type SuggestedRoute = { routeId: string; title: string };

export type RouteChallenge = {
  routeId: string;
  title: string;
  done: number;
  total: number;
  estimate: string | null;
  nextTitle: string | null;
  nextRoute: SuggestedRoute | null;
};

export type FinishedRoute = { title: string; next: SuggestedRoute | null };

async function pickAfter(
  client: PrismaClient,
  memberId: string,
  routeId: string,
) {
  const [routes, history] = await Promise.all([
    loadRoutesForPick(client),
    loadPickHistory(client, memberId),
  ]);
  return pickNextReading({ routes, currentRouteId: routeId, ...history });
}

async function readingTitle(
  client: PrismaClient,
  readingId: string,
): Promise<string> {
  const reading = await client.reading.findUniqueOrThrow({
    where: { id: readingId },
    select: { title: true, gosho: { select: { title: true } } },
  });
  return reading.title ?? reading.gosho.title;
}

export async function loadRouteChallenge(
  client: PrismaClient,
  memberId: string,
  { hasOpenReading }: { hasOpenReading: boolean },
): Promise<RouteChallenge | null> {
  const { currentRouteId, intervalDays } =
    await client.subscriber.findUniqueOrThrow({
      where: { memberId },
      select: { currentRouteId: true, intervalDays: true },
    });
  if (!currentRouteId) return null;

  const choices = await loadRouteChoices(client, memberId);
  const route = choices.find(({ id }) => id === currentRouteId);
  if (!route) return null;

  const progress = {
    routeId: route.id,
    title: route.title,
    done: route.done,
    total: route.total,
  };

  if (route.done >= route.total) {
    const pick = await pickAfter(client, memberId, route.id);
    const next =
      pick && pick.routeId !== route.id
        ? choices.find(({ id }) => id === pick.routeId)
        : undefined;
    return {
      ...progress,
      estimate: null,
      nextTitle: null,
      nextRoute: next ? { routeId: next.id, title: next.title } : null,
    };
  }

  const pick = hasOpenReading
    ? null
    : await pickAfter(client, memberId, route.id);
  return {
    ...progress,
    estimate: finishEstimate(route.total - route.done, intervalDays),
    nextTitle:
      pick && pick.routeId === route.id
        ? await readingTitle(client, pick.readingId)
        : null,
    nextRoute: null,
  };
}

export async function routeFinishedBy(
  client: PrismaClient,
  memberId: string,
  readingId: string,
): Promise<FinishedRoute | null> {
  const { currentRouteId } = await client.subscriber.findUniqueOrThrow({
    where: { memberId },
    select: { currentRouteId: true },
  });
  if (!currentRouteId) return null;
  const onCurrentRoute = await client.routeItem.findFirst({
    where: { routeId: currentRouteId, readingId },
    select: { routeId: true },
  });
  if (!onCurrentRoute) return null;

  const challenge = await loadRouteChallenge(client, memberId, {
    hasOpenReading: true,
  });
  if (!challenge || challenge.done < challenge.total) return null;
  return { title: challenge.title, next: challenge.nextRoute };
}
