import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";
import { type Limb, Limbs } from "./Limbs";
import { ScenePanel } from "./ScenePanel";

const STAND: Limb[] = [
  { width: 5, d: "M41 60C40 76 27 78 25 111" },
  { width: 5, d: "M89 60C90 76 103 78 105 111" },
];

function Crystal() {
  return (
    <>
      <Oval color="paper" at={[65, 47]} size={[25, 25]} />
      <g stroke="none">
        <Shape
          color="indigo"
          opacity={0.45}
          d="M85 32A25 25 0 1 1 43 59C58 68 82 60 85 32Z"
        />
        <Shape
          color="indigo"
          d="M47 45C48 37 53 31 60 29C63 28 64 32 61 33C56 35 52 39 51 45C51 49 46 49 47 45Z"
        />
      </g>
    </>
  );
}

function Sunlight() {
  return (
    <>
      <ScenePanel color="paper" />
      <Shape color="straw" stroke="none" d="M44 60H86L68 94H62Z" />
      <Shape color="straw" stroke="none" d="M20 40L40 20L86 34L52 68Z" />
      <Cord
        color="persimmon"
        width={3.2}
        d="M28 8V10M8 28H10M14 14L15.5 15.5M42 14L40.5 15.5M14 42L15.5 40.5"
      />
      <Oval color="persimmon" at={[28, 28]} size={[14, 14]} />
    </>
  );
}

function KindledFire() {
  return (
    <>
      <Shape
        color="soot"
        d="M44 108L84 103L85 109L45 114ZM46 103L86 108L85 114L45 109Z"
      />
      <Shape
        color="persimmon"
        d="M65 109C53 109 47 101 50 93C52 88 55 87 56 82C60 85 61 87 61 90C65 86 66 82 65 77C74 83 81 92 80 99C79 105 74 109 65 109Z"
      />
      <Shape
        color="straw"
        d="M65 109C59 109 57 104 59 100C61 97 65 96 66 92C71 97 73 100 72 104C71 107 69 109 65 109Z"
      />
    </>
  );
}

function Moonlight() {
  return (
    <>
      <ScenePanel color="ink" />
      <Shape
        color="straw"
        stroke="none"
        opacity={0.35}
        d="M20 40L40 20L86 34L52 68Z"
      />
      <Oval color="paper" at={[28, 28]} size={[14, 14]} />
      <Dots
        color="straw"
        at={[
          [23, 24],
          [33, 33],
        ]}
        r={3}
      />
    </>
  );
}

function DrawnWater() {
  return (
    <>
      <Shape
        color="indigo"
        d="M65 75C70 82 73 86 72 90C70 96 60 96 58 90C57 86 60 82 65 75ZM47 73C50 77 52 80 51 83C50 87 44 87 43 83C42 80 44 77 47 73ZM83 73C86 77 88 80 87 83C86 87 80 87 79 83C78 80 80 77 83 73Z"
      />
      <Shape color="earth" d="M40 100H90C88 110 79 114 65 114S42 110 40 100Z" />
      <Oval color="indigo" at={[65, 100]} size={[25, 5]} />
      <Line d="M57 100H73" />
    </>
  );
}

const LIGHTS = {
  sun: { Sky: Sunlight, Drawn: KindledFire },
  moon: { Sky: Moonlight, Drawn: DrawnWater },
} as const;

export function CrystalBall({ facing }: { facing: keyof typeof LIGHTS }) {
  const { Sky, Drawn } = LIGHTS[facing];
  return (
    <>
      <Sky />
      <Limbs limbs={STAND} />
      <Crystal />
      <Drawn />
    </>
  );
}
