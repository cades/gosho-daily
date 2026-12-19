"use client";

import { useEffect, useRef } from "react";
import type { MouseEvent, ReactNode } from "react";

const LEAVING_FOR_PARAGRAPH = "leaving-for-paragraph";

function linkedParagraph(event: MouseEvent): HTMLElement | null {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return null;
  const link =
    event.target instanceof Element && event.target.closest('a[href^="#"]');
  const id = link && link.getAttribute("href")?.slice(1);
  return id ? document.getElementById(decodeURIComponent(id)) : null;
}

function closeEveryDialog() {
  for (const dialog of document.querySelectorAll<HTMLDialogElement>(
    "dialog[open]",
  ))
    dialog.close(LEAVING_FOR_PARAGRAPH);
}

export function PanelDialog({
  open,
  onClose,
  labelledBy,
  title,
  closeLabel = "關閉",
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  title?: ReactNode;
  closeLabel?: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusTo.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.returnValue = "";
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onClose={() => {
        onClose();
        if (dialogRef.current?.returnValue !== LEAVING_FOR_PARAGRAPH)
          returnFocusTo.current?.focus({ preventScroll: true });
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
        const paragraph = linkedParagraph(event);
        if (!paragraph) return;
        closeEveryDialog();
        paragraph.focus({ preventScroll: true });
      }}
      className="mx-0 mb-0 mt-auto max-h-[80vh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-overlay motion-safe:animate-sheet-up md:m-auto md:max-w-lg md:rounded-2xl"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-card px-5 pb-1 pt-2">
        <div className="min-w-0 py-2.5">{title}</div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="-mr-2 min-h-11 shrink-0 rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {closeLabel}
        </button>
      </div>
      <div className="px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
    </dialog>
  );
}
