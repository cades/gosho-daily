"use client";

import { useId, useState } from "react";
import { saveGoalAction } from "~/app/(app)/practiceActions";
import { BadgeDialog } from "~/reading/components/BadgeDialog";

import { PracticeMessage } from "./PracticeMessage";
import { RingGlyph } from "./RingGlyph";
import { usePracticeAction } from "./usePracticeAction";

const isBlank = (text: string) => text.trim() === "";

export function GoalRow({
  day,
  goal,
  autoFocus,
}: {
  day: string;
  goal: string | null;
  autoFocus: boolean;
}) {
  const labelId = useId();
  const [shownDay, setShownDay] = useState(day);
  const [draft, setDraft] = useState(goal ?? "");
  const [editing, setEditing] = useState(goal === null || autoFocus);
  const [focusEditor, setFocusEditor] = useState(autoFocus);
  const { pending, message, run, newBadges, clearNewBadges } =
    usePracticeAction();

  if (day !== shownDay) {
    setShownDay(day);
    setDraft(goal ?? "");
    setEditing(goal === null);
    setFocusEditor(false);
  }

  const save = () => {
    if (pending) return;
    const text = draft;
    if (text === (goal ?? "")) {
      if (!isBlank(text)) setEditing(false);
      return;
    }
    const formData = new FormData();
    formData.set("day", day);
    formData.set("goal", text);
    run(
      () => saveGoalAction(formData),
      () => setEditing(isBlank(text)),
    );
  };

  const startEditing = () => {
    setDraft(goal ?? "");
    setFocusEditor(true);
    setEditing(true);
  };

  return (
    <div className="py-4">
      <h2 className="flex items-center gap-3">
        <RingGlyph ring="xing" />
        <span id={labelId} className="text-foreground">
          今天想挑戰什麼？
        </span>
      </h2>
      {editing || goal === null ? (
        <form
          className="mt-3 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={save}
            readOnly={pending}
            rows={3}
            autoFocus={focusEditor}
            aria-labelledby={labelId}
            placeholder="寫下今天想挑戰的事"
            className="block w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={pending}
              className="rounded-full border border-border px-4 py-1.5 text-sm text-foreground hover:bg-muted disabled:opacity-60"
            >
              儲存
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={startEditing}
          className="mt-3 block w-full whitespace-pre-wrap break-words text-left leading-relaxed text-foreground"
        >
          {goal}
          <span className="sr-only">（點一下修改）</span>
        </button>
      )}
      <PracticeMessage message={message} />
      {newBadges.length > 0 && (
        <BadgeDialog badges={newBadges} onClose={clearNewBadges} />
      )}
    </div>
  );
}
