import { Dots, Oval, Shape } from "../gifts/shapes";
import { type Limb, Limbs } from "./Limbs";

type Placement = { at: [number, number]; turn?: number };

const BOUGH: Limb[] = [
  { width: 11, d: "M8 107C24 103 34 92 48 83C60 75 72 75 82 65" },
  { width: 7, d: "M82 65C90 57 99 52 112 50" },
  { width: 6, d: "M42 86C38 71 27 67 21 54C17 45 19 35 13 24" },
  { width: 5.6, d: "M61 76C61 61 50 54 51 40C52 30 59 25 58 12" },
  { width: 5, d: "M84 63C86 50 79 42 83 31C86 22 94 20 97 11" },
  { width: 5, d: "M66 76C80 80 92 90 110 88" },
  { width: 4, d: "M30 66C35 57 30 49 36 39" },
  { width: 4, d: "M52 46C59 43 64 45 71 39" },
];

const SNOW = {
  drift:
    "M-17 3C-21 -1 -16 -8 -10 -6C-7 -11 2 -11 5 -6.5C10 -10 16 -6 16 -2.5C20 0 18 4 14 4C9 5 6 2 1 3.5C-5 6 -10 1 -17 3Z",
  clump:
    "M-9 2.5C-13 -1 -9 -7 -4.5 -5C-1 -9 6 -7 7 -3C12 -2 11 3.5 7 3.5C3 5 1 2 -2 3.5C-5 5 -7 3 -9 2.5Z",
} as const;

function Snow({
  at: [x, y],
  turn = 0,
  as,
}: Placement & { as: keyof typeof SNOW }) {
  return (
    <Shape
      color="paper"
      transform={`translate(${x} ${y}) rotate(${turn})`}
      d={SNOW[as]}
    />
  );
}

export function Blossom({ at: [x, y], turn = 0 }: Placement) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Shape
        color="persimmon"
        d="M4 -5.3A5 5 0 1 1 6.4 2A5 5 0 1 1 0 6.6A5 5 0 1 1 -6.4 2A5 5 0 1 1 -4 -5.3A5 5 0 1 1 4 -5.3Z"
      />
      <Dots color="straw" at={[[0, 0]]} r={3.2} />
    </g>
  );
}

function SnowCover() {
  return (
    <>
      <Snow as="drift" at={[25, 93]} turn={-32} />
      <Snow as="clump" at={[52, 75]} turn={-28} />
      <Snow as="clump" at={[73, 67]} turn={-28} />
      <Snow as="drift" at={[101, 47]} turn={-12} />
      <Snow as="drift" at={[95, 81]} turn={14} />
      <Snow as="clump" at={[28, 57]} turn={6} />
      <Snow as="clump" at={[64, 38]} turn={-18} />
      <Snow as="clump" at={[12, 22]} turn={-8} />
      <Snow as="clump" at={[92, 17]} turn={-38} />
      <Dots
        color="paper"
        at={[
          [34, 12],
          [78, 11],
          [44, 62],
          [112, 68],
          [64, 100],
          [36, 112],
          [94, 108],
          [7, 74],
        ]}
        r={2.2}
      />
    </>
  );
}

function Blossoms() {
  return (
    <>
      <Blossom at={[15.5, 25]} turn={-12} />
      <Blossom at={[37, 41]} turn={20} />
      <Blossom at={[25, 63]} turn={8} />
      <Blossom at={[58, 15]} turn={14} />
      <Blossom at={[69, 40]} turn={-20} />
      <Blossom at={[97, 15]} turn={6} />
      <Blossom at={[106, 50]} turn={-14} />
      <Blossom at={[81, 65]} turn={24} />
      <Blossom at={[105, 88]} turn={10} />
      <Blossom at={[51, 82]} turn={-8} />
      <Oval color="persimmon" at={[90, 81]} size={[3.4, 4]} />
      <Oval color="persimmon" at={[23, 95]} size={[3.4, 4]} />
      <Oval color="persimmon" at={[86, 30]} size={[3.4, 4]} />
    </>
  );
}

const SEASONS = { winter: SnowCover, spring: Blossoms } as const;

export function PlumBough({ season }: { season: keyof typeof SEASONS }) {
  const Season = SEASONS[season];
  return (
    <>
      <Limbs limbs={BOUGH} />
      <Season />
    </>
  );
}
