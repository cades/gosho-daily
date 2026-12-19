import type { ReactNode } from "react";
import { FigureDeck } from "~/figures/FigureDeck";
import { FigureSheets } from "~/figures/FigureSheets";
import type { ReadingView } from "~/reading/load";

import { Markdown } from "./Markdown";
import { NotesProvenance } from "./NotesProvenance";

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6 first:mt-0">
      <h3 className="text-base font-semibold text-muted-foreground">{title}</h3>
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function BackgroundSection({
  readingId,
  gosho,
  entities,
  expanded,
}: {
  readingId: string;
  gosho: Pick<
    ReadingView["gosho"],
    "summary" | "background" | "figures" | "notesBy" | "notesSources"
  >;
  entities: ReadingView["entities"];
  expanded: boolean;
}) {
  const { summary, background, figures } = gosho;
  if (!summary.trim() && !background.trim()) return null;
  const parts = (
    <>
      {summary.trim() && (
        <Part title="概要">
          <Markdown text={summary} />
        </Part>
      )}
      {background.trim() && (
        <Part title="時代背景">
          {figures ? (
            <FigureSheets entities={entities}>
              <FigureDeck
                deck="background"
                readingId={readingId}
                cards={figures}
                background={background}
              />
            </FigureSheets>
          ) : (
            <Markdown text={background} />
          )}
        </Part>
      )}
      <NotesProvenance gosho={gosho} />
    </>
  );
  return (
    <section aria-labelledby="background-heading" className="mt-10">
      {expanded ? (
        <>
          <h2 id="background-heading" className="font-serif text-lg font-bold">
            概要與時代背景
          </h2>
          <div className="mt-4">{parts}</div>
        </>
      ) : (
        <details
          className={
            figures
              ? "group"
              : "group rounded-lg border border-border bg-card px-4 py-3"
          }
        >
          <summary
            className={`cursor-pointer list-none ${figures ? "py-2" : ""}`}
          >
            <h2
              id="background-heading"
              className="inline font-serif text-lg font-bold"
            >
              概要與時代背景
            </h2>
            <span className="ml-2 text-sm text-muted-foreground group-open:hidden">
              展開
            </span>
            <span className="ml-2 hidden text-sm text-muted-foreground group-open:inline">
              收合
            </span>
          </summary>
          <div className="mt-4">{parts}</div>
        </details>
      )}
    </section>
  );
}
