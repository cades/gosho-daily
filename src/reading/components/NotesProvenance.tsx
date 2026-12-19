import type { ReadingView } from "~/reading/load";

import { ExternalLink } from "./ExternalLinks";

/**
 * Says where the summary, background and cards came from: notes the owner
 * made with AI are marked as such, and every source is a link.
 */
export function NotesProvenance({
  gosho: { notesBy, notesSources },
}: {
  gosho: Pick<ReadingView["gosho"], "notesBy" | "notesSources">;
}) {
  if (notesBy !== "ai" && notesSources.length === 0) return null;
  return (
    <div className="mt-4 space-y-1 text-xs leading-relaxed text-muted-foreground">
      {notesBy === "ai" && (
        <p>
          <span className="rounded border border-border px-1.5 py-0.5 font-medium">
            AI 產生，非官方指導
          </span>{" "}
          可能有錯，請對照原文。
        </p>
      )}
      {notesSources.length > 0 && (
        <p>
          出處：
          {notesSources.map((source, index) => (
            <span key={source.url}>
              {index > 0 && "、"}
              <ExternalLink href={source.url} className="underline underline-offset-4">
                {source.title}
              </ExternalLink>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

/** Links to the official pages the reading's text is on. */
export function OfficialPages({ pages }: { pages: ReadingView["officialPages"] }) {
  if (pages.length === 0) return null;
  const volume = (n: number) => (n === 7 ? "別冊" : `第 ${n} 冊`);
  return (
    <p className="mt-3 text-xs text-muted-foreground">
      官網原文：
      {pages.map((page, index) => (
        <span key={page.url}>
          {index > 0 && "、"}
          <ExternalLink href={page.url} className="underline underline-offset-4">
            {volume(page.volume)}第 {page.page} 頁
          </ExternalLink>
        </span>
      ))}
    </p>
  );
}
