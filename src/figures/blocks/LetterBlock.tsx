import type { FigureBlockOf } from "~/gosho-db/content";

import { tornSides } from "../tornSides";
import type { TornSides } from "../tornSides";
import { BlockHeading } from "./BlockHeading";
import { isSmallPrint, paperWidth, paperWidthClass } from "./paperWidth";

type Letter = FigureBlockOf<"letter">;

const paperClass =
  "rounded-[3px] bg-paper font-serif font-medium text-paper-ink";

const flatShadowClass =
  "shadow-[0_1px_0_var(--border),0_6px_14px_-8px_rgb(0_0_0/0.45)]";
const tornShadowClass =
  "[filter:drop-shadow(0_1px_0_var(--border))_drop-shadow(0_5px_4px_rgb(0_0_0/0.14))]";

const foldClass =
  "bg-[image:linear-gradient(90deg,transparent_24.8%,var(--fold)_25%,transparent_25.4%_49.8%,var(--fold)_50%,transparent_50.4%_74.8%,var(--fold)_75%,transparent_75.4%)] [--fold:color-mix(in_srgb,var(--paper-ink)_16%,transparent)]";

const TEAR_DEPTHS = [2, 7, 4, 9, 3, 6, 1, 8, 5, 9, 2, 6, 3, 8, 4];

function tornEdge(isTorn: boolean, x: (depth: number) => string): string[] {
  if (!isTorn) return [`${x(0)} 0%`, `${x(0)} 100%`];
  return TEAR_DEPTHS.map(
    (depth, index) =>
      `${x(depth)} ${((index / (TEAR_DEPTHS.length - 1)) * 100).toFixed(1)}%`,
  );
}

// Written from right to left, so the front of a letter is its right edge.
function paperOutline({ front, back }: TornSides): string | undefined {
  if (!front && !back) return undefined;
  const right = tornEdge(front, (depth) => `calc(100% - ${depth}px)`);
  const left = tornEdge(back, (depth) => `${depth}px`);
  return `polygon(${[...right, ...left.reverse()].join(", ")})`;
}

// A clip path also cuts off the element's own box shadow.
function paperShadow({ front, back }: TornSides) {
  return front || back
    ? { outer: tornShadowClass, inner: "" }
    : { outer: "", inner: flatShadowClass };
}

function Missing({ text }: { text: string }) {
  return (
    <span className="inline-block rounded-sm border border-dashed border-current px-0.5 py-1 text-xs leading-[1.2] opacity-70">
      {text}
    </span>
  );
}

function LostPart({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      data-lost-part=""
      className="flex w-11 shrink-0 items-center justify-center rounded-[3px] border border-dashed border-muted-foreground/60 text-xs tracking-[0.2em] text-muted-foreground [writing-mode:vertical-rl]"
    >
      {name}
    </span>
  );
}

function DamagedPaper({ missing }: { missing: string }) {
  const sides = tornSides(missing);
  const shadow = paperShadow(sides);
  return (
    <div className="flex h-[76px] gap-1.5">
      {sides.back && <LostPart name="後面" />}
      <div className={`min-w-0 flex-1 ${shadow.outer}`}>
        <p
          style={{ clipPath: paperOutline(sides) }}
          className={`${shadow.inner} ${paperClass} flex h-full items-center justify-center text-balance px-4 text-center text-[0.9375rem] leading-snug`}
        >
          {missing}
        </p>
      </div>
      {sides.front && <LostPart name="前面" />}
    </div>
  );
}

function isOnlyEndLost(missing: string | null): boolean {
  const { front, back } = tornSides(missing);
  return back && !front;
}

function Slip({ signature, address, missing }: Letter) {
  const isEndLost = isOnlyEndLost(missing);
  return (
    <div
      className={`${paperClass} ${flatShadowClass} flex min-h-[46px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-[0.9375rem] leading-relaxed`}
    >
      {missing && !isEndLost && <Missing text={missing} />}
      {signature && <span>{signature}</span>}
      {address && <span>{address}</span>}
      {missing && isEndLost && <Missing text={missing} />}
    </div>
  );
}

function MissingColumn({ text }: { text: string }) {
  return (
    <p className="my-2 w-fit leading-none">
      <Missing text={text} />
    </p>
  );
}

function Paper({ block }: { block: Letter }) {
  const { quote, signature, address, missing } = block;
  const quoteClass = isSmallPrint(block)
    ? "text-[0.9375rem] leading-[1.6]"
    : "text-base leading-[1.85]";
  const isEndLost = isOnlyEndLost(missing);
  const sides = tornSides(missing);
  const shadow = paperShadow(sides);
  const width = paperWidth(block);
  return (
    <div
      data-paper={width}
      className={`relative z-[1] mx-auto ${paperWidthClass(width)} ${shadow.outer}`}
    >
      <div
        style={{ clipPath: paperOutline(sides) }}
        className={`${shadow.inner} ${paperClass} ${foldClass} h-[192px] w-full pb-2.5 pl-2 pr-4 pt-3 tracking-[0.02em] ${quoteClass} [writing-mode:vertical-rl]`}
      >
        {missing && !isEndLost && <MissingColumn text={missing} />}
        <p>{quote}</p>
        {signature && (
          <p className="break-keep text-end text-xs leading-[1.7] tracking-normal">
            {signature}
          </p>
        )}
        {address && (
          <p className="text-xs leading-[1.7] tracking-normal">{address}</p>
        )}
        {missing && isEndLost && <MissingColumn text={missing} />}
      </div>
    </div>
  );
}

function LetterBody({ block }: { block: Letter }) {
  const { quote, signature, address, missing } = block;
  if (quote !== null) return <Paper block={block} />;
  if (missing !== null && signature === null && address === null)
    return <DamagedPaper missing={missing} />;
  return <Slip {...block} />;
}

export function LetterBlock({ block }: { block: Letter }) {
  return (
    <div>
      <BlockHeading text={block.heading} />
      <LetterBody block={block} />
    </div>
  );
}
