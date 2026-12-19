import { Dots, Line, Shape } from "../gifts/shapes";
import { type Limb, Limbs } from "./Limbs";

const TRUNK_AND_ROOTS: Limb[] = [
  { width: 13, d: "M60 54C58 62 62 70 60 80" },
  { width: 6, d: "M57 79C50 88 38 83 31 92C27 97 29 102 23 105" },
  { width: 6, d: "M63 79C70 87 80 84 88 92C92 97 91 101 98 105" },
  { width: 5.4, d: "M58 81C54 92 46 95 42 107" },
  { width: 5.4, d: "M62 81C65 92 75 95 78 109" },
  { width: 5.4, d: "M60 82C61 92 58 100 60 112" },
  { width: 3.4, d: "M35 87C25 84 19 89 11 96" },
  { width: 3.4, d: "M85 88C95 84 102 89 109 95" },
];

const BARE_BOUGHS: Limb[] = [
  { width: 7, d: "M59 56C50 43 36 44 27 32C22 25 24 18 16 10" },
  { width: 7, d: "M61 54C70 45 84 46 94 34C99 28 97 20 105 13" },
  { width: 6, d: "M60 52C56 38 66 28 61 7" },
  { width: 4, d: "M31 37C24 41 17 37 9 43" },
  { width: 4, d: "M87 41C96 44 103 39 111 45" },
  { width: 4, d: "M42 42C46 34 39 26 43 16" },
  { width: 4, d: "M77 44C80 36 75 28 81 18" },
];

function Soil() {
  return (
    <Shape
      color="earth"
      d="M6 82C30 76 90 76 114 82C117 94 113 108 105 115C80 119 40 119 15 115C7 108 3 94 6 82Z"
    />
  );
}

function Turf() {
  return (
    <>
      <Shape
        color="leaf"
        d="M6 84C5 78 11 79 13 76C20 77 24 73 30 75C38 73 44 74 50 73L70 73C76 74 82 73 90 75C96 73 101 77 107 76C109 79 115 78 114 84C90 80 76 83 60 81C44 83 30 80 6 84Z"
      />
      <Dots
        color="straw"
        at={[
          [17, 106],
          [33, 108],
          [89, 107],
          [106, 105],
          [69, 106],
          [49, 109],
        ]}
        r={1.9}
      />
    </>
  );
}

function Canopy() {
  return (
    <>
      <Shape
        color="leaf"
        d="M30 62C18 66 5 56 9 45C1 36 7 22 19 22C23 9 40 4 50 10C58 1 76 2 82 12C96 8 109 18 105 29C117 36 115 54 103 56C97 66 82 66 76 59C70 66 54 67 48 59C44 64 36 65 30 62Z"
      />
      <Line d="M22 38C26 34 32 35 34 39M44 24C48 20 54 21 56 25M74 28C78 24 84 25 86 29M56 44C60 40 66 41 68 45M84 46C88 43 93 44 95 47" />
    </>
  );
}

export function DryLeaf({
  at: [x, y],
  turn = 0,
}: {
  at: [number, number];
  turn?: number;
}) {
  return (
    <Shape
      color="persimmon"
      transform={`translate(${x} ${y}) rotate(${turn})`}
      d="M0 0C-7 2 -8 10 -3 14C4 12 5 5 0 0ZM0 0L-2 10"
    />
  );
}

function ThrivingTree() {
  return (
    <>
      <Soil />
      <Limbs limbs={TRUNK_AND_ROOTS} />
      <Turf />
      <Canopy />
    </>
  );
}

function WitheredTree() {
  return (
    <>
      <Limbs limbs={[...BARE_BOUGHS, ...TRUNK_AND_ROOTS]} />
      <Line d="M58 60C59 63 58 67 59 71M62 66C63 69 62 73 63 76" />
      <Shape
        color="earth"
        d="M5 115C18 108 38 112 60 109C82 112 102 108 115 115C112 118.5 8 118.5 5 115Z"
      />
      <DryLeaf at={[43, 16]} />
      <DryLeaf at={[111, 46]} turn={-12} />
      <DryLeaf at={[28, 60]} turn={50} />
      <DryLeaf at={[90, 62]} turn={-60} />
    </>
  );
}

const TREES = { buried: ThrivingTree, bare: WitheredTree } as const;

export function TreeOnItsRoots({ roots }: { roots: keyof typeof TREES }) {
  const Tree = TREES[roots];
  return <Tree />;
}
