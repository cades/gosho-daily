import type { ReadingView } from "~/reading/load";

import { UnderReviewNote } from "~/components/UnderReviewNote";

export function ReadingHeader({
  reading,
  gosho,
}: Pick<ReadingView, "reading" | "gosho">) {
  return (
    <header className="mt-6">
      <h1 className="font-serif text-2xl font-bold leading-snug">
        〈{gosho.title}〉
      </h1>
      {reading.title && (
        <p className="mt-1 text-lg text-muted-foreground">{reading.title}</p>
      )}
      {gosho.underReview && (
        <UnderReviewNote>
          概要、時代背景、段落地圖、圖卡上的地點還在審閱，之後可能修改。原文與白話照書本。
        </UnderReviewNote>
      )}
    </header>
  );
}
