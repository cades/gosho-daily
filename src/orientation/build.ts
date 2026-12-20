import type { FrameId } from "./basemap.generated";
import {
  formatDateShort,
  formatWritten,
  parseDate,
  sourceLabel,
  toYearFraction,
  writtenParts,
} from "./dates";
import type { DateParts } from "./dates";
import { chooseFrame } from "./geo";
import { knownRecipient } from "./recipient";

type Written = {
  text: string;
  sortDate: string | null;
  precision: string;
  leapMonth: boolean;
};

type Stay = { from: string; to: string; source: string };
type Home = { place: string; source: string; from: string; to: string };

export type OrientationPlace = {
  name: string;
  aliases: string[];
  lon: number;
  lat: number;
  scale: "point" | "area";
  stays: Stay[];
};

export type OrientationEvent = {
  name: string;
  label: string;
  date: string;
  dateEnd: string;
  place: string | null;
  withDaishonin: boolean;
  source: string;
};

export type OrientationInput = {
  gosho: {
    id: string;
    title: string;
    number: string | null;
    recipient: string;
    age: string;
    volume: number;
    written: Written;
    writtenAt: { place: string; source: string } | null;
    recipientPeople: string[];
  };
  reading: { seq: number; total: number; pageLabel: string; minutes: number };
  readings: {
    seq: number;
    title: string | null;
    done: boolean;
    outline: { label: string; summary: string; pageLabel: string }[];
  }[];
  places: OrientationPlace[];
  events: OrientationEvent[];
  people: { name: string; homes: Home[] }[];
  others: (Omit<Written, "text"> & {
    id: string;
    title: string;
    href: string;
  })[];
};

export type MapPoint = {
  name: string;
  lonLat: [number, number];
  scale: "point" | "area";
  role: "written" | "sendTo";
  label: string;
  sub: string;
};

export type TimeRow = {
  date: string;
  dateNote?: "（日不詳）" | "（月日不詳）";
  text: string;
  kind: "event" | "stay" | "gosho" | "current";
  href?: string;
  note?: string;
};

export type OrientationCard =
  | {
      kind: "about";
      number: string | null;
      recipient: string | null;
      written: { western: string | null; era: string } | null;
      age: string | null;
      place: string | null;
      today: { label: string; pages: string } | null;
    }
  | {
      kind: "progress";
      total: number;
      current: number;
      done: boolean[];
      previous: {
        title: string;
        labels: string[];
        lastLabel: string;
        lastSummary: string;
      } | null;
      todayLabels: string[];
    }
  | {
      kind: "map";
      title: "在哪裡寫的" | "在哪裡寫的・寄到哪裡";
      frame: FrameId;
      points: MapPoint[];
      sendTo: string[];
      sources: string[];
    }
  | {
      kind: "time";
      band: { label: string; from: number; to: number } | null;
      marker: number;
      rows: TimeRow[];
      moreThisYear: number;
      sources: string[];
    }
  | { kind: "path"; stations: { label: string; pages: string }[] };

type CardOf<K extends OrientationCard["kind"]> = Extract<
  OrientationCard,
  { kind: K }
>;

const MISSING_AGES = new Set(["", "-"]);
const MAX_DESTINATIONS = 2;
const MAX_EVENT_ROWS = 5;
const MAX_GOSHO_ROWS = 4;
const WINDOW_YEARS = 2;

function unique(items: string[]): string[] {
  return [...new Set(items)];
}

function fraction(date: string): number {
  return toYearFraction(parseDate(date));
}

function partsEnd(d: DateParts): number {
  if (d.day !== null) return toYearFraction(d) + 1 / 365;
  if (d.month !== null) return d.year + d.month / 12;
  return d.year + 1;
}

function unitEnd(date: string): number {
  return partsEnd(parseDate(date));
}

function covers(from: string, to: string, at: number): boolean {
  const start = from ? fraction(from) : -Infinity;
  const end = to ? unitEnd(to) : Infinity;
  return start <= at && at < end;
}

function lonLatOf(place: OrientationPlace): [number, number] {
  return [place.lon, place.lat];
}

function findPlace(
  places: OrientationPlace[],
  name: string,
): OrientationPlace | undefined {
  return (
    places.find((p) => p.name === name) ??
    places.find((p) => p.aliases.includes(name))
  );
}

function aboutCard(input: OrientationInput): CardOf<"about"> {
  const { gosho, reading } = input;
  const minutes = `約 ${reading.minutes} 分鐘`;
  return {
    kind: "about",
    number: gosho.number,
    recipient: knownRecipient(gosho.recipient),
    written: formatWritten(gosho.written),
    age: MISSING_AGES.has(gosho.age.trim()) ? null : gosho.age.trim(),
    place: gosho.writtenAt?.place ?? null,
    today: {
      label:
        reading.total === 1
          ? `整篇讀完・${minutes}`
          : `第 ${reading.seq} 段／共 ${reading.total} 段・${minutes}`,
      pages: reading.pageLabel,
    },
  };
}

function progressCard(input: OrientationInput): CardOf<"progress"> {
  const current = input.reading.seq;
  const previous = input.readings.find((r) => r.seq === current - 1);
  const today = input.readings.find((r) => r.seq === current);
  const last = previous?.outline.at(-1);
  return {
    kind: "progress",
    total: input.reading.total,
    current,
    done: input.readings.map((r) => r.seq <= current && r.done),
    previous:
      previous && last
        ? {
            title: previous.title ?? `第 ${previous.seq} 段`,
            labels: previous.outline.map((o) => o.label),
            lastLabel: last.label,
            lastSummary: last.summary,
          }
        : null,
    todayLabels: today?.outline.map((o) => o.label) ?? [],
  };
}

function pathCard(input: OrientationInput): CardOf<"path"> | null {
  const today = input.readings.find((r) => r.seq === input.reading.seq);
  const stations = (today?.outline ?? []).map((o) => ({
    label: o.label,
    pages: o.pageLabel,
  }));
  return stations.length > 0 ? { kind: "path", stations } : null;
}

type Candidate = {
  parts: DateParts;
  at: number;
  end: number;
  row: TimeRow;
  source: string;
};

function findBand(
  input: OrientationInput,
  at: number,
): { label: string; from: string; to: string; source: string } | null {
  const event = input.events.find(
    (e) => e.dateEnd && covers(e.date, e.dateEnd, at),
  );
  if (event)
    return {
      label: event.label,
      from: event.date,
      to: event.dateEnd,
      source: event.source,
    };
  for (const place of input.places) {
    const stay = place.stays.find((s) => covers(s.from, s.to, at));
    if (stay) return { label: place.name, ...stay };
  }
  return null;
}

function candidate(
  date: string,
  text: string,
  kind: "event" | "stay",
  source: string,
): Candidate {
  const parts = parseDate(date);
  return {
    parts,
    at: toYearFraction(parts),
    end: partsEnd(parts),
    row: { date: formatDateShort(parts), text, kind },
    source,
  };
}

function eventCandidates(input: OrientationInput): Candidate[] {
  const candidates: Candidate[] = [];
  for (const event of input.events) {
    candidates.push(candidate(event.date, event.label, "event", event.source));
    if (event.dateEnd)
      candidates.push(
        candidate(event.dateEnd, `${event.label}結束`, "event", event.source),
      );
  }
  for (const place of input.places)
    for (const stay of place.stays)
      candidates.push(
        candidate(stay.from, `移到${place.name}`, "stay", stay.source),
      );
  return candidates;
}

function closestFirst<T extends { at: number }>(items: T[], at: number): T[] {
  return [...items].sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at));
}

function nearest<T extends { at: number }>(
  items: T[],
  at: number,
  count: number,
): T[] {
  return closestFirst(items, at).slice(0, count);
}

function sameMonth(a: DateParts, b: DateParts): boolean {
  return (
    a.month !== null &&
    b.month !== null &&
    a.year === b.year &&
    a.month === b.month &&
    a.leap === b.leap
  );
}

function finerWithin(date: DateParts, period: DateParts): boolean {
  if (date.year !== period.year) return false;
  if (period.month === null) return date.month !== null;
  return (
    period.day === null &&
    date.day !== null &&
    date.month === period.month &&
    date.leap === period.leap
  );
}

function unknownPart(parts: DateParts): NonNullable<TimeRow["dateNote"]> {
  return parts.month === null ? "（月日不詳）" : "（日不詳）";
}

function listWorks<T extends { at: number; parts: DateParts }>(
  works: T[],
  shownDates: DateParts[],
  at: number,
): T[] {
  let listed: T[] = [];
  for (const work of closestFirst(works, at)) {
    if (listed.length === MAX_GOSHO_ROWS) break;
    const shown = [...shownDates, ...listed.map((w) => w.parts)];
    if (shown.some((d) => finerWithin(d, work.parts))) continue;
    listed = listed.filter((w) => !finerWithin(work.parts, w.parts));
    listed.push(work);
  }
  return listed;
}

function sameLetterKey(
  title: string,
  { sortDate, precision, leapMonth }: Omit<Written, "text">,
): string {
  return [title, sortDate, precision, leapMonth].join("|");
}

function timeline(
  input: OrientationInput,
  written: DateParts,
): CardOf<"time"> | null {
  const at = toYearFraction(written);
  const band = findBand(input, at);
  const inWindow = band
    ? (start: number, end: number) =>
        fraction(band.from) <= start && end <= unitEnd(band.to)
    : (start: number) => Math.abs(start - at) <= WINDOW_YEARS;

  const events = nearest(
    eventCandidates(input).filter((c) => inWindow(c.at, c.end)),
    at,
    MAX_EVENT_ROWS,
  );
  if (events.length === 0) return null;

  // The official 御書 lists a few letters twice under the same title and
  // date, such as a fragment in one volume and the fuller text found later
  // in another. Show each such letter once, and not beside itself.
  const seen = new Set([sameLetterKey(input.gosho.title, input.gosho.written)]);
  const others = input.others.flatMap((o) => {
    const key = sameLetterKey(o.title, o);
    if (seen.has(key)) return [];
    seen.add(key);
    const parts = writtenParts(o);
    return parts
      ? [{ ...o, parts, at: toYearFraction(parts), end: partsEnd(parts) }]
      : [];
  });
  const sameMonthWorks = others.filter((o) => sameMonth(o.parts, written));
  const listedWorks = listWorks(
    others.filter((o) => inWindow(o.at, o.end) && !sameMonth(o.parts, written)),
    [...events.map((c) => c.parts), written],
    at,
  );
  const listedIds = new Set(listedWorks.map((o) => o.id));
  const moreThisYear = others.filter(
    (o) =>
      o.parts.year === written.year &&
      !listedIds.has(o.id) &&
      !sameMonth(o.parts, written),
  ).length;

  const current: TimeRow = {
    date: formatDateShort(written),
    text: `〈${input.gosho.title}〉`,
    kind: "current",
  };
  if (sameMonthWorks.length > 0)
    current.note = `同一個月還寫了${sameMonthWorks
      .sort((a, b) => a.at - b.at)
      .map((o) => `〈${o.title}〉`)
      .join("、")}`;

  const placed = [
    ...events,
    ...listedWorks.map((o) => ({
      parts: o.parts,
      at: o.at,
      row: {
        date: formatDateShort(o.parts),
        text: `〈${o.title}〉`,
        kind: "gosho" as const,
        href: o.href,
      },
    })),
    { parts: written, at, row: current },
  ];
  const rows = placed
    .sort((a, b) => a.at - b.at)
    .map(({ parts, row }) =>
      placed.some((p) => finerWithin(p.parts, parts))
        ? { ...row, dateNote: unknownPart(parts) }
        : row,
    );

  const chronological = [...events].sort((a, b) => a.at - b.at);
  return {
    kind: "time",
    band: band && {
      label: band.label,
      from: fraction(band.from),
      to: fraction(band.to),
    },
    marker: at,
    rows,
    moreThisYear,
    sources: unique(
      [
        ...(band ? [band.source] : []),
        ...chronological.map((c) => c.source),
      ].map(sourceLabel),
    ),
  };
}

type Destination = { point: MapPoint; people: string[]; sources: string[] };

function destinations(
  input: OrientationInput,
  writtenPlace: OrientationPlace,
  written: DateParts | null,
): Destination[] {
  const at = written && toYearFraction(written);
  const byPlace = new Map<string, Destination>();
  for (const name of input.gosho.recipientPeople) {
    const person = input.people.find((p) => p.name === name);
    const home = person?.homes.find((h) =>
      !h.from && !h.to ? true : at !== null && covers(h.from, h.to, at),
    );
    const place = home && findPlace(input.places, home.place);
    if (!home || !place || place.name === writtenPlace.name) continue;
    const existing = byPlace.get(place.name);
    if (existing) {
      existing.people.push(name);
      existing.sources.push(home.source);
      existing.point.label = `寄到 ${existing.people.join("、")}`;
      continue;
    }
    if (byPlace.size === MAX_DESTINATIONS) continue;
    byPlace.set(place.name, {
      point: {
        name: place.name,
        lonLat: lonLatOf(place),
        scale: place.scale,
        role: "sendTo",
        label: `寄到 ${name}`,
        sub: place.scale === "area" ? `${place.name}一帶` : place.name,
      },
      people: [name],
      sources: [home.source],
    });
  }
  return [...byPlace.values()];
}

function mapCard(
  input: OrientationInput,
  written: DateParts | null,
): CardOf<"map"> | null {
  const writtenAt = input.gosho.writtenAt;
  const writtenPlace = writtenAt && findPlace(input.places, writtenAt.place);
  if (!writtenAt || !writtenPlace) return null;

  const writtenPoint: MapPoint = {
    name: writtenPlace.name,
    lonLat: lonLatOf(writtenPlace),
    scale: writtenPlace.scale,
    role: "written",
    label: writtenPlace.name,
    sub: "本篇在這裡執筆",
  };
  const sources = [writtenAt.source];

  const sendTo = destinations(input, writtenPlace, written);
  if (sendTo.length > 0) {
    const points = [writtenPoint, ...sendTo.map((d) => d.point)];
    return {
      kind: "map",
      title: "在哪裡寫的・寄到哪裡",
      frame: chooseFrame(points.map((p) => p.lonLat)).id,
      points,
      sendTo: sendTo.flatMap((d) => d.people),
      sources: unique(
        [...sources, ...sendTo.flatMap((d) => d.sources)].map(sourceLabel),
      ),
    };
  }

  return {
    kind: "map",
    title: "在哪裡寫的",
    frame: chooseFrame([writtenPoint.lonLat]).id,
    points: [writtenPoint],
    sendTo: [],
    sources: unique(sources.map(sourceLabel)),
  };
}

export function buildOrientation(input: OrientationInput): OrientationCard[] {
  const written = writtenParts(input.gosho.written);
  const time = written ? timeline(input, written) : null;
  const map = mapCard(input, written);
  const cards =
    input.reading.total === 1
      ? [aboutCard(input), map, time, pathCard(input)]
      : [aboutCard(input), progressCard(input), map, time];
  return cards.filter((c): c is OrientationCard => c !== null);
}
