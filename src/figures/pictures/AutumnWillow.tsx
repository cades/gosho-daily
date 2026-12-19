import { Shape } from "../gifts/shapes";
import { type Limb, Limbs } from "./Limbs";
import { ScenePanel } from "./ScenePanel";

type Placement = [x: number, y: number, turn: number];

const BOUGHS: Limb[] = [
  { width: 14, d: "M98 103C102 82 105 60 98 40" },
  { width: 5, d: "M96 105C92 108 89 108 85 109" },
  { width: 5, d: "M100 105C103 108 106 108 109 109" },
  { width: 9, d: "M98 40C92 20 74 13 50 16" },
  { width: 5, d: "M50 16C38 16 30 18 24 24" },
  { width: 6, d: "M100 46C102 32 104 24 105 15" },
];

const STRANDS = [
  "M26 22C19 40 26 56 21 74",
  "M50 16C43 38 51 58 44 82",
  "M74 18C67 36 74 50 68 66",
];

const LEAVES_ON_STRANDS: Placement[] = [
  [23, 32, 34],
  [22, 40, -36],
  [23, 50, 36],
  [23, 60, -34],
  [21, 73, 6],
  [47, 27, 36],
  [46, 36, -34],
  [47, 46, 36],
  [47, 56, -32],
  [47, 66, 36],
  [44, 81, 4],
  [71, 28, 36],
  [70, 37, -34],
  [71, 47, 36],
  [71, 54, -34],
  [68, 65, 10],
];

const FALLING_LEAVES: Placement[] = [
  [71, 87, -66],
  [38, 83, 58],
  [64, 89, 42],
];

const LEAVES_ON_GROUND: Placement[] = [
  [12, 106, -84],
  [40, 110, -98],
  [63, 108, -80],
];

function Leaves({ places }: { places: Placement[] }) {
  return places.map(([x, y, turn]) => (
    <Shape
      key={`${x} ${y}`}
      color="straw"
      transform={`translate(${x} ${y}) rotate(${turn})`}
      d="M0 0C4.5 5 4.5 12 0 20C-4.5 12 -4.5 5 0 0Z"
    />
  ));
}

export function AutumnWillow() {
  return (
    <>
      <ScenePanel color="indigo" />
      <Shape
        color="earth"
        d="M4 103C30 97 80 99 116 102Q116 116 102 116H18Q4 116 4 103Z"
      />
      <path d={STRANDS.join("")} />
      <Leaves places={LEAVES_ON_STRANDS} />
      <Limbs limbs={BOUGHS} />
      <Leaves places={[...FALLING_LEAVES, ...LEAVES_ON_GROUND]} />
    </>
  );
}
