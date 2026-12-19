"use client";

import { Fragment } from "react";
import { splitSourceTags } from "~/content/sourceTags";
import { useSources } from "~/reading/components/SourceContext";
import { SourceTag } from "~/reading/components/SourceTag";

function Headword({ headword }: { headword: string }) {
  const { dictionary, openTerm } = useSources();
  if (!dictionary[headword]?.length) return <>「{headword}」</>;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => openTerm(headword)}
      className="-my-2 py-2 underline decoration-border decoration-2 underline-offset-4 hover:text-accent hover:decoration-accent"
    >
      「{headword}」
    </button>
  );
}

export function SourceLine({ sources }: { sources: string[] }) {
  const tags = [...new Set(sources)].flatMap((source) =>
    splitSourceTags(source).flatMap((piece) =>
      piece.kind === "tag" ? [piece] : [],
    ),
  );
  if (tags.length === 0) return null;
  const headwords = [
    ...new Set(
      tags.flatMap(({ tag }) =>
        tag.kind === "dictionary" ? tag.headwords : [],
      ),
    ),
  ];
  return (
    <p className="mt-3 text-[0.8125rem] leading-relaxed text-muted-foreground">
      出處：
      {headwords.length > 0 && "大詞典"}
      {headwords.map((headword) => (
        <Headword key={headword} headword={headword} />
      ))}
      {tags.map(({ raw, tag }) => (
        <Fragment key={raw}>
          {tag.kind !== "dictionary" && <SourceTag raw={raw} />}
        </Fragment>
      ))}
    </p>
  );
}
