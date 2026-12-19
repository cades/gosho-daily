"use client";

import { List } from "lucide-react";
import { useState } from "react";
import type { OutlineEntry } from "~/reading/load";

import { OutlineMap } from "./OutlineMap";
import { PanelDialog } from "./PanelDialog";

export function OutlineButton({ outline }: { outline: OutlineEntry[] }) {
  const [open, setOpen] = useState(false);
  if (outline.length === 0) return null;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="段落地圖"
        onClick={() => setOpen(true)}
        className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <List className="h-5 w-5" aria-hidden="true" />
      </button>
      <PanelDialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="outline-heading"
        title={
          <h2 id="outline-heading" className="font-serif text-lg font-bold">
            段落地圖
          </h2>
        }
      >
        <OutlineMap outline={outline} />
      </PanelDialog>
    </>
  );
}
