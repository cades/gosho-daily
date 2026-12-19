import type { GoshoIndexEntry } from "~/content/labels";
import { citedHeadwords } from "~/content/sourceTags";
import type { GoshoItem } from "~/figures/GoshoRow";
import {
  headwordsInBlocks,
  headwordsInEntity,
  sourcesInBlocks,
} from "~/figures/refs";
import { parseDate, westernDate } from "~/orientation/dates";
import { isOnLargestFrame } from "~/orientation/geo";
import type { LonLat } from "~/orientation/geo";
import {
  dictionaryViews,
  goshoIndexOf,
  loadEntityBriefs,
} from "~/reading/load";
import type { DictionaryEntryView, EntityBrief } from "~/reading/load";

import type { Place, PrismaClient } from "~/gosho-db";
import {
  entityRefSchema,
  entityRefsInBlocks,
  figureBlockSchema,
  homeSchema,
  placeSchema,
  staySchema,
  writtenSchema,
} from "~/gosho-db/content";
import type { EntityRef, FigureBlock } from "~/gosho-db/content";
import { loadDictionaryRows, loadLiveReadingsByGosho } from "~/gosho-db/wholeTables";

import type { Period } from "./goshoYears";

const EXILE_EVENT = "佐渡流罪";

export type SourcedDate = { text: string; source: string };

export type EntityMapPlace = {
  name: string;
  lonLat: LonLat;
  scale: "point" | "area";
};

export type EntityHome = {
  place: string;
  period: string;
  source: string;
};

export type EntityView = EntityRef & {
  aliases: string[];
  headword: string | null;
  line: string;
  happened: { when: string; place: string | null } | null;
  facts: string;
  underReview: boolean;
  blocks: FigureBlock[];
  blockSources: string[];
  works: GoshoItem[];
  mentions: GoshoItem[];
  exile: Period | null;
  homes: EntityHome[];
  stays: SourcedDate[];
  residents: EntityBrief[];
  mapPlaces: EntityMapPlace[];
  related: EntityRef[];
  entities: EntityBrief[];
  dictionary: Record<string, DictionaryEntryView[]>;
  goshoIndex: GoshoIndexEntry[];
};

const asTag = (source: string): string => `〔${source}〕`;

function datesBetween(from: string, to: string): string {
  return [...new Set([from, to])]
    .filter(Boolean)
    .map((date) => westernDate(parseDate(date)))
    .join("～");
}

function placesOnMap(names: string[], places: Place[]): EntityMapPlace[] {
  return places
    .filter(({ name }) => names.includes(name))
    .map(({ name, lon, lat, scale }) => ({
      name,
      lonLat: [lon, lat] as const,
      scale: placeSchema.shape.scale.parse(scale),
    }))
    .filter(({ lonLat }) => isOnLargestFrame(lonLat));
}

async function loadLiveGosho(client: PrismaClient) {
  const [rows, readingsByGosho] = await Promise.all([
    client.gosho.findMany({
      where: { retiredAt: null },
      orderBy: [{ writtenSortDate: "asc" }, { id: "asc" }],
      select: {
        id: true,
        title: true,
        aliases: true,
        recipient: true,
        volume: true,
        firstPage: true,
        lastPage: true,
        writtenText: true,
        writtenSortDate: true,
        writtenPrecision: true,
        writtenLeapMonth: true,
      },
    }),
    loadLiveReadingsByGosho(client),
  ]);
  return rows.map((row) => ({
    ...row,
    readings: readingsByGosho.get(row.id) ?? [],
  }));
}

type LiveGosho = Awaited<ReturnType<typeof loadLiveGosho>>[number];

function goshoItem(gosho: LiveGosho): GoshoItem {
  return {
    goshoId: gosho.id,
    title: gosho.title,
    written: writtenSchema.parse({
      text: gosho.writtenText,
      sortDate: gosho.writtenSortDate,
      precision: gosho.writtenPrecision,
      leapMonth: gosho.writtenLeapMonth,
    }),
    recipient: gosho.recipient,
    volume: gosho.volume,
    firstPage: gosho.firstPage,
    current: false,
    note: null,
  };
}

export async function loadEntity(
  client: PrismaClient,
  { kind, name }: EntityRef,
): Promise<EntityView | null> {
  const page = await client.entityPage.findUnique({
    where: { kind_name: { kind, name } },
  });
  if (!page) return null;
  const blocks = figureBlockSchema.array().parse(page.blocks);

  const [liveGosho, places, people, events] = await Promise.all([
    loadLiveGosho(client),
    client.place.findMany(),
    client.person.findMany(),
    client.event.findMany({ where: { name: { in: [EXILE_EVENT, name] } } }),
  ]);
  const homesOf = new Map(
    people.map((person) => [
      person.name,
      homeSchema.array().parse(person.homes),
    ]),
  );
  const residentRefs =
    kind === "place"
      ? [...homesOf].flatMap(([person, homes]): EntityRef[] =>
          homes.some(({ place }) => place === name)
            ? [{ kind: "person", name: person }]
            : [],
        )
      : [];
  const blockRefs = entityRefsInBlocks(blocks);
  const [entities, residents] = await Promise.all([
    loadEntityBriefs(client, blockRefs),
    loadEntityBriefs(client, residentRefs),
  ]);

  const homes = (kind === "person" && homesOf.get(name)) || [];
  const stays =
    kind === "place"
      ? staySchema
          .array()
          .parse(places.find((place) => place.name === name)?.stays ?? [])
      : [];
  const event =
    kind === "event" ? events.find((event) => event.name === name) : undefined;
  const exile = events.find((event) => event.name === EXILE_EVENT);

  const placeNames = {
    person: homes.map(({ place }) => place),
    place: [name],
    event: event?.place ? [event.place] : [],
  }[kind];
  const mapPlaces = placesOnMap(placeNames, places);

  const headwords = new Set([
    ...headwordsInEntity(page),
    ...headwordsInBlocks(blocks),
    ...entities.flatMap(headwordsInEntity),
    ...citedHeadwords([...homes, ...stays].map(({ source }) => asTag(source))),
  ]);
  const dictionaryRows = await loadDictionaryRows(client, headwords);

  const itemsOf = (ids: string[]): GoshoItem[] =>
    liveGosho.filter(({ id }) => ids.includes(id)).map(goshoItem);
  const received = itemsOf(page.received);
  const mentioned = itemsOf(page.mentioned);

  return {
    kind,
    name,
    aliases: page.aliases,
    headword: page.headword,
    line: page.line,
    happened: event
      ? {
          when: datesBetween(event.date, event.dateEnd),
          place: mapPlaces[0]?.name ?? null,
        }
      : null,
    facts: page.facts,
    underReview: page.underReview,
    blocks,
    blockSources: sourcesInBlocks(blocks),
    works:
      kind === "person"
        ? received.map((item) => ({ ...item, recipient: "" }))
        : kind === "place"
          ? received
          : mentioned,
    mentions: kind === "event" ? [] : mentioned,
    exile: exile ? { from: exile.date, to: exile.dateEnd || exile.date } : null,
    homes: homes.map((home) => ({
      place: home.place,
      period: datesBetween(home.from, home.to),
      source: asTag(home.source),
    })),
    stays: stays.map((stay) => ({
      text: datesBetween(stay.from, stay.to),
      source: asTag(stay.source),
    })),
    residents,
    mapPlaces,
    related: entityRefSchema.array().parse(page.related),
    entities,
    dictionary: dictionaryViews(
      dictionaryRows,
      new Set(liveGosho.flatMap((g) => [g.title, ...g.aliases])),
    ),
    goshoIndex: goshoIndexOf(liveGosho),
  };
}
