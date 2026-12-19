import { Cord, Line, Oval, Shape } from "../gifts/shapes";
import { type Limb, Limbs } from "./Limbs";

const PLUM_TREE: Limb[] = [
  { width: 13, d: "M15 111C18 92 10 74 14 56C16 46 20 40 30 37" },
  { width: 7, d: "M24 38C46 30 84 40 112 33" },
  { width: 5.5, d: "M14 52C10 42 8 34 8 20" },
  { width: 5, d: "M34 35C40 26 38 20 43 11" },
  { width: 5, d: "M92 35C96 26 93 20 99 11" },
  { width: 4, d: "M70 34C72 28 70 24 72 18" },
];

function Leaf({ place: [x, y, turn] }: { place: [number, number, number] }) {
  return (
    <Shape
      color="leaf"
      transform={`translate(${x} ${y}) rotate(${turn})`}
      d="M0 0C4 -8 14 -9 21 -2C14 5 5 6 0 0ZM3 0H13"
    />
  );
}

function Plum({ at: [x, y] }: { at: [number, number] }) {
  return (
    <>
      <Oval color="straw" at={[x, y]} size={[6.4, 6.6]} />
      <path d={`M${x + 1} ${y - 6}q-4 4 -1 8`} strokeWidth={1.4} />
    </>
  );
}

function HungRobe() {
  return (
    <>
      <Shape
        color="indigo"
        d="M60 34L28 37C26 50 26 62 28 75L50 73V113H94V73L114 75C116 62 116 50 114 37L84 34Z"
      />
      <Line d="M50 73V56M94 73V56M69 79C63 90 61 101 61 113" />
      <Cord
        color="persimmon"
        width={3}
        d="M32 42C31 52 31 62 32 70M110 42C111 52 111 62 110 70"
      />
      <Cord color="persimmon" width={3} d="M54 107H57M66 107H90" />
      <Shape color="soot" d="M62 34C68 37 76 37 82 34L72 58Z" />
      <Shape
        color="paper"
        d="M62 33L56 35C58 48 64 60 73 68L77 62C69 54 64 45 62 33Z"
      />
      <Shape
        color="paper"
        d="M82 33L88 35C86 52 80 68 72 82L66 76C75 64 81 50 82 33Z"
      />
    </>
  );
}

export function RobeOnPlumTree() {
  return (
    <>
      <Limbs limbs={PLUM_TREE} />
      <HungRobe />
      <Leaf place={[42, 14, -20]} />
      <Leaf place={[9, 26, -60]} />
      <Leaf place={[97, 14, -10]} />
      <Leaf place={[72, 22, -50]} />
      <Leaf place={[38, 26, 190]} />
      <Plum at={[28, 13]} />
      <Plum at={[52, 25]} />
      <Plum at={[64, 17]} />
      <Plum at={[86, 18]} />
      <Plum at={[107, 25]} />
      <Plum at={[8, 45]} />
    </>
  );
}
