import type { OrientationCard } from "~/orientation/build";

type Path = Extract<OrientationCard, { kind: "path" }>;

export function PathCard({ card }: { card: Path }) {
  return (
    <div className="mt-1">
      <p className="text-xs text-muted-foreground">
        今天整篇讀完，共 {card.stations.length} 個段落
      </p>
      <ol className="mt-3">
        {card.stations.map((station, index) => (
          <li
            key={`${station.label}-${index}`}
            className="relative flex gap-3 pb-3 last:pb-0"
          >
            {index < card.stations.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute left-[5px] top-3 h-full w-0.5 bg-accent/40"
              />
            )}
            <span
              aria-hidden="true"
              className="relative mt-1.5 h-3 w-3 shrink-0 rounded-full bg-accent"
            />
            <div>
              <p className="font-serif font-bold leading-snug">
                {station.label}
              </p>
              <p className="text-xs text-muted-foreground">{station.pages}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
