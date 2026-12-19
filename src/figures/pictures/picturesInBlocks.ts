import type { FigureBlock } from "~/gosho-db/content";

import type { DrawnPicturesValue } from "./DrawnPictures";
import { PICTURES } from "./pictures";

/**
 * Call this in server components only. Importing it from a client component
 * sends every drawing to the browser instead of the few the page shows.
 */
export function picturesInBlocks(blocks: FigureBlock[]): DrawnPicturesValue {
  return Object.fromEntries(
    blocks
      .flatMap((block) => (block.type === "picture" ? block.panels : []))
      .map(({ drawing }) => [drawing, PICTURES[drawing]]),
  );
}
