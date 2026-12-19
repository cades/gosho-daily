// Reads one page of the 御書 on cht.sgilibrary.org. Adapted from
// sgi-sources (MIT, https://github.com/cades/sgi-sources), which keeps the
// parser checked against the real site.
import { type HTMLElement, dashToNull, inlineText, parse, textOf } from "./html";

export const SGILIBRARY_ORIGIN = "https://cht.sgilibrary.org";

/** The volumes of 御書文白並列本 in reading order; 別冊 is stored as 7. */
export const VOLUMES = ["1", "2", "3", "4", "5", "6", "別冊"] as const;
export type VolumeLabel = (typeof VOLUMES)[number];

export type GoshoPageId = { volume: string; page: number };

export type GoshoPage = GoshoPageId & {
  number: string | null;
  title: string;
  date: string | null;
  age: string | null;
  recipient: string | null;
  classical: string;
  vernacular: string;
  letterRange: { first: number; last: number };
  next: GoshoPageId | null;
};

export const goshoPageUrl = ({ volume, page }: GoshoPageId) =>
  `${SGILIBRARY_ORIGIN}/letter_detail/${page}?volumes=${encodeURIComponent(volume)}`;

const USER_AGENT = "gosho-daily (a personal, self-hosted reading app)";

export async function readFromSite(url: string): Promise<string> {
  const response = await fetch(url, { headers: { "user-agent": USER_AGENT } });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

export function volumeNumber(volume: string): number {
  return volume === "別冊" ? 7 : Number(volume);
}

const isNotFound = (root: HTMLElement) =>
  root
    .querySelectorAll("p.title")
    .some((element) => inlineText(element) === "目前暫無資料");

function parseGoshoLocation(label: string): GoshoPageId | null {
  const match = label.match(
    /(?:第\s*(\S+?)\s*冊|(別冊))\s*，\s*第\s*(\d+)\s*頁/,
  );
  if (!match) return null;
  return { volume: (match[1] ?? match[2])!, page: Number(match[3]) };
}

function parseGoshoHref(href: string): GoshoPageId | null {
  const match = href.match(/\/letter_detail\/(\d+)\?(?:.*&)?volumes=([^&]+)/);
  if (!match) return null;
  return { volume: decodeURIComponent(match[2]!), page: Number(match[1]) };
}

/** Detail pages put navigation in `onclick="location.href='…'"` buttons, keyed here by their label. */
function navigationButtons(root: HTMLElement): Map<string, string> {
  const buttons = new Map<string, string>();
  for (const button of root.querySelectorAll("button[onclick]")) {
    const href = button
      .getAttribute("onclick")
      ?.match(/location\.href='([^']+)'/)?.[1];
    if (href) buttons.set(inlineText(button), href);
  }
  return buttons;
}

function tableRowCells(root: HTMLElement, selector: string): string[] {
  const row = root
    .querySelectorAll(`${selector} tr`)
    .find((tr) => tr.querySelector("td"));
  return row ? row.querySelectorAll("td").map(inlineText) : [];
}

export function parseGoshoPage(html: string): GoshoPage | null {
  const root = parse(html);
  if (isNotFound(root)) return null;
  const location = parseGoshoLocation(
    inlineText(root.querySelector(".pagetxt")),
  );
  if (!location) return null;

  const buttons = navigationButtons(root);
  const navTarget = (label: string) =>
    parseGoshoHref(buttons.get(label) ?? "");
  const [, date = "", age = "", recipient = ""] = tableRowCells(
    root,
    ".booktable",
  );

  return {
    ...location,
    number:
      inlineText(root.querySelector(".bigtitle .smallt")).match(
        /\((\w+)\)/,
      )?.[1] ?? null,
    title: inlineText(root.querySelector(".bigtitle .readtitle")),
    date: dashToNull(date),
    age: dashToNull(age),
    recipient: dashToNull(recipient),
    classical: textOf(root.querySelector(".texttospeak1")),
    vernacular: textOf(root.querySelector(".texttospeak2")),
    letterRange: {
      first: navTarget("本篇的第一頁")?.page ?? location.page,
      last: navTarget("本篇的最後一頁")?.page ?? location.page,
    },
    next: navTarget("下一頁"),
  };
}

/** The label for a volume number as stored (7 is 別冊). */
export const volumeLabel = (volume: number): string => (volume === 7 ? "別冊" : String(volume));

/** The official page for a page of the 御書, by stored volume number. */
export const officialPageUrl = (volume: number, page: number) =>
  goshoPageUrl({ volume: volumeLabel(volume), page });
