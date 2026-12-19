import { type PrismaClient } from "~/gosho-db";
import { generateBadgeFile, importBadges } from "~/gosho-db/badges";

import { writtenFrom } from "./era";
import { pageParagraphs } from "./paragraphs";
import {
  type GoshoPage,
  type GoshoPageId,
  VOLUMES,
  goshoPageUrl,
  parseGoshoPage,
  volumeNumber,
} from "./sgilibrary";

/**
 * Fetches the 御書 from cht.sgilibrary.org into the owner's own D1, a few
 * pages each minute from the Cron Trigger, so that the text never ships in
 * this repository. It walks the book page by page and remembers where it
 * stopped, so a run cut short simply goes on next minute.
 */

const STATE_KEY = "officialFetch";

export const FETCH_DEFAULTS = {
  /** Free Workers get little CPU per run; parsing a page costs about 1 ms. */
  pagesPerRun: 5,
  /** Be polite to the site: at most one request a second. */
  delayMs: 1_000,
  /** After a failed request, wait this long before trying again. */
  retryAfterMs: 10 * 60_000,
};

export type FetchState =
  | { status: "running"; next: GoshoPageId; pagesDone: number; retryAt?: number }
  | { status: "done"; pagesDone: number; finishedAt: string };

export type FetchText = (url: string) => Promise<string>;

export type FetchStepResult =
  | { action: "done" }
  | { action: "waiting"; until: number }
  | { action: "fetched"; pages: number; state: FetchState }
  | { action: "failed"; error: string; state: FetchState };

const START: FetchState = {
  status: "running",
  next: { volume: VOLUMES[0], page: 1 },
  pagesDone: 0,
};

export async function readFetchState(
  client: Pick<PrismaClient, "setting">,
): Promise<FetchState> {
  const row = await client.setting.findUnique({ where: { key: STATE_KEY } });
  return row ? (JSON.parse(row.value) as FetchState) : START;
}

async function saveFetchState(
  client: Pick<PrismaClient, "setting">,
  state: FetchState,
): Promise<void> {
  const value = JSON.stringify(state);
  await client.setting.upsert({
    where: { key: STATE_KEY },
    create: { key: STATE_KEY, value },
    update: { value },
  });
}

const goshoIdOf = (page: GoshoPage) =>
  page.number ?? `v${volumeNumber(page.volume)}p${page.letterRange.first}`;
const routeIdOf = (volume: string) => `volume-${volumeNumber(volume)}`;
const routeTitleOf = (volume: string) =>
  volume === "別冊" ? "別冊，照頁序" : `第 ${volume} 冊，照頁序`;

/** Writes one page: its gosho, its paragraphs, and when the gosho ends there, its readings. */
async function savePage(client: PrismaClient, page: GoshoPage): Promise<void> {
  const goshoId = goshoIdOf(page);
  const volume = volumeNumber(page.volume);
  const written = writtenFrom(page.date);
  const gosho = {
    number: page.number,
    title: page.title,
    volume,
    firstPage: page.letterRange.first,
    lastPage: page.letterRange.last,
    writtenText: written.text,
    writtenSortDate: written.sortDate,
    writtenPrecision: written.precision,
    writtenLeapMonth: written.leapMonth,
    age: page.age ?? "",
    recipient: page.recipient ?? "",
    links: [
      {
        title: "官網原文",
        url: goshoPageUrl({ volume: page.volume, page: page.letterRange.first }),
      },
    ],
    status: "APPROVED" as const,
    retiredAt: null,
  };
  await client.gosho.upsert({
    where: { id: goshoId },
    create: {
      id: goshoId,
      aliases: [],
      summary: "",
      background: "",
      outline: [],
      terms: [],
      sutraQuotes: [],
      ...gosho,
    },
    update: gosho,
  });

  const firstOrder =
    (await client.paragraph.count({
      where: { goshoId, page: { lt: page.page } },
    })) + 1;
  const paragraphs = pageParagraphs(page.classical, page.vernacular);
  for (const [index, text] of paragraphs.entries()) {
    const id = `${volume}-${page.page}-${index + 1}`;
    const data = {
      goshoId,
      order: firstOrder + index,
      volume,
      page: page.page,
      pages: [page.page],
      ...text,
    };
    await client.paragraph.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  }

  if (page.page >= page.letterRange.last) await saveReadings(client, goshoId, page.volume);
}

/** One reading for each page of a gosho, added to its volume's route in page order. */
async function saveReadings(
  client: PrismaClient,
  goshoId: string,
  volumeLabel: string,
): Promise<void> {
  const paragraphs = await client.paragraph.findMany({
    where: { goshoId },
    orderBy: { order: "asc" },
    select: { id: true, page: true },
  });
  const byPage = new Map<number, string[]>();
  for (const p of paragraphs)
    byPage.set(p.page, [...(byPage.get(p.page) ?? []), p.id]);

  const routeId = routeIdOf(volumeLabel);
  await client.route.upsert({
    where: { id: routeId },
    create: {
      id: routeId,
      title: routeTitleOf(volumeLabel),
      description: "照《御書文白並列本》的頁序，一天讀一頁。",
      position: volumeNumber(volumeLabel),
    },
    update: {},
  });

  for (const [seq, [page, ids]] of [...byPage.entries()].entries()) {
    const id = `${goshoId}@${ids[0]}`;
    const data = {
      goshoId,
      seq: seq + 1,
      title: null,
      firstParagraphId: ids[0]!,
      lastParagraphId: ids[ids.length - 1]!,
      paragraphIds: ids,
      pageCount: 1,
      retiredAt: null,
    };
    await client.reading.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
    // One reading per page, so the page number orders the route.
    await client.routeItem.upsert({
      where: { routeId_position: { routeId, position: page } },
      create: { routeId, position: page, readingId: id },
      update: { readingId: id },
    });
  }
}

/** Badges for what was fetched: volumes, long gosho, counts and practice. */
async function saveBadges(client: PrismaClient, now: Date): Promise<void> {
  const [gosho, routes] = await Promise.all([
    client.gosho.findMany({
      where: { retiredAt: null },
      select: { id: true, title: true, volume: true, readings: { select: { id: true } } },
    }),
    client.route.findMany({ where: { retiredAt: null }, select: { id: true, title: true } }),
  ]);
  await importBadges(client, generateBadgeFile({ gosho, routes }), now);
}

function nextVolumeStart(volume: string): GoshoPageId | null {
  const index = VOLUMES.indexOf(volume as (typeof VOLUMES)[number]);
  const next = VOLUMES[index + 1];
  return next ? { volume: next, page: 1 } : null;
}

export async function fetchStep(
  client: PrismaClient,
  fetchText: FetchText,
  now: Date,
  options: Partial<typeof FETCH_DEFAULTS> & { sleep?: (ms: number) => Promise<void> } = {},
): Promise<FetchStepResult> {
  const opts = { ...FETCH_DEFAULTS, ...options };
  const sleep = options.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  let state = await readFetchState(client);
  if (state.status === "done") return { action: "done" };
  if (state.retryAt && state.retryAt > now.getTime())
    return { action: "waiting", until: state.retryAt };

  let pages = 0;
  for (let i = 0; i < opts.pagesPerRun && state.status === "running"; i++) {
    if (i > 0) await sleep(opts.delayMs);
    const at: GoshoPageId = state.next;
    let page: GoshoPage | null;
    try {
      page = parseGoshoPage(await fetchText(goshoPageUrl(at)));
    } catch (error) {
      state = { ...state, retryAt: now.getTime() + opts.retryAfterMs };
      await saveFetchState(client, state);
      return {
        action: "failed",
        error: error instanceof Error ? error.message : String(error),
        state,
      };
    }

    // A page with no text (front matter, a missing page) is skipped. The
    // end of a volume shows as "no data", or as no next page.
    if (page?.title) await savePage(client, page);
    const next =
      page?.next && page.next.volume === at.volume && page.next.page > at.page
        ? page.next
        : nextVolumeStart(at.volume);
    pages += 1;
    state = next
      ? { status: "running", next, pagesDone: state.pagesDone + 1 }
      : { status: "done", pagesDone: state.pagesDone + 1, finishedAt: now.toISOString() };
    if (state.status === "done") await saveBadges(client, now);
    await saveFetchState(client, state);
  }
  return { action: "fetched", pages, state };
}
