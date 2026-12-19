"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { readingHref } from "~/content/labels";
import type { ReadingView as ReadingViewModel } from "~/reading/load";

import { BackgroundSection } from "./BackgroundSection";
import { OfficialPages } from "./NotesProvenance";
import { CompleteButton } from "./CompleteButton";
import { ExternalLinks } from "./ExternalLinks";
import { NotesPanel } from "./NotesPanel";
import { OutlineButton } from "./OutlineButton";
import { ParagraphBlock } from "./ParagraphBlock";
import { ReadingCardsSection } from "./ReadingCardsSection";
import { ReadingContext } from "./ReadingContext";
import type { ReadingContextValue } from "./ReadingContext";
import { ReadingHeader } from "./ReadingHeader";
import { SourceProvider } from "./SourceContext";
import { SutraPanel } from "./SutraPanel";
import { VersionToggle, useStoredVersion } from "./VersionToggle";
import { OrientationCarousel } from "./orientation/OrientationCarousel";

export function ReadingView({ view }: { view: ReadingViewModel }) {
  const [version, setVersion] = useStoredVersion();
  const [openSutra, setOpenSutra] = useState<number | null>(null);
  const { reading, gosho, paragraphs, sutraQuotes } = view;

  const context = useMemo<ReadingContextValue>(
    () => ({
      readingId: reading.id,
      sutraQuotes,
      notes: view.notes,
      openSutra: setOpenSutra,
    }),
    [reading.id, sutraQuotes, view.notes],
  );

  const currentFirst = view.readingsOfGosho.find((r) => !r.retired);

  return (
    <SourceProvider
      dictionary={view.dictionary}
      goshoIndex={view.goshoIndex}
      readingId={reading.id}
      goshoParagraphs={view.goshoParagraphs}
    >
      <ReadingContext.Provider value={context}>
        <main
          className={`mx-auto px-4 pb-20 pt-3 sm:px-6 ${
            version === "parallel" ? "max-w-5xl" : "max-w-3xl"
          }`}
        >
          <div className="-mx-2 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              今天
            </Link>
            <OutlineButton outline={gosho.outline} />
          </div>

          {reading.retired && (
            <p
              role="note"
              className="mt-4 rounded-lg border border-warning bg-card px-4 py-3 text-sm"
            >
              這一段的內容已經更新。
              {currentFirst && (
                <Link
                  href={readingHref(currentFirst.id)}
                  className="text-accent underline underline-offset-4"
                >
                  看這篇目前的第一段
                </Link>
              )}
            </p>
          )}

          <ReadingHeader reading={reading} gosho={gosho} />

          <OrientationCarousel cards={view.orientation} />

          <ReadingCardsSection
            readingId={reading.id}
            cards={reading.figures}
            background={gosho.background}
            entities={view.entities}
            gosho={gosho}
          />

          <div>
            <BackgroundSection
              readingId={reading.id}
              gosho={gosho}
              entities={view.entities}
              expanded={reading.seq === 1}
            />
          </div>

          <section aria-labelledby="text-heading" className="mt-12">
            <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
              <h2 id="text-heading" className="font-serif text-lg font-bold">
                原文
              </h2>
              <VersionToggle value={version} onChange={setVersion} />
            </div>
            <OfficialPages pages={view.officialPages} />
            {version === "parallel" && (
              <div className="mt-4 hidden grid-cols-2 gap-10 text-sm text-muted-foreground md:grid">
                <p>文言</p>
                <p>白話</p>
              </div>
            )}
            <div>
              {paragraphs.map((paragraph) => (
                <ParagraphBlock
                  key={paragraph.id}
                  paragraph={paragraph}
                  version={version}
                />
              ))}
            </div>
            <div className="mt-8 border-t border-border pt-6">
              <CompleteButton
                readingId={reading.id}
                completed={view.completed}
              />
            </div>
          </section>

          <NotesPanel />

          <ExternalLinks links={gosho.links} />
        </main>

        <SutraPanel
          quote={openSutra === null ? null : (sutraQuotes[openSutra] ?? null)}
          onClose={() => setOpenSutra(null)}
        />
      </ReadingContext.Provider>
    </SourceProvider>
  );
}
