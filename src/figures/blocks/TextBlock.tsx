import type { FigureBlockOf } from "~/gosho-db/content";

import { BlockHeading } from "./BlockHeading";

export function TextBlock({
  block: { heading, text },
}: {
  block: FigureBlockOf<"text">;
}) {
  return (
    <div>
      <BlockHeading text={heading} />
      <p className="text-pretty text-[0.9375rem] leading-[1.6]">{text}</p>
    </div>
  );
}
