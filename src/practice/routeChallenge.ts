import { loadPickHistory } from "~/schedule/deliver";
import { finishEstimate } from "~/schedule/estimate";
import { pickNextReading } from "~/schedule/pickNext";
import { toRouteChoices } from "~/subscription/routeChoices";

import type { PrismaClient, Subscriber } from "~/gosho-db";
import { type Book, loadBook } from "~/gosho-db/wholeTables";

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

export function routeChallengeOf(
  { routes, readingById }: Book,
  { currentRouteId, intervalDays }: Pick<Subscriber, "currentRouteId" | "intervalDays">,
  done: ReadonlySet<string>,
  { hasOpenReading }: { hasOpenReading: boolean },
): RouteChallenge | null {
  const choices = toRouteChoices(
    routes.filter(({ retired }) => !retired),
    done,
  );
  const route = choices.find(({ id }) => id === currentRouteId);
  if (!route) return null;

  const progress = {
    routeId: route.id,
    title: route.title,
    done: route.done,
    total: route.total,
  };
  const pick = pickNextReading({ routes, currentRouteId, done });

  if (route.done >= route.total) {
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

  return {
    ...progress,
    estimate: finishEstimate(route.total - route.done, intervalDays),
    nextTitle:
      !hasOpenReading && pick?.routeId === route.id
        ? readingById.get(pick.readingId)!.title
        : null,
    nextRoute: null,
  };
}

export async function loadRouteChallenge(
  client: PrismaClient,
  memberId: string,
  open: { hasOpenReading: boolean },
): Promise<RouteChallenge | null> {
  const [subscriber, book, { done }] = await Promise.all([
    client.subscriber.findUniqueOrThrow({
      where: { memberId },
      select: { currentRouteId: true, intervalDays: true },
    }),
    loadBook(client),
    loadPickHistory(client, memberId),
  ]);
  return routeChallengeOf(book, subscriber, done, open);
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
