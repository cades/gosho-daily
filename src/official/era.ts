import type { ContentGosho } from "~/gosho-db/content";

// Japanese eras of Nichiren Daishonin's lifetime, by the Western year in
// which each began. The year of an era is counted from 1 (元年).
const ERAS: Record<string, number> = {
  貞應: 1222,
  元仁: 1224,
  嘉祿: 1225,
  安貞: 1227,
  寬喜: 1229,
  貞永: 1232,
  天福: 1233,
  文曆: 1234,
  嘉禎: 1235,
  曆仁: 1238,
  延應: 1239,
  仁治: 1240,
  寬元: 1243,
  寶治: 1247,
  建長: 1249,
  康元: 1256,
  正嘉: 1257,
  正元: 1259,
  文應: 1260,
  弘長: 1261,
  文永: 1264,
  建治: 1275,
  弘安: 1278,
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Turns the date the site prints, such as 文永9年3月20日, into the sort key
 * the app uses (1272-03-20). Months and days stay as written (the old lunar
 * calendar), the same way the book lists them; only the year is converted.
 */
export function writtenFrom(text: string | null): ContentGosho["written"] {
  const raw = text?.trim() ?? "";
  const match = raw.match(
    /^(\S{2})(元|\d+)年(?:(閏)?(\d+)月(?:(\d+)日)?)?/,
  );
  const start = match ? ERAS[match[1]!] : undefined;
  if (!match || start === undefined)
    return { text: raw, sortDate: null, precision: "unknown", leapMonth: false };
  const year = start + (match[2] === "元" ? 1 : Number(match[2])) - 1;
  const month = match[4] ? Number(match[4]) : null;
  const day = match[5] ? Number(match[5]) : null;
  return {
    text: raw,
    sortDate:
      month === null
        ? String(year)
        : day === null
          ? `${year}-${pad(month)}`
          : `${year}-${pad(month)}-${pad(day)}`,
    precision: day !== null ? "day" : month !== null ? "month" : "year",
    leapMonth: match[3] === "閏",
  };
}
