import { STRIP_INSET, placeStrip } from "../placeStrip";
import type { PlaceStrip as Strip, StripSegment } from "../placeStrip";

const percent = (part: number) => `${part * 100}%`;

function segmentEdges({ from, to }: StripSegment) {
  return {
    left: from === 0 ? -STRIP_INSET : percent(from),
    right: to === 1 ? -STRIP_INSET : percent(1 - to),
  };
}

export function PlaceStrip({
  places,
  letters,
  colorClasses,
}: {
  places: Parameters<typeof placeStrip>[0];
  letters: Parameters<typeof placeStrip>[1];
  colorClasses: string[];
}) {
  const { start, end, segments, dots }: Strip = placeStrip(places, letters);
  return (
    <div aria-hidden="true" className="mb-0.5">
      <div style={{ marginInline: STRIP_INSET }}>
        <div className="relative h-5">
          {dots.map(({ goshoId, current, at }) => (
            <span
              key={goshoId}
              style={{ left: percent(at) }}
              className={
                current
                  ? "absolute top-0 z-[1] -ml-[7px] size-3.5 rounded-full bg-accent"
                  : "absolute top-0.5 -ml-[5px] size-2.5 rounded-full border-2 border-muted-foreground bg-card"
              }
            />
          ))}
        </div>
        <div className="relative h-7">
          {segments
            .slice()
            .sort((a, b) => b.to - b.from - (a.to - a.from))
            .map((segment) => (
              <span
                key={segment.place}
                style={segmentEdges(segment)}
                className={`absolute inset-y-0 grid min-w-[3px] place-items-center overflow-hidden whitespace-nowrap rounded-[5px] border-x border-card text-[0.8125rem] leading-none ${colorClasses[segment.place]}`}
              >
                {segment.name}
              </span>
            ))}
        </div>
      </div>
      <div className="mt-0.5 flex justify-between text-xs leading-[1.125rem] text-muted-foreground">
        <span>{start}</span>
        <span>大聖人住在哪裡</span>
        <span>{end}</span>
      </div>
    </div>
  );
}
