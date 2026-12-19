import { Fragment } from "react";

import type { FigureBlockOf } from "~/gosho-db/content";

import { useExplanation } from "../FigureSheets";
import { Picture } from "../pictures/Picture";
import { BlockHeading } from "./BlockHeading";
import { PhraseText } from "./PhraseText";
import { termMarkClass } from "./styles";

type PictureBlockData = FigureBlockOf<"picture">;
type Panel = PictureBlockData["panels"][number];

type Layout = {
  grid: string;
  words: string;
  charactersPerLine: number;
};

const SIDE_BY_SIDE: Record<number, Layout> = {
  1: { grid: "grid-cols-1", words: "", charactersPerLine: 18 },
  2: { grid: "grid-cols-2 gap-x-3", words: "", charactersPerLine: 9 },
  3: { grid: "grid-cols-3 gap-x-2", words: "", charactersPerLine: 6 },
};

const ARROW_BETWEEN_TWO: Layout = {
  grid: "grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)]",
  words: "-mx-2",
  charactersPerLine: 9,
};

function PicturePanel({ panel, layout }: { panel: Panel; layout: Layout }) {
  const open = useExplanation()(panel);
  const { drawing, caption, meaning, term } = panel;
  const isTermInMeaning = term !== null && meaning?.includes(term);
  const captionMark = open && !isTermInMeaning ? termMarkClass : "";
  const meaningMark = open && isTermInMeaning ? termMarkClass : "";
  const { words, charactersPerLine } = layout;
  const panelClass = "row-span-2 grid w-full grid-rows-subgrid text-center";
  const content = (
    <>
      <span className="block rounded-[10px] bg-figure-fill p-1">
        <span className="mx-auto block max-w-32">
          <Picture drawing={drawing} />
        </span>
      </span>
      <span className={`block text-balance pt-1.5 ${words}`}>
        <span
          className={`block font-serif text-sm font-bold leading-[1.3125rem] ${captionMark}`}
        >
          <PhraseText text={caption} charactersPerLine={charactersPerLine} />
        </span>
        {meaning && (
          <span
            className={`block text-[0.8125rem] leading-5 text-muted-foreground ${meaningMark}`}
          >
            <PhraseText text={meaning} charactersPerLine={charactersPerLine} />
          </span>
        )}
      </span>
    </>
  );
  if (!open) return <div className={panelClass}>{content}</div>;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={open}
      className={`${panelClass} hover:text-accent`}
    >
      {content}
    </button>
  );
}

const changeTextClass =
  "font-serif text-[0.8125rem] font-bold leading-[1.125rem]";

function ArrowHead({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 8 12"
      className={`h-3 w-2 shrink-0 fill-none stroke-muted-foreground ${className}`}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1.5 1.5L6.5 6L1.5 10.5" />
    </svg>
  );
}

const shaftClass = "h-0.5 flex-1 rounded-full bg-muted-foreground";

function Becomes() {
  return <span className="sr-only">，變成</span>;
}

function ChangeBetweenTwo({ text }: { text: string }) {
  return (
    <div className="self-center px-1">
      <p
        className={`mx-auto max-w-[3em] text-balance text-center ${changeTextClass}`}
      >
        {text}
        <Becomes />
      </p>
      <span aria-hidden="true" className="mt-1 flex items-center">
        <span className={shaftClass} />
        <ArrowHead className="-ml-2" />
      </span>
    </div>
  );
}

function ChangeAcrossThree({ text }: { text: string }) {
  return (
    <div className="col-span-3 row-start-1 flex items-center gap-2 pb-1.5">
      <span aria-hidden="true" className={shaftClass} />
      <p className={changeTextClass}>
        {text}
        <Becomes />
      </p>
      <span aria-hidden="true" className="flex flex-1 items-center">
        <span className={shaftClass} />
        <ArrowHead className="-ml-2" />
      </span>
    </div>
  );
}

function Panels({ panels, between }: PictureBlockData) {
  const isArrowBetweenTwo = between !== null && panels.length === 2;
  const layout = isArrowBetweenTwo
    ? ARROW_BETWEEN_TWO
    : SIDE_BY_SIDE[panels.length]!;
  const Change = isArrowBetweenTwo ? ChangeBetweenTwo : ChangeAcrossThree;
  return (
    <div className={`grid ${layout.grid}`}>
      {panels.map((panel, index) => (
        <Fragment key={index}>
          {between && index === 1 && <Change text={between} />}
          {between && index === 2 && <Becomes />}
          <PicturePanel panel={panel} layout={layout} />
        </Fragment>
      ))}
    </div>
  );
}

export function PictureBlock({ block }: { block: PictureBlockData }) {
  return (
    <div>
      <BlockHeading text={block.heading} />
      <Panels {...block} />
    </div>
  );
}
