import { notFound } from "next/navigation";
import { requireMember } from "~/auth/requireMember";
import { readingHref, readingIdFromPath } from "~/content/labels";
import { db } from "~/db";
import { DrawnPictures } from "~/figures/pictures/DrawnPictures";
import { picturesInBlocks } from "~/figures/pictures/picturesInBlocks";
import { blocksInCard } from "~/figures/refs";
import { ReadingView } from "~/reading/components/ReadingView";
import { cardsOnPage, loadReading } from "~/reading/load";

export default async function ReadingPage({
  params,
}: {
  params: Promise<{ goshoId: string; startId: string }>;
}) {
  const { goshoId, startId } = await params;
  const readingId = readingIdFromPath(goshoId, startId);
  if (!readingId) notFound();
  const { memberId } = await requireMember(readingHref(readingId));
  const view = await loadReading(db(), readingId, memberId);
  if (!view) notFound();
  const blocks = cardsOnPage(view).flatMap(blocksInCard);
  return (
    <DrawnPictures pictures={picturesInBlocks(blocks)}>
      <ReadingView view={view} />
    </DrawnPictures>
  );
}
