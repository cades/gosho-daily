import { taipeiDayLabel } from "~/time/taipei";

export function GoalHistory({
  goals,
}: {
  goals: { day: string; goal: string }[];
}) {
  if (goals.length === 0) {
    return (
      <p className="mt-4 text-sm text-muted-foreground">
        寫下的每日挑戰會留在這裡。
      </p>
    );
  }
  return (
    <ul className="mt-6 space-y-3">
      {goals.map(({ day, goal }) => (
        <li key={day} className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{taipeiDayLabel(day)}</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-foreground">
            {goal}
          </p>
        </li>
      ))}
    </ul>
  );
}
