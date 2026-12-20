import type { PrismaClient } from "~/gosho-db";
import { loadLiveReadingsByGosho } from "~/gosho-db/wholeTables";

import { completedParagraphSet } from "./coverage";

export async function loadTimeline(
  client: Pick<PrismaClient, "gosho" | "reading" | "completion">,
  memberId: string,
) {
  const [goshos, readingsByGosho, completions] = await Promise.all([
    client.gosho.findMany({
      where: { retiredAt: null },
      select: {
        id: true,
        number: true,
        title: true,
        volume: true,
        writtenSortDate: true,
        writtenPrecision: true,
      },
    }),
    loadLiveReadingsByGosho(client),
    client.completion.findMany({
      where: { memberId },
      select: { paragraphIds: true },
    }),
  ]);
  return {
    goshos: goshos.flatMap((gosho) => {
      const readings = readingsByGosho.get(gosho.id);
      return readings ? [{ ...gosho, readings }] : [];
    }),
    done: completedParagraphSet(completions),
  };
}
