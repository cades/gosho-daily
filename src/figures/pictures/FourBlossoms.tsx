import type { ComponentProps } from "react";

import { Cord, Dots, Oval, Shape } from "../gifts/shapes";
import { type Limb, Limbs } from "./Limbs";
import { Blossom as PlumBlossom } from "./PlumBough";

type Point = [number, number];
type Placement = [...Point, number];
type Segment = ["C" | "L", ...Point[]];

function fivePetals(petal: Segment[]) {
  const petals = [0, 72, 144, 216, 288].map((degrees) => {
    const angle = (degrees * Math.PI) / 180;
    const turned = ([x, y]: Point) =>
      [
        Math.round(x * Math.cos(angle) - y * Math.sin(angle)),
        Math.round(x * Math.sin(angle) + y * Math.cos(angle)),
      ].join(" ");
    const outline = petal.map(
      ([command, ...points]) => command + points.map(turned).join(" "),
    );
    return `M0 0${outline.join("")}Z`;
  });
  return petals.join("");
}

const CHERRY = fivePetals([
  ["C", [-4, -5], [-9, -11], [-4, -14]],
  ["L", [0, -10], [4, -14]],
  ["C", [9, -11], [4, -5], [0, 0]],
]);

const PEACH = fivePetals([
  ["C", [-5, -6], [-14, -14], [0, -19]],
  ["C", [14, -14], [5, -6], [0, 0]],
]);

const DAMSON =
  "M3 -4A4 4 0 1 1 4.8 1.5A4 4 0 1 1 0 5A4 4 0 1 1 -4.8 1.5A4 4 0 1 1 -3 -4A4 4 0 1 1 3 -4Z";

function Blossoms({
  color,
  petals,
  heart,
  places,
}: {
  color: ComponentProps<typeof Shape>["color"];
  petals: string;
  heart: Omit<ComponentProps<typeof Dots>, "at">;
  places: Placement[];
}) {
  return (
    <>
      {places.map(([x, y, turn]) => (
        <Shape
          key={`${x} ${y}`}
          color={color}
          transform={`translate(${x} ${y}) rotate(${turn})`}
          d={petals}
        />
      ))}
      <Dots at={places.map(([x, y]) => [x, y])} {...heart} />
    </>
  );
}

function Leaf({ place: [x, y, turn] }: { place: Placement }) {
  return (
    <Shape
      color="leaf"
      transform={`translate(${x} ${y}) rotate(${turn})`}
      d="M0 0C8 -6 18 -5 27 0C18 5 8 5 0 0ZM5 0H17"
    />
  );
}

const CHERRY_STALKS = "M30 8L17 30M30 8L44 27M30 8L32 46";

function CherrySprig() {
  return (
    <>
      <path strokeWidth={5} d={CHERRY_STALKS} />
      <Cord color="leaf" width={2} d={CHERRY_STALKS} />
      <Limbs limbs={[{ width: 5.5, d: "M6 8C20 5 36 10 54 6" }]} />
      <Blossoms
        color="paper"
        petals={CHERRY}
        heart={{ color: "persimmon", r: 2.6 }}
        places={[
          [17, 29, 0],
          [44, 26, 25],
          [32, 47, 36],
        ]}
      />
    </>
  );
}

const PLUM_TWIGS: Limb[] = [
  { width: 7.5, d: "M112 57C102 50 100 38 90 30C82 24 78 16 71 9" },
  { width: 4.5, d: "M101 42C108 34 106 20 111 10" },
];

function PlumSprig() {
  return (
    <>
      <Limbs limbs={PLUM_TWIGS} />
      <g transform="translate(84 23) scale(1.35)" strokeWidth={1.5}>
        <PlumBlossom at={[0, 0]} turn={10} />
      </g>
      <PlumBlossom at={[102, 46]} turn={40} />
      <Oval color="persimmon" at={[110, 10]} size={[4.2, 4.8]} />
    </>
  );
}

function PeachSprig() {
  return (
    <>
      <Limbs
        limbs={[
          { width: 5.5, d: "M8 112C18 102 24 94 32 84C40 76 46 74 52 66" },
        ]}
      />
      <Leaf place={[38, 80, -18]} />
      <Leaf place={[34, 92, 48]} />
      <Leaf place={[24, 80, 232]} />
      <Blossoms
        color="persimmon"
        petals={PEACH}
        heart={{ color: "paper", r: 4 }}
        places={[[29, 86, -8]]}
      />
    </>
  );
}

function DamsonSprig() {
  return (
    <>
      <Limbs
        limbs={[
          { width: 5.5, d: "M113 112C102 106 92 98 86 88C82 80 76 74 68 68" },
        ]}
      />
      <Leaf place={[94, 90, -38]} />
      <Leaf place={[84, 98, 168]} />
      <Blossoms
        color="paper"
        petals={DAMSON}
        heart={{ color: "leaf", r: 2.4 }}
        places={[
          [72, 73, 0],
          [91, 74, 20],
          [80, 90, 40],
          [100, 92, 10],
          [90, 107, 55],
        ]}
      />
    </>
  );
}

export function FourBlossoms() {
  return (
    <>
      <CherrySprig />
      <PlumSprig />
      <PeachSprig />
      <DamsonSprig />
    </>
  );
}
