import type { FigureBlockOf } from "~/gosho-db/content";

import { BlockHeading } from "./BlockHeading";

const HALL = { x: 160, y: 130 };
const ROWS = { count: 9, innerRadius: 45, spacing: 11.4 };
const DOT_SPACING = 10.2;

function scatter(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value) - 0.5;
}

const DOTS = Array.from({ length: ROWS.count }, (_, row) => {
  const radius = ROWS.innerRadius + row * ROWS.spacing;
  const people = Math.round((Math.PI * radius) / DOT_SPACING);
  return Array.from({ length: people }, (_, seat) => {
    const seed = row * 97 + seat + 1;
    const angle = Math.PI * ((seat + 0.5) / people) + scatter(seed) * 0.05;
    const distance = radius + scatter(seed + 0.5) * 4;
    return {
      x: (HALL.x - Math.cos(angle) * distance).toFixed(1),
      y: (HALL.y - Math.sin(angle) * distance).toFixed(1),
    };
  });
}).flat();

export function CrowdBlock({
  block: { heading, count, who, place },
}: {
  block: FigureBlockOf<"crowd">;
}) {
  return (
    <div>
      <BlockHeading text={heading} />
      <p className="text-center text-sm leading-[1.375rem] text-muted-foreground">
        {who}
        <span className="font-serif text-base font-bold text-foreground">
          {count}
        </span>
      </p>
      <svg
        aria-hidden="true"
        viewBox="16 -12 288 147"
        className="mx-auto mt-1 block w-[84%]"
      >
        <g className="fill-muted-foreground" opacity={0.62}>
          {DOTS.map(({ x, y }) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r={2.9} />
          ))}
        </g>
        <path
          d="M130,112L160,90L190,112Z"
          className="fill-foreground stroke-foreground"
          strokeWidth={1}
          strokeLinejoin="round"
        />
        <rect
          x={137}
          y={112}
          width={46}
          height={21}
          className="fill-card stroke-foreground"
          strokeWidth={2}
        />
        <rect x={153} y={118} width={14} height={15} className="fill-accent" />
      </svg>
      <p className="mt-1 text-center font-serif text-sm font-bold leading-5">
        {place}
      </p>
      <p className="text-center text-xs leading-[1.125rem] text-muted-foreground">
        點的數量只是示意
      </p>
    </div>
  );
}
