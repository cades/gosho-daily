import Link from "next/link";
import { requireMember } from "~/auth/requireMember";
import { readingHref, sharedTitleNote, sharedTitles } from "~/content/labels";
import { db } from "~/db";
import { loadTimeline } from "~/progress/loadTimeline";
import {
  type GoshoProgress,
  firstUnreadReading,
  goshoProgress,
  sortTimeline,
  timelinePosition,
} from "~/progress/timeline";

const MARKER: Record<GoshoProgress, { label: string; className: string }> = {
  none: { label: "未讀", className: "border-muted-foreground" },
  partial: {
    label: "讀到一半",
    className:
      "border-accent bg-gradient-to-r from-accent from-50% to-transparent to-50%",
  },
  done: { label: "讀完", className: "border-accent bg-accent" },
};

type Point = {
  id: string;
  number: string | null;
  sortDate: string | null;
  title: string;
  href: string;
  progress: GoshoProgress;
  year: number | null;
};

function Marker({ progress }: { progress: GoshoProgress }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-3 w-3 shrink-0 rounded-full border-2 ${MARKER[progress].className}`}
    />
  );
}

function PointLink({ point }: { point: Point }) {
  return (
    <li>
      <Link
        href={point.href}
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted"
      >
        <Marker progress={point.progress} />
        <span>{point.title}</span>
        <span className="sr-only">（{MARKER[point.progress].label}）</span>
      </Link>
    </li>
  );
}

export default async function TimelinePage() {
  const { memberId } = await requireMember("/timeline");
  const { goshos, done } = await loadTimeline(db(), memberId);
  const shared = sharedTitles(goshos);

  const points: Point[] = sortTimeline(
    goshos.map((g) => ({ ...g, sortDate: g.writtenSortDate })),
  ).map((g) => {
    const position = timelinePosition(g.sortDate, g.writtenPrecision);
    return {
      id: g.id,
      number: g.number,
      sortDate: g.sortDate,
      title: `${g.title}${sharedTitleNote(g.title, g.volume, shared)}`,
      href: readingHref(firstUnreadReading(g.readings, done)!.id),
      progress: goshoProgress(g.readings, done),
      year: position === null ? null : Math.floor(position),
    };
  });

  const byYear = new Map<number, Point[]>();
  for (const point of points) {
    if (point.year === null) continue;
    byYear.set(point.year, [...(byYear.get(point.year) ?? []), point]);
  }
  const undated = points.filter((p) => p.year === null);

  return (
    <div className="pb-8">
      <h1 className="font-serif text-2xl font-bold text-foreground">年表</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        依執筆年排列，點進去會到那一篇下一段要讀的內容。
      </p>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(Object.keys(MARKER) as GoshoProgress[]).map((key) => (
          <li key={key} className="inline-flex items-center gap-1.5">
            <Marker progress={key} />
            {MARKER[key].label}
          </li>
        ))}
      </ul>
      {points.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">
          還沒有可以顯示的御書。
        </p>
      )}
      <ol className="mt-6 border-l border-border">
        {[...byYear].map(([year, items]) => (
          <li key={year} className="relative pb-6 pl-5">
            <span
              aria-hidden
              className="absolute -left-1 top-2 h-2 w-2 rounded-full bg-border"
            />
            <h2 className="font-serif text-sm font-bold text-muted-foreground">
              {year} 年
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {items.map((point) => (
                <PointLink key={point.id} point={point} />
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {undated.length > 0 && (
        <section className="mt-4">
          <h2 className="font-serif text-sm font-bold text-muted-foreground">
            執筆年月不詳
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {undated.map((point) => (
              <PointLink key={point.id} point={point} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
