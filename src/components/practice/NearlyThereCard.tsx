import Link from "next/link";
import { BadgeStamp } from "~/badges/BadgeStamp";
import type { BadgeEntry } from "~/badges/book";

export function NearlyThereCard({ entries }: { entries: BadgeEntry[] }) {
  return (
    <section className="rounded-xl border border-border bg-card px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xs text-muted-foreground">快要蓋到</h2>
        <Link
          href="/badges"
          className="shrink-0 text-xs text-muted-foreground hover:text-foreground"
        >
          全部獎章 ›
        </Link>
      </div>
      <ul className="mt-2 flex gap-2">
        {entries.map((entry) => (
          <li key={entry.id} className="flex min-w-0 flex-1 items-center gap-2">
            <BadgeStamp
              id={entry.id}
              face={entry.face}
              date={null}
              size={64}
              className="shrink-0"
            />
            <div className="min-w-0">
              <p className="text-balance font-serif text-[13px] leading-snug text-foreground">
                {entry.title}
              </p>
              <p className="text-xs text-accent">{entry.remaining}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
