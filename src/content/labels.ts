import {
  SUPPLEMENT_VOLUME,
  SUPPLEMENT_VOLUME_NAME,
  volumeName,
} from "~/gosho-db/badges";
import type { EntityRef } from "~/gosho-db/content";

import type { SourceTag } from "./sourceTags";

export type GoshoIndexEntry = {
  id: string;
  volume: number;
  firstPage: number;
  lastPage: number;
  firstReadingId: string;
};

export type ParagraphLocation = {
  id: string;
  volume: number;
  pages: number[];
  readingId: string | null;
};

type PageTag = Extract<SourceTag, { kind: "page" }>;

const EDITION = "《御書文白並列本》";

export function pageLabel(volume: number, pages: number[]): string {
  const first = Math.min(...pages);
  const last = Math.max(...pages);
  const name =
    volume === SUPPLEMENT_VOLUME ? SUPPLEMENT_VOLUME_NAME : `第${volume}冊`;
  return `${name} 第${first === last ? first : `${first}～${last}`}頁`;
}

export function citation(title: string, volume: number, page: number): string {
  return `（〈${title}〉，${EDITION}${volumeName(volume)}第 ${page} 頁）`;
}

export function dictionaryEntryLabel(
  entryHeadword: string,
  goshoTitles: ReadonlySet<string>,
): string {
  return goshoTitles.has(entryHeadword)
    ? `大詞典〈${entryHeadword}〉條目`
    : `大詞典「${entryHeadword}」條目`;
}

const READING_ID_SEPARATOR = "@";

export function readingHref(readingId: string): string {
  const at = readingId.indexOf(READING_ID_SEPARATOR);
  const segments =
    at < 0 ? [readingId] : [readingId.slice(0, at), readingId.slice(at + 1)];
  return `/r/${segments.map(encodeURIComponent).join("/")}`;
}

const ENTITY_PAGES: Record<EntityRef["kind"], string> = {
  person: "people",
  place: "places",
  event: "events",
};

export function entityHref({ kind, name }: EntityRef): string {
  return `/${ENTITY_PAGES[kind]}/${encodeURIComponent(name)}`;
}

export function decodeSegment(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function readingIdFromPath(
  goshoId: string,
  startParagraphId: string,
): string | null {
  const gosho = decodeSegment(goshoId);
  const start = decodeSegment(startParagraphId);
  return gosho && start ? `${gosho}${READING_ID_SEPARATOR}${start}` : null;
}

export function legacyReadingId(segment: string): string | null {
  const readingId = decodeSegment(segment);
  return readingId?.includes(READING_ID_SEPARATOR) ? readingId : null;
}

export function resolvePageTag(
  tag: PageTag,
  ctx: {
    readingId: string;
    paragraphs: ParagraphLocation[];
    index: GoshoIndexEntry[];
  },
): { href: string | null; label: string } {
  const label = pageLabel(tag.volume, [tag.firstPage, tag.lastPage]);
  const onPage = ctx.paragraphs.filter(
    (p) => p.volume === tag.volume && p.pages.includes(tag.firstPage),
  );
  const here = onPage.find((p) => p.readingId === ctx.readingId);
  if (here) return { href: `#p-${here.id}`, label };
  const elsewhere = onPage.find((p) => p.readingId !== null);
  if (elsewhere?.readingId)
    return {
      href: `${readingHref(elsewhere.readingId)}#p-${elsewhere.id}`,
      label,
    };
  const other = ctx.index.find(
    (entry) =>
      entry.volume === tag.volume &&
      entry.firstPage <= tag.firstPage &&
      tag.firstPage <= entry.lastPage,
  );
  if (other) return { href: readingHref(other.firstReadingId), label };
  const range =
    tag.firstPage === tag.lastPage
      ? `${tag.firstPage}`
      : `${tag.firstPage}～${tag.lastPage}`;
  return {
    href: null,
    label: `${EDITION}${volumeName(tag.volume)}第 ${range} 頁`,
  };
}
