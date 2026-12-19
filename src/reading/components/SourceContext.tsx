"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { readingHref, resolvePageTag } from "~/content/labels";
import type { GoshoIndexEntry, ParagraphLocation } from "~/content/labels";
import type { SourceTag } from "~/content/sourceTags";
import type { DictionaryEntryView } from "~/reading/load";

import { TermPanel } from "./TermPanel";

type Dictionary = Record<string, DictionaryEntryView[]>;

export type SourceContextValue = {
  dictionary: Dictionary;
  openTerm(headword: string): void;
  resolvePage(tag: Extract<SourceTag, { kind: "page" }>): {
    href: string | null;
    label: string;
  };
  goshoHref(goshoId: string): string | null;
};

const SourceContext = createContext<SourceContextValue | null>(null);

export function useSources(): SourceContextValue {
  const value = useContext(SourceContext);
  if (!value) throw new Error("useSources must be used inside SourceProvider");
  return value;
}

const NO_PARAGRAPHS: ParagraphLocation[] = [];

export function SourceProvider({
  dictionary,
  goshoIndex,
  readingId = "",
  goshoParagraphs = NO_PARAGRAPHS,
  children,
}: {
  dictionary: Dictionary;
  goshoIndex: GoshoIndexEntry[];
  readingId?: string;
  goshoParagraphs?: ParagraphLocation[];
  children: ReactNode;
}) {
  const [openHeadword, setOpenHeadword] = useState<string | null>(null);
  const value = useMemo<SourceContextValue>(
    () => ({
      dictionary,
      openTerm: setOpenHeadword,
      resolvePage: (tag) =>
        resolvePageTag(tag, {
          readingId,
          paragraphs: goshoParagraphs,
          index: goshoIndex,
        }),
      goshoHref: (goshoId) => {
        const entry = goshoIndex.find(({ id }) => id === goshoId);
        return entry ? readingHref(entry.firstReadingId) : null;
      },
    }),
    [dictionary, goshoIndex, readingId, goshoParagraphs],
  );
  return (
    <SourceContext.Provider value={value}>
      {children}
      <TermPanel
        entries={
          openHeadword === null ? null : (dictionary[openHeadword] ?? [])
        }
        onClose={() => setOpenHeadword(null)}
      />
    </SourceContext.Provider>
  );
}
