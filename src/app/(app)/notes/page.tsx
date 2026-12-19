import Link from "next/link";
import { requireMember } from "~/auth/requireMember";
import { readingHref } from "~/content/labels";
import { formatTaipeiDateTime } from "~/content/taipeiDate";
import { db } from "~/db";
import { listGoals } from "~/practice/daily";

import { GoalHistory } from "~/components/practice/GoalHistory";

const TABS = [
  { value: "notes", label: "筆記", href: "/notes" },
  { value: "goals", label: "挑戰", href: "/notes?tab=goals" },
] as const;

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const activeTab = tab === "goals" ? "goals" : "notes";
  const { memberId } = await requireMember(
    activeTab === "goals" ? "/notes?tab=goals" : "/notes",
  );
  const tabSwitch = (
    <nav
      aria-label="筆記與挑戰"
      className="mt-4 inline-flex rounded-full bg-muted p-0.5"
    >
      {TABS.map((option) => {
        const selected = option.value === activeTab;
        return (
          <Link
            key={option.value}
            href={option.href}
            aria-current={selected ? "page" : undefined}
            className={
              selected
                ? "rounded-full bg-card px-3 py-1 text-sm font-medium text-foreground shadow-sm"
                : "rounded-full px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
            }
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );

  if (activeTab === "goals") {
    return (
      <div className="pb-8">
        <h1 className="font-serif text-2xl font-bold text-foreground">
          我的挑戰
        </h1>
        {tabSwitch}
        <GoalHistory goals={await listGoals(db(), memberId)} />
      </div>
    );
  }

  const notes = await db().note.findMany({
    where: { memberId, deletedAt: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      paragraphId: true,
      body: true,
      createdAt: true,
      reading: {
        select: {
          id: true,
          gosho: {
            select: { id: true, title: true, volume: true, firstPage: true },
          },
        },
      },
    },
  });

  const groups = new Map<
    string,
    { gosho: (typeof notes)[number]["reading"]["gosho"]; notes: typeof notes }
  >();
  for (const note of notes) {
    const { gosho } = note.reading;
    const group = groups.get(gosho.id) ?? { gosho, notes: [] };
    group.notes.push(note);
    groups.set(gosho.id, group);
  }
  const ordered = [...groups.values()].sort(
    (a, b) =>
      a.gosho.volume - b.gosho.volume ||
      a.gosho.firstPage - b.gosho.firstPage ||
      (a.gosho.id < b.gosho.id ? -1 : 1),
  );

  return (
    <div className="pb-8">
      <h1 className="font-serif text-2xl font-bold text-foreground">
        我的筆記
      </h1>
      {tabSwitch}
      {ordered.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          你在閱讀時寫下的筆記會收在這裡。
        </p>
      )}
      <div className="mt-6 space-y-8">
        {ordered.map(({ gosho, notes: goshoNotes }) => (
          <section key={gosho.id}>
            <h2 className="font-serif text-lg font-bold text-foreground">
              〈{gosho.title}〉
            </h2>
            <ul className="mt-3 space-y-3">
              {goshoNotes.map((note) => (
                <li key={note.id}>
                  <Link
                    href={`${readingHref(note.reading.id)}${note.paragraphId ? `#p-${note.paragraphId}` : ""}`}
                    className="block rounded-xl border border-border bg-card p-4 hover:bg-muted"
                  >
                    <p className="whitespace-pre-wrap break-words text-foreground">
                      {note.body}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {formatTaipeiDateTime(note.createdAt).slice(0, 10)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
