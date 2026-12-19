"use client";

import type { ReactNode } from "react";
import { pageLabel } from "~/content/labels";
import { segmentText } from "~/content/segments";
import type { Mark, Segment } from "~/content/segments";
import { hasWideBlank } from "~/content/wideBlank";
import type { ParagraphView } from "~/reading/load";

import { ParagraphNotes } from "./NotesPanel";
import { useReading } from "./ReadingContext";
import { useSources } from "./SourceContext";
import type { VersionChoice } from "./VersionToggle";

type Run = { term: string | null; start: number; segments: Segment[] };

function runsOf(segments: Segment[]): Run[] {
  const runs: Run[] = [];
  segments.forEach((segment, index) => {
    const term = segment.term ?? null;
    const last = runs.at(-1);
    if (last && term !== null && last.term === term)
      last.segments.push(segment);
    else runs.push({ term, start: index, segments: [segment] });
  });
  return runs;
}

function endsQuote(segments: Segment[], at: number): boolean {
  const index = segments[at]?.sutraIndex;
  return index !== undefined && segments[at + 1]?.sutraIndex !== index;
}

const highlightClass = "rounded-sm bg-highlight";

function QuoteTrigger({ index }: { index: number }) {
  const { sutraQuotes, openSutra } = useReading();
  const quote = sutraQuotes[index];
  if (!quote) return null;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`法華經出處：${quote.chapter}`}
      onClick={() => openSutra(index)}
      className="mx-0.5 rounded-sm px-1 align-super text-[0.65em] leading-none text-accent ring-1 ring-accent/50 hover:bg-accent hover:text-accent-foreground"
    >
      {quote.chapter}
    </button>
  );
}

function MarkedText({ text, marks }: { text: string; marks: Mark[] }) {
  const { dictionary, openTerm } = useSources();
  const { openSutra } = useReading();
  const segments = segmentText(text, marks);
  const nodes: ReactNode[] = [];
  const pushTriggerIfQuoteEnds = (at: number) => {
    const index = segments[at]?.sutraIndex;
    if (index !== undefined && endsQuote(segments, at))
      nodes.push(<QuoteTrigger key={`quote-${at}`} index={index} />);
  };

  for (const run of runsOf(segments)) {
    const headword = run.term;
    if (headword !== null && dictionary[headword]?.length) {
      nodes.push(
        <button
          key={`term-${run.start}`}
          type="button"
          aria-haspopup="dialog"
          onClick={() => openTerm(headword)}
          className="underline decoration-accent/60 decoration-dotted decoration-2 underline-offset-[0.3em] hover:text-accent"
        >
          {run.segments.map((segment, offset) =>
            segment.sutraIndex === undefined ? (
              segment.text
            ) : (
              <span key={offset} className={highlightClass}>
                {segment.text}
              </span>
            ),
          )}
        </button>,
      );
      run.segments.forEach((_, offset) =>
        pushTriggerIfQuoteEnds(run.start + offset),
      );
      continue;
    }
    run.segments.forEach((segment, offset) => {
      const at = run.start + offset;
      const index = segment.sutraIndex;
      if (index === undefined) {
        nodes.push(segment.text);
        return;
      }
      nodes.push(
        <span
          key={`quote-text-${at}`}
          className={`${highlightClass} cursor-pointer`}
          onClick={() => openSutra(index)}
        >
          {segment.text}
        </span>,
      );
      pushTriggerIfQuoteEnds(at);
    });
  }
  return <>{nodes}</>;
}

// Full-width blanks hang past the end of their line and would make the page
// scroll sideways.
function blankClipClass(text: string): string {
  return hasWideBlank(text) ? "overflow-x-clip" : "";
}

export function ParagraphBlock({
  paragraph,
  version,
}: {
  paragraph: ParagraphView;
  version: VersionChoice;
}) {
  const showClassical = version !== "vernacular";
  const showVernacular = version !== "classical";
  return (
    <article
      id={`p-${paragraph.id}`}
      tabIndex={-1}
      className="scroll-mt-20 border-t border-border py-6 outline-none first:border-t-0"
    >
      <p className="font-sans text-xs tracking-wide text-muted-foreground">
        {pageLabel(paragraph.volume, paragraph.pages)}
      </p>
      <div
        className={
          version === "parallel"
            ? "mt-2 grid gap-4 md:grid-cols-2 md:gap-10"
            : "mt-2"
        }
      >
        {showClassical && (
          <div
            className={`whitespace-pre-line font-serif text-base leading-loose ${blankClipClass(paragraph.classical)}`}
          >
            <span className="sr-only">文言：</span>
            <MarkedText
              text={paragraph.classical}
              marks={paragraph.marks.classical}
            />
          </div>
        )}
        {showVernacular && (
          <div
            className={`whitespace-pre-line text-base leading-loose ${blankClipClass(paragraph.vernacular)} ${
              version === "parallel"
                ? "border-t border-dashed border-border pt-4 md:border-t-0 md:pt-0"
                : ""
            }`}
          >
            <span className="sr-only">白話：</span>
            <MarkedText
              text={paragraph.vernacular}
              marks={paragraph.marks.vernacular}
            />
          </div>
        )}
      </div>
      <ParagraphNotes paragraphId={paragraph.id} />
    </article>
  );
}
