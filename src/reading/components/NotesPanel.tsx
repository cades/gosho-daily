"use client";

import { useState, useTransition } from "react";
import { formatTaipeiDateTime } from "~/content/taipeiDate";
import type { AwardedBadge } from "~/progress/complete";
import {
  createNoteAction,
  deleteNoteAction,
  updateNoteAction,
} from "~/reading/actions";
import type { NoteActionResult } from "~/reading/actions";
import type { NoteView } from "~/reading/load";

import { BadgeDialog } from "./BadgeDialog";
import { useReading } from "./ReadingContext";

const buttonClass =
  "rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-60";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground disabled:opacity-60";

function useNoteAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (
    action: () => Promise<NoteActionResult>,
    onSuccess?: (newBadges: AwardedBadge[]) => void,
  ) =>
    startTransition(async () => {
      setError(null);
      try {
        const result = await action();
        if (result.ok) onSuccess?.(result.newBadges);
        else setError(result.error);
      } catch {
        setError("暫時無法儲存，請稍後再試。");
      }
    });
  return { pending, error, run };
}

function NoteEditor({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  pending,
  error,
}: {
  initial: string;
  submitLabel: string;
  onSubmit(body: string): void;
  onCancel?: () => void;
  pending: boolean;
  error: string | null;
}) {
  const [body, setBody] = useState(initial);
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(body);
      }}
    >
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={3}
        aria-label="筆記內容"
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-base leading-relaxed text-foreground"
      />
      {error && (
        <p role="alert" className="text-sm text-warning">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending || body.trim().length === 0}
          className={primaryButtonClass}
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={buttonClass}>
            取消
          </button>
        )}
      </div>
    </form>
  );
}

function NoteItem({ note }: { note: NoteView }) {
  const { readingId } = useReading();
  const [mode, setMode] = useState<"view" | "edit" | "confirmDelete">("view");
  const { pending, error, run } = useNoteAction();

  if (mode === "edit")
    return (
      <li className="rounded-lg border border-border bg-card p-3">
        <NoteEditor
          initial={note.body}
          submitLabel="儲存"
          pending={pending}
          error={error}
          onCancel={() => setMode("view")}
          onSubmit={(body) =>
            run(
              () => updateNoteAction({ readingId, noteId: note.id, body }),
              () => setMode("view"),
            )
          }
        />
      </li>
    );

  return (
    <li className="rounded-lg border border-border bg-card p-3">
      <p className="whitespace-pre-wrap text-base leading-relaxed">
        {note.body}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        {formatTaipeiDateTime(note.createdAt)}
        {note.updatedAt.getTime() !== note.createdAt.getTime() &&
          `，修改於 ${formatTaipeiDateTime(note.updatedAt)}`}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-warning">
          {error}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        {mode === "confirmDelete" ? (
          <>
            <button
              type="button"
              disabled={pending}
              className={primaryButtonClass}
              onClick={() =>
                run(() => deleteNoteAction({ readingId, noteId: note.id }))
              }
            >
              確定刪除
            </button>
            <button
              type="button"
              className={buttonClass}
              onClick={() => setMode("view")}
            >
              取消
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={buttonClass}
              onClick={() => setMode("edit")}
            >
              編輯
            </button>
            <button
              type="button"
              className={buttonClass}
              onClick={() => setMode("confirmDelete")}
            >
              刪除
            </button>
          </>
        )}
      </div>
    </li>
  );
}

function NewNote({
  paragraphId,
  label,
}: {
  paragraphId: string | null;
  label: string;
}) {
  const { readingId } = useReading();
  const [open, setOpen] = useState(paragraphId === null);
  const [editorKey, setEditorKey] = useState(0);
  const { pending, error, run } = useNoteAction();
  const [newBadges, setNewBadges] = useState<AwardedBadge[]>([]);

  const dialog = newBadges.length > 0 && (
    <BadgeDialog badges={newBadges} onClose={() => setNewBadges([])} />
  );

  if (!open)
    return (
      <>
        <button
          type="button"
          className={buttonClass}
          onClick={() => setOpen(true)}
        >
          {label}
        </button>
        {dialog}
      </>
    );

  return (
    <>
      <NoteEditor
        key={editorKey}
        initial=""
        submitLabel="新增筆記"
        pending={pending}
        error={error}
        onCancel={paragraphId === null ? undefined : () => setOpen(false)}
        onSubmit={(body) =>
          run(
            () => createNoteAction({ readingId, paragraphId, body }),
            (badges) => {
              setEditorKey((key) => key + 1);
              setOpen(paragraphId === null);
              setNewBadges(badges);
            },
          )
        }
      />
      {dialog}
    </>
  );
}

function NoteList({ notes }: { notes: NoteView[] }) {
  if (notes.length === 0) return null;
  return (
    <ul className="space-y-3">
      {notes.map((note) => (
        <NoteItem key={note.id} note={note} />
      ))}
    </ul>
  );
}

export function NotesPanel() {
  const { notes } = useReading();
  const readingLevel = notes.filter((note) => note.paragraphId === null);
  return (
    <section id="notes" aria-labelledby="notes-heading" className="mt-12">
      <h2 id="notes-heading" className="font-serif text-lg font-bold">
        我的筆記
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">只有你看得到。</p>
      <div className="mt-4 space-y-3">
        <NoteList notes={readingLevel} />
        <NewNote paragraphId={null} label="寫筆記" />
      </div>
    </section>
  );
}

export function ParagraphNotes({ paragraphId }: { paragraphId: string }) {
  const { notes } = useReading();
  const own = notes.filter((note) => note.paragraphId === paragraphId);
  return (
    <div className="mt-4 space-y-3">
      <NoteList notes={own} />
      <NewNote paragraphId={paragraphId} label="在這段寫筆記" />
    </div>
  );
}
