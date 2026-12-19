"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import type { ReactNode } from "react";
import { sourceChipLabel } from "~/content/sourceChip";
import { splitSourceTags } from "~/content/sourceTags";
import type { SourceTag as ParsedTag } from "~/content/sourceTags";

import { useSources } from "./SourceContext";

const chipClass =
  "mx-0.5 inline-block whitespace-nowrap rounded bg-muted px-1 align-baseline font-sans text-[0.7em] leading-normal text-muted-foreground";
const expandedChipClass = chipClass.replace(
  "inline-block whitespace-nowrap",
  "inline whitespace-normal",
);
const interactiveChipClass = `${chipClass} hover:text-accent`;
const linkClass =
  "underline decoration-border underline-offset-2 hover:text-accent hover:decoration-accent";

function parseTag(raw: string): ParsedTag | null {
  const [piece] = splitSourceTags(raw);
  return piece?.kind === "tag" ? piece.tag : null;
}

function DictionaryChip({
  tag,
}: {
  tag: Extract<ParsedTag, { kind: "dictionary" }>;
}) {
  const { dictionary, openTerm } = useSources();
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <span className={expanded ? expandedChipClass : chipClass}>
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`大詞典出處：${expanded ? "收合" : "展開"}`}
          onClick={() => setExpanded((open) => !open)}
          className="hover:text-accent"
        >
          {sourceChipLabel(tag)}
        </button>
        {expanded && (
          <>
            ：
            {tag.headwords.map((headword, index) => (
              <Fragment key={`${headword}-${index}`}>
                {index > 0 && "、"}
                {dictionary[headword]?.length ? (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => openTerm(headword)}
                    className={linkClass}
                  >
                    {headword}
                  </button>
                ) : (
                  headword
                )}
              </Fragment>
            ))}
          </>
        )}
      </span>
    </>
  );
}

function PageChip({ tag }: { tag: Extract<ParsedTag, { kind: "page" }> }) {
  const { href, label } = useSources().resolvePage(tag);
  const text: ReactNode = sourceChipLabel(tag, label);
  if (!href) return <span className={chipClass}>{text}</span>;
  return (
    <Link href={href} className={interactiveChipClass}>
      {text}
    </Link>
  );
}

export function SourceTag({ raw }: { raw: string }) {
  const tag = parseTag(raw);

  if (!tag) return <>{raw}</>;

  if (tag.kind === "inference") {
    return (
      <span className="mx-0.5 inline-block whitespace-nowrap rounded border border-warning px-1 align-baseline font-sans text-[0.7em] font-medium leading-normal text-warning">
        {sourceChipLabel(tag)}
      </span>
    );
  }
  if (tag.kind === "page") return <PageChip tag={tag} />;
  return <DictionaryChip tag={tag} />;
}
