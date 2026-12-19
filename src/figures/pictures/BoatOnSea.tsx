import type { ComponentProps } from "react";

import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";
import { Sea } from "./LeakingShip";

type Color = ComponentProps<typeof Shape>["color"];

function Passenger({
  at: [x, y],
  robe,
  scale = 1,
}: {
  at: [number, number];
  robe: Color;
  scale?: number;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      strokeWidth={1.8 / scale}
    >
      <Shape color={robe} d="M-12 30C-12 14 -8 8 0 8C8 8 12 14 12 30Z" />
      <Oval color="straw" at={[1, 0]} size={[8, 9]} />
      <Shape color="soot" d="M-4 -9L-7 -15L0 -16L1 -9Z" />
      <Shape
        color="soot"
        d="M8 -4C3 -5 2 -1 0 3C-3 8 -8 5 -8 -1C-8 -7 -4 -11 1 -10C5 -10 8 -8 8 -4Z"
      />
      <Dots at={[[6, 0]]} r={1.3} />
    </g>
  );
}

function SmallBoat() {
  return (
    <>
      <Passenger at={[40, 41]} robe="leaf" scale={1.35} />
      <Passenger at={[74, 41]} robe="persimmon" scale={1.35} />
      <Shape
        color="earth"
        d="M10 70C26 80 92 80 112 68C112 88 100 106 88 106H34C20 106 10 90 10 70Z"
      />
      <Line d="M14 84C36 92 86 92 108 82" />
      <path d="M100 48L80 104" strokeWidth={7} />
      <Cord color="straw" width={3.4} d="M100 48L80 104" />
      <Shape
        color="persimmon"
        d="M72 58C78 64 85 65 91 62L94 70C86 77 72 77 64 70Z"
      />
      <Oval color="straw" at={[94.5, 64.5]} size={[4.6, 5]} />
    </>
  );
}

const DECK_HANDS: { x: number; robe: Color }[] = [
  { x: 33, robe: "indigo" },
  { x: 46, robe: "leaf" },
  { x: 59, robe: "persimmon" },
  { x: 72, robe: "indigo" },
];

function BattenedSail({ d, battens }: { d: string; battens: string }) {
  return (
    <>
      <Shape color="straw" d={d} />
      <Line d={battens} />
    </>
  );
}

function Treasure() {
  return (
    <>
      <Oval color="straw" at={[92, 60]} size={[7, 8]} />
      <Line d="M89 53L92 50L95 53" />
      <Shape color="persimmon" d="M97 50H114V66H97Z" />
      <Line d="M97 55.500H114M105.500 53V58.500" />
    </>
  );
}

function GreatShip() {
  return (
    <>
      <path d="M46 4V70M84 12V70" strokeWidth={6.4} />
      <Cord color="soot" width={2.8} d="M46 4V70M84 12V70" />
      <Shape color="persimmon" d="M46 4L26 2L31 7L26 12.500L46 11Z" />
      <BattenedSail
        d="M24 19L62 12C68 24 68 37 64 48L22 50C18 40 18 30 24 19Z"
        battens="M20 30L66 24M20 40L66.500 36.500"
      />
      <BattenedSail
        d="M74 18L98 12C104 24 104 36 100 46L74 48C71 38 71 28 74 18Z"
        battens="M72 28L102 24M72 38L102 35"
      />
      <Treasure />
      {DECK_HANDS.map(({ x, robe }) => (
        <Passenger key={x} at={[x, 61]} robe={robe} scale={0.7} />
      ))}
      <Shape
        color="earth"
        d="M3 56L22 58C26 68 34 70 46 70H88C98 70 108 66 117 58C116 78 108 96 98 108H22C10 96 4 76 3 56Z"
      />
      <Cord color="persimmon" width={3.4} d="M8.500 76C34 84 86 84 111 75" />
      <Line d="M11 86C34 93 86 93 107 86" />
      <Line d="M7 72C34 80.500 86 80.500 113 71" />
    </>
  );
}

const BOATS = { small: SmallBoat, great: GreatShip } as const;

export function BoatOnSea({ size }: { size: keyof typeof BOATS }) {
  const Boat = BOATS[size];
  return (
    <>
      <Boat />
      <Sea />
    </>
  );
}
