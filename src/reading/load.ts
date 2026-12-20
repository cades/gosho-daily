import type { z } from "zod";
import {
  dictionaryEntryLabel,
  pageLabel,
  readingHref,
  sharedTitleNote,
  sharedTitles,
} from "~/content/labels";
import type { GoshoIndexEntry, ParagraphLocation } from "~/content/labels";
import { isUnderReview } from "~/content/review";
import type { Mark } from "~/content/segments";
import { citedHeadwords } from "~/content/sourceTags";
import { cardsOfReading } from "~/figures/cardsOfReading";
import { sourceSchema, type NotesSource } from "~/gosho-db/notes/format";
import { officialPageUrl } from "~/official/sgilibrary";
import {
  headwordsInCard,
  headwordsInEntity,
  uniqueEntityRefs,
} from "~/figures/refs";
import { buildOrientation } from "~/orientation/build";
import type { OrientationCard } from "~/orientation/build";
import { readingMinutes } from "~/practice/minutes";
import { completedParagraphSet, isCovered } from "~/progress/coverage";
import { hasRecords } from "~/progress/records";
import { firstUnreadReading } from "~/progress/timeline";

import type {
  DictionaryEntry,
  Gosho,
  Paragraph,
  PrismaClient,
} from "~/gosho-db";
import {
  entityRefSchema,
  entityRefsInCard,
  figureCardSchema,
  goshoTermSchema,
  homeSchema,
  linkSchema,
  outlineItemSchema,
  placeSchema,
  staySchema,
  sutraQuoteSchema,
} from "~/gosho-db/content";
import type {
  ContentEntityPage,
  EntityRef,
  FigureCard,
} from "~/gosho-db/content";
import { loadDictionaryRows, loadLiveReadingsByGosho } from "~/gosho-db/wholeTables";

export type OutlineItem = z.infer<typeof outlineItemSchema>;
export type SutraQuote = z.infer<typeof sutraQuoteSchema>;
export type Link = z.infer<typeof linkSchema>;
type GoshoTerm = z.infer<typeof goshoTermSchema>;
type TextVersion = "classical" | "vernacular";

export type OutlineEntry = OutlineItem & {
  volume: number;
  firstPage: number;
  lastPage: number;
  inReading: boolean;
};

export type DictionaryEntryView = {
  entryHeadword: string;
  body: string;
  url: string;
  label: string;
};

export type EntityBrief = Pick<
  ContentEntityPage,
  "kind" | "name" | "line" | "facts" | "headword"
>;

export type NoteView = {
  id: string;
  paragraphId: string | null;
  body: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ParagraphView = Paragraph & {
  marks: Record<TextVersion, Mark[]>;
};

export type ReadingSummary = {
  id: string;
  seq: number;
  title: string | null;
  retired: boolean;
};

export type ReadingView = {
  reading: ReadingSummary & { paragraphIds: string[]; figures: FigureCard[] };
  gosho: {
    id: string;
    number: string | null;
    title: string;
    volume: number;
    writtenText: string;
    age: string;
    recipient: string;
    underReview: boolean;
    summary: string;
    background: string;
    figures: FigureCard[] | null;
    outline: OutlineEntry[];
    links: Link[];
    /** "ai" when the notes came from a notes file the owner made with AI. */
    notesBy: string | null;
    notesSources: NotesSource[];
  };
  /** The official pages this reading's text is on. */
  officialPages: { volume: number; page: number; url: string }[];
  readingsOfGosho: ReadingSummary[];
  paragraphs: ParagraphView[];
  sutraQuotes: SutraQuote[];
  entities: EntityBrief[];
  dictionary: Record<string, DictionaryEntryView[]>;
  goshoParagraphs: ParagraphLocation[];
  goshoIndex: GoshoIndexEntry[];
  completed: boolean;
  notes: NoteView[];
  orientation: OrientationCard[];
};

type ParagraphPosition = { order: number; volume: number; pages: number[] };

function marksOf(
  paragraphId: string,
  version: TextVersion,
  terms: GoshoTerm[],
  sutraQuotes: SutraQuote[],
): Mark[] {
  const termMarks = terms.flatMap((term) =>
    term.occurrences
      .filter((o) => o.paragraphId === paragraphId && o.version === version)
      .map(
        (o): Mark => ({
          kind: "term",
          headword: term.headword,
          start: o.start,
          end: o.end,
        }),
      ),
  );
  const sutraMarks = sutraQuotes.flatMap((quote, index): Mark[] =>
    quote.paragraphId === paragraphId && quote.version === version
      ? [{ kind: "sutra", index, start: quote.start, end: quote.end }]
      : [],
  );
  return [...termMarks, ...sutraMarks];
}

function outlineEntries(
  outline: OutlineItem[],
  positions: Map<string, ParagraphPosition>,
  readingParagraphIds: string[],
): OutlineEntry[] {
  const position = (id: string): ParagraphPosition => {
    const found = positions.get(id);
    if (!found) throw new Error(`Outline refers to unknown paragraph ${id}`);
    return found;
  };
  const readingOrders = readingParagraphIds.map((id) => position(id).order);
  return outline.map((item) => {
    const first = position(item.firstParagraphId);
    const last = position(item.lastParagraphId);
    return {
      ...item,
      volume: first.volume,
      firstPage: Math.min(...first.pages),
      lastPage: Math.max(...last.pages),
      inReading: readingOrders.some(
        (order) => first.order <= order && order <= last.order,
      ),
    };
  });
}

function factsOnly(cards: OrientationCard[]): OrientationCard[] {
  return cards.flatMap((card) =>
    card.kind === "about" ? [{ ...card, today: null }] : [],
  );
}

type LiveGosho = Pick<Gosho, "id" | "volume" | "firstPage" | "lastPage"> & {
  readings: { id: string }[];
};

export function cardsOnPage({
  reading,
  gosho,
}: Pick<ReadingView, "reading" | "gosho">): FigureCard[] {
  return [...reading.figures, ...(gosho.figures ?? [])];
}

export function goshoIndexOf(liveGosho: LiveGosho[]): GoshoIndexEntry[] {
  return liveGosho.flatMap(({ id, volume, firstPage, lastPage, readings }) =>
    readings[0]
      ? [{ id, volume, firstPage, lastPage, firstReadingId: readings[0].id }]
      : [],
  );
}

export async function loadEntityBriefs(
  client: PrismaClient,
  refs: EntityRef[],
): Promise<EntityBrief[]> {
  if (refs.length === 0) return [];
  const rows = await client.entityPage.findMany({
    where: { OR: uniqueEntityRefs(refs) },
    select: { kind: true, name: true, line: true, facts: true, headword: true },
  });
  return rows.map((row) => ({
    ...row,
    kind: entityRefSchema.shape.kind.parse(row.kind),
  }));
}

export function dictionaryViews(
  rows: Pick<DictionaryEntry, "headword" | "entryHeadword" | "body" | "url">[],
  goshoTitles: ReadonlySet<string>,
): Record<string, DictionaryEntryView[]> {
  const dictionary: Record<string, DictionaryEntryView[]> = {};
  for (const { headword, entryHeadword, body, url } of rows)
    (dictionary[headword] ??= []).push({
      entryHeadword,
      body,
      url,
      label: dictionaryEntryLabel(entryHeadword, goshoTitles),
    });
  return dictionary;
}

export async function loadReading(
  client: PrismaClient,
  readingId: string,
  memberId: string,
): Promise<ReadingView | null> {
  const reading = await client.reading.findUnique({
    where: { id: readingId },
    include: { gosho: true },
  });
  if (!reading) return null;
  const retired = reading.retiredAt !== null;
  if (retired && !(await hasRecords(client, readingId, memberId))) return null;

  const { gosho } = reading;
  const outline = outlineItemSchema.array().parse(gosho.outline);
  const terms = goshoTermSchema.array().parse(gosho.terms);
  const links = linkSchema.array().parse(gosho.links);
  const figures = figureCardSchema.array().nullable().parse(gosho.figures);
  const { shared, own } = cardsOfReading(figures ?? [], reading.id);
  const cards = [...own, ...shared];
  const entities = await loadEntityBriefs(
    client,
    cards.flatMap(entityRefsInCard),
  );
  const inReading = new Set(reading.paragraphIds);
  const sutraQuotes = sutraQuoteSchema
    .array()
    .parse(gosho.sutraQuotes)
    .filter((quote) => inReading.has(quote.paragraphId));

  const headwords = [
    ...new Set([
      ...terms.map((term) => term.headword),
      ...citedHeadwords([
        gosho.summary,
        gosho.background,
        ...outline.map((item) => item.summary),
      ]),
      ...cards.flatMap(headwordsInCard),
      ...entities.flatMap(headwordsInEntity),
    ]),
  ];

  const [
    positions,
    paragraphs,
    readingsOfGosho,
    completions,
    notes,
    goshoRows,
    readingsByGosho,
    dictionaryRows,
    places,
    events,
    people,
  ] = await Promise.all([
    client.paragraph.findMany({
      where: { goshoId: gosho.id },
      orderBy: { order: "asc" },
      select: { id: true, order: true, volume: true, pages: true },
    }),
    // Sorted here: a long reading has over 100 paragraphs, and Prisma can
    // only split the list over several queries when it is not ordered.
    client.paragraph
      .findMany({ where: { id: { in: reading.paragraphIds } } })
      .then((rows) => rows.sort((a, b) => a.order - b.order)),
    client.reading.findMany({
      where: { goshoId: gosho.id },
      orderBy: [{ seq: "asc" }, { id: "asc" }],
      select: {
        id: true,
        seq: true,
        title: true,
        retiredAt: true,
        paragraphIds: true,
      },
    }),
    client.completion.findMany({
      where: { memberId },
      select: { paragraphIds: true },
    }),
    client.note.findMany({
      where: { memberId, readingId, deletedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        paragraphId: true,
        body: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    client.gosho.findMany({
      where: { retiredAt: null },
      select: {
        id: true,
        title: true,
        aliases: true,
        volume: true,
        firstPage: true,
        lastPage: true,
        writtenSortDate: true,
        writtenPrecision: true,
        writtenLeapMonth: true,
      },
    }),
    loadLiveReadingsByGosho(client),
    loadDictionaryRows(client, headwords),
    client.place.findMany(),
    client.event.findMany(),
    client.person.findMany(),
  ]);

  const liveGosho = goshoRows.map((row) => ({
    ...row,
    readings: readingsByGosho.get(row.id) ?? [],
  }));
  const sharedGoshoTitles = sharedTitles(liveGosho);
  const goshoTitles = new Set(
    liveGosho.flatMap((g) => [g.title, ...g.aliases]),
  );
  const readingOfParagraph = new Map<string, string>();
  for (const r of readingsOfGosho.filter((r) => r.retiredAt === null))
    for (const id of r.paragraphIds) readingOfParagraph.set(id, r.id);
  for (const id of reading.paragraphIds) readingOfParagraph.set(id, reading.id);

  const done = completedParagraphSet(completions);
  const positionById = new Map(positions.map((p) => [p.id, p]));
  const liveReadings = readingsOfGosho.filter((r) => r.retiredAt === null);
  const orientationCards = buildOrientation({
    gosho: {
      id: gosho.id,
      title: gosho.title,
      number: gosho.number,
      recipient: gosho.recipient,
      age: gosho.age,
      volume: gosho.volume,
      written: {
        text: gosho.writtenText,
        sortDate: gosho.writtenSortDate,
        precision: gosho.writtenPrecision,
        leapMonth: gosho.writtenLeapMonth,
      },
      writtenAt: gosho.writtenAtPlace
        ? {
            place: gosho.writtenAtPlace,
            source: gosho.writtenAtSource ?? "",
          }
        : null,
      recipientPeople: gosho.recipientPeople,
      titleNote: sharedTitleNote(gosho.title, gosho.volume, sharedGoshoTitles),
    },
    reading: {
      seq: reading.seq,
      total: liveReadings.length,
      pageLabel: pageLabel(
        paragraphs[0]?.volume ?? gosho.volume,
        paragraphs.flatMap((p) => p.pages),
      ),
      minutes: readingMinutes({
        seq: reading.seq,
        figureChars: reading.figureChars,
        gosho,
        paragraphs,
      }).both,
    },
    readings: liveReadings.map((r) => ({
      seq: r.seq,
      title: r.title,
      done: isCovered(r.paragraphIds, done),
      outline: outlineEntries(outline, positionById, r.paragraphIds)
        .filter((entry) => entry.inReading)
        .map((entry) => ({
          label: entry.label,
          summary: entry.summary,
          pageLabel: pageLabel(entry.volume, [entry.firstPage, entry.lastPage]),
        })),
    })),
    places: places.map((p) => ({
      ...p,
      scale: placeSchema.shape.scale.parse(p.scale),
      stays: staySchema.array().parse(p.stays),
    })),
    events,
    people: people.map((p) => ({
      name: p.name,
      homes: homeSchema.array().parse(p.homes),
    })),
    others: liveGosho.flatMap((g) => {
      const first = firstUnreadReading(g.readings, done);
      return g.id !== gosho.id && first
        ? [
            {
              id: g.id,
              title: g.title,
              titleNote: sharedTitleNote(g.title, g.volume, sharedGoshoTitles),
              sortDate: g.writtenSortDate,
              precision: g.writtenPrecision,
              leapMonth: g.writtenLeapMonth,
              href: readingHref(first.id),
            },
          ]
        : [];
    }),
  });
  const orientation = retired ? factsOnly(orientationCards) : orientationCards;

  return {
    reading: {
      id: reading.id,
      seq: reading.seq,
      title: reading.title,
      retired,
      paragraphIds: reading.paragraphIds,
      figures: own,
    },
    gosho: {
      id: gosho.id,
      number: gosho.number,
      title: gosho.title,
      volume: gosho.volume,
      writtenText: gosho.writtenText,
      age: gosho.age,
      recipient: gosho.recipient,
      underReview: isUnderReview(gosho.status),
      summary: gosho.summary,
      background: gosho.background,
      figures: shared.length > 0 ? shared : null,
      outline: outlineEntries(
        outline,
        new Map(positions.map((p) => [p.id, p])),
        reading.paragraphIds,
      ),
      links,
      notesBy: gosho.notesBy,
      notesSources: sourceSchema.array().catch([]).parse(gosho.notesSources),
    },
    officialPages: officialPagesOf(paragraphs),
    readingsOfGosho: readingsOfGosho.map((r) => ({
      id: r.id,
      seq: r.seq,
      title: r.title,
      retired: r.retiredAt !== null,
    })),
    paragraphs: paragraphs.map((p) => ({
      ...p,
      marks: {
        classical: marksOf(p.id, "classical", terms, sutraQuotes),
        vernacular: marksOf(p.id, "vernacular", terms, sutraQuotes),
      },
    })),
    sutraQuotes,
    entities,
    dictionary: dictionaryViews(dictionaryRows, goshoTitles),
    goshoParagraphs: positions.map((p) => ({
      id: p.id,
      volume: p.volume,
      pages: p.pages,
      readingId: readingOfParagraph.get(p.id) ?? null,
    })),
    goshoIndex: goshoIndexOf(liveGosho),
    completed: isCovered(reading.paragraphIds, done),
    notes,
    orientation,
  };
}

function officialPagesOf(paragraphs: { volume: number; pages: number[] }[]) {
  const seen = new Map<string, { volume: number; page: number; url: string }>();
  for (const paragraph of paragraphs)
    for (const page of paragraph.pages) {
      const key = `${paragraph.volume}:${page}`;
      if (!seen.has(key))
        seen.set(key, { volume: paragraph.volume, page, url: officialPageUrl(paragraph.volume, page) });
    }
  return [...seen.values()];
}
