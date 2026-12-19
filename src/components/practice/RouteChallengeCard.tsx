import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { RouteChallenge } from "~/practice/routeChallenge";

import { RouteContentsButton } from "~/components/challenge/RouteContentsPanel";

import { NextRouteSuggestion } from "./NextRouteSuggestion";

export function RouteChallengeCard({
  challenge,
}: {
  challenge: RouteChallenge;
}) {
  const { routeId, title, done, total, estimate, nextTitle, nextRoute } =
    challenge;
  const finished = done >= total;
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm text-muted-foreground">我正在挑戰</h2>
        {!nextRoute && (
          <Link
            href="/settings/challenge"
            className="shrink-0 text-sm text-muted-foreground hover:text-foreground"
          >
            換路線 ›
          </Link>
        )}
      </div>
      <RouteContentsButton
        route={{ id: routeId, title }}
        className="mt-2 flex max-w-full items-center gap-1 text-left font-serif text-xl font-bold text-foreground hover:text-accent"
      >
        <span className="min-w-0 break-words">{title}</span>
        <span className="sr-only">，看篇目</span>
        <ChevronRight
          aria-hidden
          className="size-5 shrink-0 text-muted-foreground"
        />
      </RouteContentsButton>
      <div
        aria-hidden="true"
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-ring-xue/20"
      >
        <div
          className="h-full rounded-full bg-ring-xue"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm text-muted-foreground">
        <span className="text-foreground">
          {done}／{total} 段
        </span>
        <span>{estimate ? `照這個步調${estimate}走完` : "走完了"}</span>
      </div>
      {nextTitle && (
        <p className="mt-2 break-words text-sm text-muted-foreground">
          下一段：{nextTitle}
        </p>
      )}
      {finished && (
        <div className="mt-4 border-t border-border pt-4">
          <NextRouteSuggestion finished={{ title, next: nextRoute }} />
        </div>
      )}
    </section>
  );
}
