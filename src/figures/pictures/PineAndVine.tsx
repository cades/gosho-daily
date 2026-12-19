import { Cord, Dots, Line, Shape } from "../gifts/shapes";
import { type Limb, Limbs } from "./Limbs";
import { DryLeaf } from "./TreeOnItsRoots";

type Point = [number, number];
type Spot = { at: Point; scale?: number };

function Ground() {
  return (
    <>
      <Shape
        color="earth"
        d="M4 112C20 102 42 104 60 104C80 104 102 102 116 112C112 118 8 118 4 112Z"
      />
      <Shape
        color="soot"
        d="M88 108C87 99 94 95 100 98C108 97 112 103 110 109C104 111 94 111 88 108Z"
      />
    </>
  );
}

const ROOTS: Limb[] = [
  { width: 5, d: "M56 100C52 105 46 105 40 107" },
  { width: 5, d: "M61 100C65 105 71 105 77 107" },
];

function NeedlePad({ at: [x, y], scale = 1 }: Spot) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Shape
        color="leaf"
        d="M-25 7C-31 1 -25 -7 -16 -6C-13 -14 -2 -16 4 -10C12 -15 22 -10 21 -4C29 -3 30 5 24 7C10 10 -12 10 -25 7Z"
      />
      <Line d="M-14 3L-11 -3L-8 3M1 1L4 -5L7 1M14 4L17 -2L20 4" />
    </g>
  );
}

function BlossomCluster({ at: [x, y], scale = 1 }: Spot) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Shape
        color="indigo"
        d="M0 -2C6 -4 10 0 8 5C10 9 8 12 6 13C7 17 5 20 3 20C3 24 1 26 0 27C-1 26 -3 24 -3 20C-5 20 -7 17 -6 13C-8 12 -10 9 -8 5C-10 0 -6 -4 0 -2Z"
      />
      <Dots
        color="paper"
        at={[
          [-3.5, 4],
          [3.5, 4],
          [0, 10],
          [-2, 16],
        ]}
        r={1.5}
      />
    </g>
  );
}

function LivingVine({ d }: { d: string }) {
  return (
    <>
      <path d={d} strokeWidth={7.2} />
      <Cord color="straw" width={3.8} d={d} />
    </>
  );
}

function DeadVine({ d }: { d: string }) {
  return (
    <>
      <path d={d} strokeWidth={5.8} />
      <Cord color="persimmon" width={2.4} d={d} />
    </>
  );
}

function ShortPine() {
  return (
    <>
      <Limbs
        limbs={[
          ...ROOTS,
          { width: 11, d: "M58 101C54 98 66 90 60 76C58 70 60 66 62 62" },
          { width: 5, d: "M60 84C50 82 42 80 34 76" },
        ]}
      />
      <LivingVine d="M50 101C52 96 64 100 68 92M53 86C56 80 64 82 68 75" />
      <NeedlePad at={[34, 76]} scale={0.75} />
      <NeedlePad at={[62, 60]} />
      <BlossomCluster at={[76, 72]} scale={0.85} />
    </>
  );
}

function TallPine() {
  return (
    <>
      <Limbs
        limbs={[
          ...ROOTS,
          { width: 12, d: "M58 101C52 92 68 82 62 66C56 52 64 38 60 18" },
          { width: 5, d: "M62 74C74 72 82 68 90 64" },
          { width: 5, d: "M59 52C48 50 38 48 30 44" },
        ]}
      />
      <LivingVine d="M49 101C51 96 64 100 68 91M53 86C56 79 68 81 72 72M53 67C56 60 66 62 69 54M51 48C54 41 66 43 69 35" />
      <NeedlePad at={[92, 62]} scale={0.85} />
      <NeedlePad at={[28, 42]} scale={0.9} />
      <NeedlePad at={[62, 18]} />
      <BlossomCluster at={[78, 30]} scale={0.85} />
      <BlossomCluster at={[42, 56]} scale={0.85} />
      <BlossomCluster at={[84, 74]} scale={0.85} />
    </>
  );
}

const BARE_PINE: Limb[] = [
  ...ROOTS,
  { width: 12, d: "M58 101C52 92 68 82 62 66C56 54 61 44 60 34" },
  { width: 7, d: "M60 36C58 26 64 18 61 8" },
  { width: 5, d: "M62 74C74 72 84 68 98 56" },
  { width: 5, d: "M59 52C48 50 36 46 20 34" },
  { width: 4, d: "M60 32C70 30 80 26 88 14" },
  { width: 3.4, d: "M84 67C90 70 98 72 108 70" },
  { width: 3.4, d: "M36 45C30 48 24 52 12 50" },
  { width: 3.4, d: "M60 30C52 26 46 20 42 10" },
];

function WitheredPine() {
  return (
    <>
      <Limbs limbs={BARE_PINE} />
      <Line d="M57 60C58 63 58 66 59 69M64 80C62 84 60 87 59 91" />
      <DeadVine d="M49 101C51 96 64 100 68 91M53 86C56 79 68 81 72 72M53 67C56 60 66 62 69 54M48 49C42 53 46 60 41 64C37 68 42 72 39 77M91 62C86 67 93 72 88 78" />
      <DryLeaf at={[39, 77]} turn={10} />
      <DryLeaf at={[88, 78]} turn={-25} />
      <DryLeaf at={[22, 88]} turn={60} />
    </>
  );
}

const PINES = {
  short: ShortPine,
  tall: TallPine,
  withered: WitheredPine,
} as const;

export function PineAndVine({ pine }: { pine: keyof typeof PINES }) {
  const Pine = PINES[pine];
  return (
    <>
      <Ground />
      <Pine />
    </>
  );
}
