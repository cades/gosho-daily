"use client";

import { Check } from "lucide-react";
import { useOptimistic } from "react";
import { toggleGongyoAction } from "~/app/(app)/practiceActions";
import { BadgeDialog } from "~/reading/components/BadgeDialog";

import { PracticeMessage } from "./PracticeMessage";
import { RingGlyph } from "./RingGlyph";
import { usePracticeAction } from "./usePracticeAction";

export function GongyoRow({ day, done }: { day: string; done: boolean }) {
  const [shownDone, setShownDone] = useOptimistic(done);
  const { pending, message, run, newBadges, clearNewBadges } =
    usePracticeAction();

  const toggle = () => {
    const next = !shownDone;
    const formData = new FormData();
    formData.set("day", day);
    formData.set("done", String(next));
    run(() => {
      setShownDone(next);
      return toggleGongyoAction(formData);
    });
  };

  return (
    <div className="py-4">
      <button
        type="button"
        aria-pressed={shownDone}
        disabled={pending}
        onClick={toggle}
        className="flex w-full items-center gap-3 text-left"
      >
        <RingGlyph ring="xin" />
        <span className="min-w-0 flex-1 text-foreground">早晨的勤行</span>
        <span
          aria-hidden="true"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ring-xin ${shownDone ? "bg-ring-xin text-on-ring" : "bg-card"}`}
        >
          {shownDone && <Check size={20} strokeWidth={3} />}
        </span>
      </button>
      <PracticeMessage message={message} />
      {newBadges.length > 0 && (
        <BadgeDialog badges={newBadges} onClose={clearNewBadges} />
      )}
    </div>
  );
}
