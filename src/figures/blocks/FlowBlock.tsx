import type { FigureBlockOf } from "~/gosho-db/content";

import { BlockHeading } from "./BlockHeading";
import { PhraseText } from "./PhraseText";

export function FlowBlock({
  block: { heading, causes, result },
}: {
  block: FigureBlockOf<"flow">;
}) {
  return (
    <div>
      <BlockHeading text={heading} />
      <ul
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${causes.length}, minmax(0, 1fr))`,
        }}
      >
        {causes.map((cause, index) => (
          <li
            key={index}
            className="grid min-h-[50px] place-items-center rounded-t-lg bg-figure-fill px-0.5 py-1.5 text-center text-sm leading-[1.4]"
          >
            <PhraseText text={cause} charactersPerLine={6} />
          </li>
        ))}
      </ul>
      <span className="sr-only">使得</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 30"
        preserveAspectRatio="none"
        className="block h-5 w-full fill-figure-fill"
      >
        <path d="M0,0H100L81,30H19Z" />
      </svg>
      <p className="mx-auto w-fit min-w-[62%] max-w-[88%] rounded-lg bg-foreground px-3 py-1.5 text-center font-serif text-[0.9375rem] font-bold leading-[1.4] text-background text-balance">
        {result}
      </p>
    </div>
  );
}
