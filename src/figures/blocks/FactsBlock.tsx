import type { FigureBlockOf } from "~/gosho-db/content";

import { useExplanation } from "../FigureSheets";
import { BlockHeading } from "./BlockHeading";
import { PartialNote } from "./PartialNote";
import { termMarkClass, wholeWordsClass } from "./styles";

type Row = FigureBlockOf<"facts">["rows"][number];

const rowClass =
  "grid w-full content-center gap-3 py-1.5 text-left text-sm leading-[1.6]";
const labelClass = `font-serif text-[0.9375rem] font-bold leading-[1.5] ${wholeWordsClass}`;
const LONGEST_LABEL_ON_ONE_LINE = 5;

function columnsFor(rows: Row[]): string {
  const longest = Math.max(...rows.map(({ label }) => label.length));
  const characters = Math.min(longest, LONGEST_LABEL_ON_ONE_LINE);
  return `${characters * 0.9375}rem minmax(0, 1fr)`;
}

function FactRow({ row, columns }: { row: Row; columns: string }) {
  const open = useExplanation()(row);
  if (!open)
    return (
      <div className={rowClass} style={{ gridTemplateColumns: columns }}>
        <span className={labelClass}>{row.label}</span>
        <span className="text-pretty">{row.text}</span>
      </div>
    );
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={open}
      style={{ gridTemplateColumns: columns }}
      className={`${rowClass} min-h-11 hover:text-accent`}
    >
      <span className={labelClass}>
        <span className={termMarkClass}>{row.label}</span>
      </span>
      <span className="text-pretty">{row.text}</span>
    </button>
  );
}

export function FactsBlock({
  block: { heading, rows, partial },
}: {
  block: FigureBlockOf<"facts">;
}) {
  return (
    <div>
      <BlockHeading text={heading} />
      <ul className="divide-y divide-border">
        {rows.map((row, index) => (
          <li key={index}>
            <FactRow row={row} columns={columnsFor(rows)} />
          </li>
        ))}
      </ul>
      {partial && <PartialNote />}
    </div>
  );
}
