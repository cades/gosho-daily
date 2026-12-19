"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { readingHref } from "~/content/labels";
import { PanelDialog } from "~/reading/components/PanelDialog";

import { BadgeStamp } from "./BadgeStamp";
import {
  type BadgeEntry,
  SERIES_SECTIONS,
  collapsedLong,
  nearlyThere,
} from "./book";
import type { BadgeSeries } from "./faces";

type Open = (entry: BadgeEntry) => void;

const DETAIL_HEADING = "badge-detail-heading";

const percent = ({ done, target }: BadgeEntry["progress"]) =>
  `${Math.min(100, Math.max(0, (done / target) * 100))}%`;

function ProgressBar({
  entry,
  className,
}: {
  entry: BadgeEntry;
  className: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden rounded-full bg-border ${className}`}
    >
      <div
        className="h-full rounded-full bg-ring-xin"
        style={{ width: percent(entry.progress) }}
      />
    </div>
  );
}

function NearlyThere({
  entries,
  onOpen,
}: {
  entries: BadgeEntry[];
  onOpen: Open;
}) {
  const picks = nearlyThere(entries, 3);
  if (picks.length === 0) return null;
  return (
    <section className="mt-6">
      <h2 className="font-serif text-base font-bold text-foreground">
        快要蓋到
      </h2>
      <ul className="mt-2 grid grid-cols-3 gap-1">
        {picks.map((entry) => (
          <li key={entry.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onOpen(entry)}
              className="flex w-full flex-col items-center gap-0.5 rounded-lg py-1 text-center hover:bg-muted"
            >
              <BadgeStamp
                id={entry.id}
                face={entry.face}
                date={null}
                size={84}
              />
              <span className="break-words font-serif text-xs text-foreground">
                {entry.title}
              </span>
              <ProgressBar entry={entry} className="mt-0.5 h-1 w-16" />
              <span className="text-[11px] text-accent">{entry.remaining}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StampTile({ entry, onOpen }: { entry: BadgeEntry; onOpen: Open }) {
  const wide = entry.face.shape === "fan";
  const size = wide ? 150 : 96;
  const repeats =
    entry.repeat && entry.repeat.count >= 2 ? entry.repeat.count : null;
  return (
    <li className={wide ? "w-full" : "w-1/3 min-w-0 px-0.5"}>
      <button
        type="button"
        onClick={() => onOpen(entry)}
        className="flex w-full flex-col items-center gap-0.5 rounded-lg py-1 text-center hover:bg-muted"
      >
        <span className={`relative block ${wide ? "size-[150px]" : "size-24"}`}>
          <BadgeStamp
            id={entry.id}
            face={entry.face}
            date={entry.earnedOn}
            size={size}
          />
          {repeats && (
            <span className="absolute -bottom-0.5 -right-1 rounded-full bg-foreground px-1.5 text-[11px] font-bold text-background">
              ×{repeats}
            </span>
          )}
        </span>
        <span
          className={`break-words font-serif text-xs ${entry.earnedOn ? "text-foreground" : "text-muted-foreground"}`}
        >
          {entry.title}
        </span>
      </button>
    </li>
  );
}

function StampGrid({
  entries,
  onOpen,
}: {
  entries: BadgeEntry[];
  onOpen: Open;
}) {
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-y-3">
      {entries.map((entry) => (
        <StampTile key={entry.id} entry={entry} onOpen={onOpen} />
      ))}
    </ul>
  );
}

function LongStamps({
  entries,
  onOpen,
}: {
  entries: BadgeEntry[];
  onOpen: Open;
}) {
  const [expanded, setExpanded] = useState(false);
  const { shown, hidden } = collapsedLong(entries);
  const Chevron = expanded ? ChevronUp : ChevronDown;
  return (
    <>
      <StampGrid entries={expanded ? entries : shown} onOpen={onOpen} />
      {hidden > 0 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="mx-auto mt-2 flex items-center gap-1 rounded-md px-2 py-1 text-sm text-ring-xue hover:bg-muted"
        >
          {expanded ? "收起來" : `再看 ${hidden} 個`}
          <Chevron aria-hidden="true" className="size-4" />
        </button>
      )}
    </>
  );
}

function SeriesSection({
  series,
  title,
  subtitle,
  entries,
  onOpen,
}: {
  series: BadgeSeries;
  title: string;
  subtitle: string;
  entries: BadgeEntry[];
  onOpen: Open;
}) {
  const earned = entries.filter((entry) => entry.earnedOn !== null).length;
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0">
          <span className="font-serif text-base font-bold text-foreground">
            {title}
          </span>
          <span className="ml-1.5 text-xs text-muted-foreground">
            {subtitle}
          </span>
        </h2>
        <span className="shrink-0 text-xs text-muted-foreground">
          {earned}／{entries.length}
        </span>
      </div>
      {series === "long" ? (
        <LongStamps entries={entries} onOpen={onOpen} />
      ) : (
        <StampGrid entries={entries} onOpen={onOpen} />
      )}
    </section>
  );
}

function EarnedLines({ entry }: { entry: BadgeEntry }) {
  const { earnedOn, repeat } = entry;
  if (!repeat) return <p className="mt-3 text-sm">{earnedOn} 蓋上</p>;
  return (
    <div className="mt-3 space-y-0.5 text-sm">
      <p>第一次：{earnedOn}</p>
      {repeat.count >= 2 && repeat.lastOn && (
        <p>
          一共 {repeat.count} 天，最近一次 {repeat.lastOn}
        </p>
      )}
    </div>
  );
}

function BadgeDetail({ entry }: { entry: BadgeEntry }) {
  return (
    <div className="flex flex-col items-center text-center">
      <BadgeStamp
        id={entry.id}
        face={entry.face}
        date={entry.earnedOn}
        size={180}
      />
      <h2
        id={DETAIL_HEADING}
        className="mt-3 font-serif text-xl font-bold text-foreground"
      >
        {entry.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{entry.description}</p>
      {entry.earnedOn !== null && <EarnedLines entry={entry} />}
      {entry.progressLine && (
        <>
          <ProgressBar entry={entry} className="mt-4 h-2 w-56 max-w-full" />
          <p className="mt-2 text-sm">{entry.progressLine}</p>
        </>
      )}
      {entry.nextReadingId && (
        <Link
          href={readingHref(entry.nextReadingId)}
          className="mt-5 flex w-full items-center justify-center rounded-full bg-foreground py-2.5 text-sm font-semibold text-background"
        >
          讀下一段
        </Link>
      )}
    </div>
  );
}

export function BadgeBook({ entries }: { entries: BadgeEntry[] }) {
  const [opened, setOpened] = useState<BadgeEntry | null>(null);
  return (
    <>
      <NearlyThere entries={entries} onOpen={setOpened} />
      {SERIES_SECTIONS.map(({ series, title, subtitle }) => (
        <SeriesSection
          key={series}
          series={series}
          title={title}
          subtitle={subtitle}
          entries={entries.filter((entry) => entry.series === series)}
          onOpen={setOpened}
        />
      ))}
      <PanelDialog
        open={opened !== null}
        onClose={() => setOpened(null)}
        labelledBy={DETAIL_HEADING}
      >
        {opened && <BadgeDetail entry={opened} />}
      </PanelDialog>
    </>
  );
}
