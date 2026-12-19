import type { squaresByYear } from "./goshoYears";

type Columns = ReturnType<typeof squaresByYear>["columns"];

const TALLEST_SINGLE_FILE = 12;
const YEARS_BETWEEN_LABELS = 5;

export function GoshoSquares({ columns }: { columns: Columns }) {
  const tallest = Math.max(...columns.map(({ squares }) => squares.length));
  const squareClass =
    tallest > TALLEST_SINGLE_FILE
      ? "h-[5px] w-[calc(50%-1px)] rounded-[1px]"
      : "h-3 w-full rounded-[2px]";
  const tracks = {
    gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
  };
  return (
    <div aria-hidden="true" className="mt-4">
      <div
        style={tracks}
        className="grid items-end gap-0.5 border-b-2 border-figure-line pb-0.5"
      >
        {columns.map(({ year, squares }) => (
          <div key={year} className="flex flex-wrap-reverse gap-0.5">
            {squares.map(({ duringExile }, index) => (
              <span
                key={index}
                className={`${squareClass} ${duringExile ? "bg-accent" : "bg-ring-xue"}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div
        style={tracks}
        className="mt-1 grid gap-0.5 text-xs tabular-nums text-muted-foreground"
      >
        {columns.map(({ year }) => (
          <span key={year} className="w-0 whitespace-nowrap">
            {year % YEARS_BETWEEN_LABELS === 0 && year}
          </span>
        ))}
      </div>
    </div>
  );
}
