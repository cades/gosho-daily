"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import type { ReactNode } from "react";
import { entityHref } from "~/content/labels";
import { FigureSheets, useFigureSheets } from "~/figures/FigureSheets";
import { GoshoRow } from "~/figures/GoshoRow";
import type { GoshoItem } from "~/figures/GoshoRow";
import { FigureBlocks } from "~/figures/blocks";
import { ExternalLink } from "~/reading/components/ExternalLinks";
import { Markdown } from "~/reading/components/Markdown";
import { SourceProvider, useSources } from "~/reading/components/SourceContext";

import type { EntityKind } from "~/gosho-db/content";

import { UnderReviewNote } from "~/components/UnderReviewNote";
import { BackLink } from "~/components/shell/BackLink";

import { EntityMap } from "./EntityMap";
import { GoshoSquares } from "./GoshoSquares";
import { SourceLine } from "./SourceLine";
import { groupByYear, squaresByYear } from "./goshoYears";
import type { EntityView } from "./load";

const MENTIONS_ON_PAGE = 10;
const MOST_WORKS_LISTED = 3;

const rowButtonClass =
  "flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm text-muted-foreground hover:text-foreground";
const linkRowClass =
  "flex min-h-11 w-full items-center justify-between gap-3 rounded-[10px] bg-figure-fill px-3 py-2 text-left text-[0.9375rem] hover:text-accent";

function Card({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="mb-4 break-inside-avoid rounded-xl border border-border bg-card p-4"
    >
      <h2
        id={titleId}
        className="mb-2 text-balance font-serif text-[1.0625rem] font-bold leading-[1.4]"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function GoshoRows({ items }: { items: GoshoItem[] }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <GoshoRow key={item.goshoId} item={item} />
      ))}
    </ul>
  );
}

function SeeAllButton({ title, items }: { title: string; items: GoshoItem[] }) {
  const { openGoshoList } = useFigureSheets();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() =>
        openGoshoList({ title, groups: groupByYear(items), partial: false })
      }
      className={`${rowButtonClass} mt-2 -mb-2 border-t border-border`}
    >
      看全部 {items.length} 篇
      <ChevronRight aria-hidden="true" className="size-4" />
    </button>
  );
}

function worksTitle(kind: EntityKind, name: string): string {
  return {
    person: `標示寫給${name}的御書`,
    place: `在${name}執筆的御書`,
    event: `提到${name}的御書`,
  }[kind];
}

function WorksCard({ view }: { view: EntityView }) {
  const { kind, name, works, exile } = view;
  if (works.length === 0) return null;
  const title = worksTitle(kind, name);
  const { columns, duringExile, undated } = squaresByYear(works, exile);
  const hasSquares = undated < works.length;
  return (
    <Card title={title}>
      <p>
        <span className="font-serif text-[2.125rem] font-bold leading-[1.1] tabular-nums">
          {works.length}
        </span>{" "}
        篇
        {duringExile > 0 && (
          <>
            ，{duringExile === works.length ? "" : "其中 "}
            <b className="text-accent">
              {duringExile === works.length ? "全部" : `${duringExile} 篇`}
            </b>
            寫於佐渡流罪期間
          </>
        )}
      </p>
      {kind === "person" && (
        <p className="mt-1 text-pretty text-[0.8125rem] leading-relaxed text-muted-foreground">
          依《御書文白並列本》和大詞典的標示，有的篇另有說法。
        </p>
      )}
      {hasSquares && <GoshoSquares columns={columns} />}
      <p className="mt-2 text-pretty text-[0.8125rem] leading-relaxed text-muted-foreground">
        {hasSquares && "一格是一篇，照執筆年份排。"}
        {undated > 0 &&
          `年份不詳 ${undated} 篇${hasSquares ? "，沒有畫" : ""}。`}
      </p>
      {works.length <= MOST_WORKS_LISTED ? (
        <div className="-mb-2 mt-2 border-t border-border">
          <GoshoRows items={works} />
        </div>
      ) : (
        <SeeAllButton title={title} items={works} />
      )}
    </Card>
  );
}

function MentionsCard({ view: { name, mentions } }: { view: EntityView }) {
  if (mentions.length === 0) return null;
  const title = `提到${name}的御書`;
  return (
    <Card title={title}>
      <div className={mentions.length > MENTIONS_ON_PAGE ? "" : "-mb-2"}>
        <GoshoRows items={mentions.slice(0, MENTIONS_ON_PAGE)} />
      </div>
      {mentions.length > MENTIONS_ON_PAGE && (
        <SeeAllButton title={title} items={mentions} />
      )}
    </Card>
  );
}

function BlocksCard({
  view: { kind, blocks, blockSources },
}: {
  view: EntityView;
}) {
  const [first, ...rest] = blocks;
  if (!first) return null;
  const heading = "heading" in first ? first.heading : null;
  const headingIsTitle = kind === "person" && heading !== null;
  return (
    <Card title={headingIsTitle ? heading : "圖解"}>
      <div className="flex flex-col gap-3.5">
        <FigureBlocks
          blocks={
            headingIsTitle
              ? [{ ...first, heading: null } as typeof first, ...rest]
              : blocks
          }
        />
      </div>
      <SourceLine sources={blockSources} />
    </Card>
  );
}

function FactsCard({ facts }: { facts: string }) {
  if (!facts.trim()) return null;
  return (
    <Card title="事實">
      <div className="text-[0.9375rem]">
        <Markdown text={facts.trim().replace(/\n+/g, "\n\n")} />
      </div>
    </Card>
  );
}

function HomesCard({ view: { name, homes, mapPlaces } }: { view: EntityView }) {
  if (homes.length === 0) return null;
  return (
    <Card title="住在哪裡">
      <ul>
        {homes.map(({ place, period }) => (
          <li key={`${place}-${period}`} className="text-[0.9375rem]">
            <Link
              href={entityHref({ kind: "place", name: place })}
              className={rowButtonClass}
            >
              <span className="text-[0.9375rem] text-foreground">
                {place}
                {period && (
                  <span className="ml-2 text-[0.8125rem] text-muted-foreground">
                    {period}
                  </span>
                )}
              </span>
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          </li>
        ))}
      </ul>
      {mapPlaces.length > 0 && (
        <EntityMap
          places={mapPlaces}
          caption={name}
          label={`地圖：${name}住在${mapPlaces.map((place) => place.name).join("、")}`}
        />
      )}
      <SourceLine sources={homes.map(({ source }) => source)} />
    </Card>
  );
}

function LocationCard({
  view: { kind, name, mapPlaces },
}: {
  view: EntityView;
}) {
  const [place] = mapPlaces;
  if (kind === "person" || !place) return null;
  const isEvent = kind === "event";
  return (
    <Card title={isEvent ? "發生在哪裡" : "在哪裡"}>
      <EntityMap
        places={mapPlaces}
        caption={isEvent ? name : ""}
        label={
          isEvent ? `地圖：${name}發生在${place.name}` : `地圖：${name}的位置`
        }
      />
      {isEvent && (
        <Link
          href={entityHref({ kind: "place", name: place.name })}
          className={`${rowButtonClass} -mb-2 mt-2`}
        >
          看{place.name}的地點頁
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </Card>
  );
}

function StaysCard({ stays }: { stays: EntityView["stays"] }) {
  if (stays.length === 0) return null;
  return (
    <Card title="大聖人在這裡的時間">
      <ul className="space-y-1 font-serif text-[1.0625rem] font-bold">
        {stays.map(({ text }) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      <SourceLine sources={stays.map(({ source }) => source)} />
    </Card>
  );
}

function ResidentsCard({ residents }: { residents: EntityView["residents"] }) {
  if (residents.length === 0) return null;
  return (
    <Card title="住在這裡的人">
      <ul className="space-y-2">
        {residents.map(({ kind, name, line }) => (
          <li key={name}>
            <Link href={entityHref({ kind, name })} className={linkRowClass}>
              <span>
                {name}
                {line && (
                  <span className="block text-[0.8125rem] text-foreground/75">
                    {line}
                  </span>
                )}
              </span>
              <ChevronRight aria-hidden="true" className="size-4 text-accent" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function FurtherCard({ view: { headword, related } }: { view: EntityView }) {
  const { dictionary, openTerm } = useSources();
  const [entry] = (headword && dictionary[headword]) || [];
  if (!entry && related.length === 0) return null;
  return (
    <Card title="再往下查">
      {headword && entry && (
        <div className="space-y-2">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => openTerm(headword)}
            className={linkRowClass}
          >
            大詞典「{headword}」
            <span className="shrink-0 text-[0.8125rem] text-foreground/75">
              看全文
            </span>
          </button>
          <ExternalLink href={entry.url} className={linkRowClass}>
            到大詞典看原文
          </ExternalLink>
        </div>
      )}
      {related.length > 0 && (
        <>
          <h3 className="mb-2 mt-4 text-sm text-muted-foreground">
            事實裡寫到的人、地、事
          </h3>
          <ul className="flex flex-wrap gap-2">
            {related.map((ref) => (
              <li key={`${ref.kind}-${ref.name}`}>
                <Link
                  href={entityHref(ref)}
                  className="inline-flex min-h-11 items-center rounded-full border border-border px-3.5 text-sm hover:border-accent hover:text-accent"
                >
                  {ref.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function EntityHeader({ view }: { view: EntityView }) {
  const { name, line, happened, aliases, underReview } = view;
  return (
    <header className="mt-2">
      <h1 className="font-serif text-2xl font-bold leading-snug">{name}</h1>
      {line && <p className="mt-1 text-lg text-muted-foreground">{line}</p>}
      {happened && !line && (
        <p className="mt-1 text-lg text-muted-foreground">
          {happened.when}
          {happened.place && (
            <>
              ，<span className="inline-block">{happened.place}</span>
            </>
          )}
        </p>
      )}
      {aliases.length > 0 && (
        <p className="mt-1.5 text-sm text-muted-foreground">
          也稱{aliases.join("、")}
        </p>
      )}
      {underReview && (
        <UnderReviewNote>這一頁還在審閱，之後可能修改。</UnderReviewNote>
      )}
    </header>
  );
}

export function EntityPageView({ view }: { view: EntityView }) {
  const mentionsFirst = view.kind === "person" && view.works.length === 0;
  return (
    <SourceProvider dictionary={view.dictionary} goshoIndex={view.goshoIndex}>
      <FigureSheets entities={view.entities}>
        <main className="pb-12">
          <BackLink />
          <EntityHeader view={view} />
          <div className="mt-5 gap-4 lg:columns-2">
            <WorksCard view={view} />
            {mentionsFirst && <MentionsCard view={view} />}
            <BlocksCard view={view} />
            {view.kind === "place" && <LocationCard view={view} />}
            <StaysCard stays={view.stays} />
            <ResidentsCard residents={view.residents} />
            <FactsCard facts={view.facts} />
            {!mentionsFirst && <MentionsCard view={view} />}
            <HomesCard view={view} />
            {view.kind === "event" && <LocationCard view={view} />}
            <FurtherCard view={view} />
          </div>
        </main>
      </FigureSheets>
    </SourceProvider>
  );
}
