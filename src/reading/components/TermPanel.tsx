"use client";

import type { DictionaryEntryView } from "~/reading/load";

import { ExternalLink } from "./ExternalLinks";
import { PanelDialog } from "./PanelDialog";

export function TermPanel({
  entries,
  onClose,
}: {
  entries: DictionaryEntryView[] | null;
  onClose: () => void;
}) {
  const [first] = entries ?? [];
  return (
    <PanelDialog
      open={entries !== null}
      onClose={onClose}
      labelledBy="term-panel-title"
      title={
        first && (
          <h2 id="term-panel-title" className="text-base font-semibold">
            {first.label}
          </h2>
        )
      }
    >
      <div className="space-y-6">
        {entries?.map((entry, index) => (
          <section key={`${entry.entryHeadword}-${index}`}>
            {index > 0 && (
              <h2 className="mb-3 text-base font-semibold">{entry.label}</h2>
            )}
            <p className="text-sm text-muted-foreground">以下為大詞典的說明</p>
            <blockquote className="mt-2 whitespace-pre-line border-l-2 border-border pl-4 text-[0.95rem] leading-[1.9]">
              {entry.body}
            </blockquote>
            <ExternalLink
              href={entry.url}
              className="mt-3 inline-block text-sm text-accent underline underline-offset-4"
            >
              到大詞典看原文
            </ExternalLink>
          </section>
        ))}
      </div>
    </PanelDialog>
  );
}
