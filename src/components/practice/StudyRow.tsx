import Link from "next/link";
import { readOneMoreAction } from "~/actions/readMoreAction";
import { readingHref } from "~/content/labels";

import { RingGlyph } from "./RingGlyph";

export type OpenReading = {
  readingId: string;
  title: string;
  minutes: number;
};

function OpenReadingRow({ open }: { open: OpenReading }) {
  return (
    <div className="flex items-center gap-3">
      <RingGlyph ring="xue" />
      <div className="min-w-0 flex-1">
        <h2 className="break-words font-serif font-bold text-foreground">
          {open.title}
        </h2>
        <p className="text-sm text-muted-foreground">約 {open.minutes} 分鐘</p>
      </div>
      <Link
        href={readingHref(open.readingId)}
        className="shrink-0 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background"
      >
        開始讀
      </Link>
    </div>
  );
}

function ReadTodayRow({
  readToday,
  nothingLeft,
}: {
  readToday: { readingId: string; title: string }[];
  nothingLeft: boolean;
}) {
  return (
    <>
      <div className="flex items-center gap-3">
        <RingGlyph ring="xue" />
        <h2 className="min-w-0 flex-1 text-foreground">
          {readToday.length > 0 ? `今天讀了 ${readToday.length} 段` : "讀御書"}
        </h2>
        {!nothingLeft && (
          <form action={readOneMoreAction} className="shrink-0">
            <button
              type="submit"
              className="rounded-full border border-border px-4 py-1.5 text-sm text-foreground hover:bg-muted"
            >
              再讀一段
            </button>
          </form>
        )}
      </div>
      {readToday.length > 0 && (
        <p className="mt-2 break-words text-sm text-muted-foreground">
          {readToday.map(({ title }) => title).join("、")}
        </p>
      )}
      {nothingLeft && (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          目前的路線都讀完了
        </p>
      )}
    </>
  );
}

export function StudyRow({
  open,
  readToday,
  hasRoutes,
  nothingLeft,
}: {
  open: OpenReading | null;
  readToday: { readingId: string; title: string }[];
  hasRoutes: boolean;
  nothingLeft: boolean;
}) {
  return (
    <div className="py-4">
      {open ? (
        <OpenReadingRow open={open} />
      ) : hasRoutes ? (
        <ReadTodayRow readToday={readToday} nothingLeft={nothingLeft} />
      ) : (
        <div className="flex items-center gap-3">
          <RingGlyph ring="xue" />
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">
            學習路線準備好之後會出現在這裡
          </p>
        </div>
      )}
    </div>
  );
}
