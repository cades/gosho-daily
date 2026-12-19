const BIRTH = 1222;
const DEATH = 1282;

function percent(year: number): string {
  const clamped = Math.min(DEATH, Math.max(BIRTH, year));
  return `${((clamped - BIRTH) / (DEATH - BIRTH)) * 100}%`;
}

export function LifeBar({
  band,
  marker,
}: {
  band: { label: string; from: number; to: number } | null;
  marker: number;
}) {
  return (
    <div aria-hidden="true" className="mt-2">
      <div className="relative h-2 rounded-full bg-border">
        {band && (
          <div
            className="absolute inset-y-0 min-w-1 rounded-full bg-ring-xing"
            style={{
              left: percent(band.from),
              width: `calc(${percent(band.to)} - ${percent(band.from)})`,
            }}
          />
        )}
        <div
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-accent"
          style={{ left: percent(marker) }}
        />
      </div>
      <div className="mt-1 flex justify-between gap-2 text-xs text-muted-foreground">
        <span>{BIRTH}</span>
        {band && <span className="truncate">{band.label}</span>}
        <span>{DEATH}</span>
      </div>
    </div>
  );
}
