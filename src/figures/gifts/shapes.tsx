import type { SVGProps } from "react";

const FILLS = {
  paper: "fill-gift-paper",
  straw: "fill-gift-straw",
  earth: "fill-gift-earth",
  persimmon: "fill-gift-persimmon",
  leaf: "fill-gift-leaf",
  indigo: "fill-gift-indigo",
  soot: "fill-gift-soot",
  ink: "fill-gift-ink",
} as const;

const BARE_STROKES = {
  persimmon: "stroke-gift-persimmon",
  leaf: "stroke-gift-leaf",
  soot: "stroke-gift-soot",
  straw: "stroke-gift-straw",
} as const;

type Color = keyof typeof FILLS;

export function Shape({
  color,
  ...path
}: { color: Color } & SVGProps<SVGPathElement>) {
  return <path className={FILLS[color]} {...path} />;
}

export function Oval({
  color,
  at: [cx, cy],
  size: [rx, ry],
  turn = 0,
}: {
  color: Color;
  at: [number, number];
  size: [number, number];
  turn?: number;
}) {
  return (
    <ellipse
      className={FILLS[color]}
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      transform={turn ? `rotate(${turn} ${cx} ${cy})` : undefined}
    />
  );
}

export function Line({ d }: { d: string }) {
  return <path d={d} />;
}

export function Cord({
  color,
  d,
  width = 2.1,
}: {
  color: keyof typeof BARE_STROKES;
  d: string;
  width?: number;
}) {
  return <path className={BARE_STROKES[color]} strokeWidth={width} d={d} />;
}

export function Dots({
  color = "ink",
  at,
  r = 0.8,
}: {
  color?: Color;
  at: [number, number][];
  r?: number;
}) {
  return (
    <g className={FILLS[color]} stroke="none">
      {at.map(([cx, cy]) => (
        <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={r} />
      ))}
    </g>
  );
}
