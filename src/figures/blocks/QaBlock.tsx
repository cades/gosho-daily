import { pageLabel } from "~/content/labels";
import { splitSourceTags } from "~/content/sourceTags";
import type { SourceTag } from "~/content/sourceTags";

import type { FigureBlockOf } from "~/gosho-db/content";

import { BlockHeading } from "./BlockHeading";

type Item = FigureBlockOf<"qa">["items"][number];
type PageTag = Extract<SourceTag, { kind: "page" }>;

function pageTagsOf(sources: string[]): PageTag[] {
  return splitSourceTags(sources.join("")).flatMap((piece) =>
    piece.kind === "tag" && piece.tag.kind === "page" ? [piece.tag] : [],
  );
}

function pagesOf(sources: string[]): string | null {
  const tags = pageTagsOf(sources);
  if (tags.length === 0) return null;
  const volumes = [...new Set(tags.map(({ volume }) => volume))];
  return volumes
    .map((volume) =>
      pageLabel(
        volume,
        tags
          .filter((tag) => tag.volume === volume)
          .flatMap(({ firstPage, lastPage }) => [firstPage, lastPage]),
      ),
    )
    .join("、");
}

const badgeClass =
  "justify-self-start whitespace-nowrap rounded px-1.5 text-xs font-medium leading-5";
const sayingClass =
  "text-pretty font-serif text-[0.9375rem] leading-[1.55] [overflow-wrap:anywhere]";

function Turn({
  who,
  words,
  isAnswer,
}: {
  who: string;
  words: string;
  isAnswer: boolean;
}) {
  const colors = isAnswer
    ? "bg-accent text-accent-foreground"
    : "bg-figure-fill text-foreground/75";
  return (
    <>
      <span className={`${badgeClass} ${colors}`}>
        {who}
        <span className="sr-only">：</span>
      </span>
      <p className={sayingClass}>
        「{words}」{!isAnswer && <span className="sr-only">，</span>}
      </p>
    </>
  );
}

function QuestionAndAnswer({ item }: { item: Item }) {
  const pages = pagesOf(item.sources);
  return (
    <li>
      <p className="text-xs leading-[1.125rem] text-muted-foreground">
        {item.label}
        <span className="sr-only">，</span>
        {pages && <span aria-hidden="true">{`・${pages}`}</span>}
      </p>
      <div className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 gap-y-1">
        <Turn who={item.asker ?? "問"} words={item.question} isAnswer={false} />
        <Turn who={item.answerer ?? "答"} words={item.answer} isAnswer />
      </div>
      {pages && <span className="sr-only">{`，${pages}`}</span>}
    </li>
  );
}

export function QaBlock({
  block: { heading, items },
}: {
  block: FigureBlockOf<"qa">;
}) {
  return (
    <div>
      <BlockHeading text={heading} />
      <ol className="flex flex-col gap-3">
        {items.map((item, index) => (
          <QuestionAndAnswer key={index} item={item} />
        ))}
      </ol>
    </div>
  );
}
