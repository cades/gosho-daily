"use client";

import type { SutraQuote } from "~/reading/load";

import { ExternalLink } from "./ExternalLinks";
import { PanelDialog } from "./PanelDialog";

export function SutraPanel({
  quote,
  onClose,
}: {
  quote: SutraQuote | null;
  onClose: () => void;
}) {
  return (
    <PanelDialog
      open={quote !== null}
      onClose={onClose}
      labelledBy="sutra-panel-title"
      title={
        quote && (
          <>
            <p className="text-sm text-muted-foreground">法華經出處</p>
            <h2 id="sutra-panel-title" className="mt-1 text-base font-semibold">
              《{quote.sutra}》{quote.chapter}
            </h2>
          </>
        )
      }
    >
      {quote && (
        <div>
          <p className="mt-3 whitespace-pre-line font-serif text-[1.0625rem] leading-[2]">
            {quote.passage}
          </p>
          <ExternalLink
            href={quote.url}
            className="mt-3 inline-block text-sm text-accent underline underline-offset-4"
          >
            到法華經網站看原文
          </ExternalLink>
        </div>
      )}
    </PanelDialog>
  );
}
