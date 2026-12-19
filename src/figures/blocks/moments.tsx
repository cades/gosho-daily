import type { FigureBlockOf } from "~/gosho-db/content";

import { formatFigureDate } from "../dates";

type Moment = Pick<
  FigureBlockOf<"timeline">["items"][number],
  "date" | "leap" | "dateEnd" | "leapEnd" | "label"
>;

function keepUnitsTogether(date: string): string {
  return date.replace(/ (?=[年月])/g, " ").replace("～", "​～⁠");
}

export function whenOf(moment: Moment): string {
  return moment.label ?? keepUnitsTogether(formatFigureDate(moment) ?? "");
}

export function ElapsedGap({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">隔了</span>
      {text}
    </>
  );
}
