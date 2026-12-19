"use client";

import Link from "next/link";
import { readOneMoreAction } from "~/actions/readMoreAction";
import {
  cheerLine,
  missingRingPrompt,
  ringFill,
  xueBadge,
} from "~/practice/rings";
import type { DayRings } from "~/practice/rings";
import type { FinishedRoute } from "~/practice/routeChallenge";

import { NextRouteSuggestion } from "~/components/practice/NextRouteSuggestion";
import { PracticeRings } from "~/components/practice/PracticeRings";
import { primaryButtonClass, secondaryButtonClass } from "~/components/styles";

export function CompletionMoment({
  rings,
  routeFinished,
}: {
  rings: DayRings;
  routeFinished: FinishedRoute | null;
}) {
  const missingXin = !rings.xin;
  const missingXing = !rings.xing;
  const anyMissing = missingXin || missingXing;
  const offerReadMore = routeFinished === null;

  return (
    <section
      aria-labelledby="completion-heading"
      className="flex flex-col items-center gap-4 text-center"
    >
      <PracticeRings
        fill={ringFill(rings)}
        xueBadge={xueBadge(rings.xueCount)}
        size={120}
      />
      <h2 id="completion-heading" className="font-serif text-xl font-bold">
        讀完了
      </h2>
      {routeFinished && (
        <NextRouteSuggestion finished={routeFinished} align="center" />
      )}
      <p className="text-sm text-muted-foreground">
        {cheerLine(rings) ?? missingRingPrompt(rings)}
      </p>
      {(anyMissing || offerReadMore) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {missingXin && (
            <Link href="/" className={primaryButtonClass}>
              替勤行打勾
            </Link>
          )}
          {missingXing && (
            <Link href="/?focus=goal" className={primaryButtonClass}>
              寫今天的挑戰
            </Link>
          )}
          {offerReadMore && (
            <form action={readOneMoreAction}>
              <button
                type="submit"
                className={
                  anyMissing ? secondaryButtonClass : primaryButtonClass
                }
              >
                再讀一段
              </button>
            </form>
          )}
        </div>
      )}
      <a
        href="#notes"
        className="text-sm text-accent underline underline-offset-2"
      >
        寫一點這篇的筆記
      </a>
    </section>
  );
}
