"use client";

import { useState, useTransition } from "react";
import { readOneMoreAction } from "~/actions/readMoreAction";
import type { AwardedBadge } from "~/progress/complete";
import { completeReadingAction } from "~/reading/actions";
import type { CompleteReadingResult } from "~/reading/actions";
import { completionStage } from "~/reading/completionStage";
import type { QuizQuestion } from "~/reading/quiz";

import { secondaryButtonClass } from "~/components/styles";

import { BadgeDialog } from "./BadgeDialog";
import { CompletionMoment } from "./CompletionMoment";
import { QuizSheet } from "./QuizSheet";

export function CompleteButton({
  readingId,
  completed,
}: {
  readingId: string;
  completed: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const [newBadges, setNewBadges] = useState<AwardedBadge[]>([]);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [moment, setMoment] = useState<Omit<
    CompleteReadingResult,
    "newBadges" | "question"
  > | null>(null);
  const stage = completionStage({
    completed: moment !== null,
    question,
    badgeCount: newBadges.length,
  });

  if (stage === "moment" && moment)
    return (
      <CompletionMoment
        rings={moment.rings}
        routeFinished={moment.routeFinished}
      />
    );

  if (stage === "quiz" || stage === "badges")
    return (
      <>
        <p className="text-sm text-muted-foreground" role="status">
          已讀完
        </p>
        {stage === "quiz" && question && (
          <QuizSheet question={question} onClose={() => setQuestion(null)} />
        )}
        {stage === "badges" && (
          <BadgeDialog badges={newBadges} onClose={() => setNewBadges([])} />
        )}
      </>
    );

  return completed ? (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-muted-foreground" role="status">
        已讀完
      </p>
      <form action={readOneMoreAction}>
        <button type="submit" className={secondaryButtonClass}>
          再讀一段
        </button>
      </form>
    </div>
  ) : (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            try {
              setFailed(false);
              const { newBadges, question, ...rest } =
                await completeReadingAction(readingId);
              setNewBadges(newBadges);
              setQuestion(question);
              setMoment(rest);
            } catch {
              setFailed(true);
            }
          })
        }
        className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-accent-foreground disabled:opacity-60"
      >
        讀完了
      </button>
      {failed && (
        <p role="alert" className="text-sm text-warning">
          暫時無法記錄，請稍後再試。
        </p>
      )}
    </div>
  );
}
