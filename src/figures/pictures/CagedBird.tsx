import type { ComponentProps } from "react";

import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

type Color = ComponentProps<typeof Shape>["color"];

function Songbird() {
  return (
    <g transform="translate(3 0)">
      <Shape color="soot" d="M44 76L31 92L38 97L53 86Z" />
      <Shape
        color="leaf"
        d="M41 80C42 64 50 58 54 50C57 42 67 39 73 45C78 50 78 57 77 64C77 80 66 92 54 91C46 90 41 87 41 80Z"
      />
      <Shape
        color="straw"
        stroke="none"
        d="M75.5 57C70 58 67 62 67 69C66 78 60 85 54 90C66 90 76 80 76 64Z"
      />
      <Dots at={[[68, 49]]} r={2.2} />
      <Shape
        color="soot"
        d="M43 78C44 69 51 64 58 66C62 73 58 83 47 86C44 85 42 82 43 78Z"
      />
      <Line d="M52 89V96M61 88V96" />
    </g>
  );
}

function OpenBeak() {
  return (
    <>
      <Shape color="ink" d="M80 49L85 41L87 51Z" />
      <Shape color="persimmon" d="M76 43L89 35L80 49Z" />
      <Shape color="persimmon" d="M80 49L91 52L79 57Z" />
    </>
  );
}

function CageBack() {
  return (
    <>
      <Cord color="soot" width={3} d="M32 96H88" />
      <Cord
        color="persimmon"
        width={3}
        d="M60 20C51 14 53 4 60 4S69 14 60 20"
      />
    </>
  );
}

function CageBars() {
  return (
    <>
      <Line d="M42 104V56C42 40 50 28 60 24M54 104V56C54 42 57 30 60 24M66 104V56C66 42 63 30 60 24M78 104V56C78 40 70 28 60 24" />
      <path strokeWidth={6} d="M31 104V56C31 36 44 24 60 24S89 36 89 56V104" />
      <Cord
        color="straw"
        width={2.6}
        d="M31 104V56C31 36 44 24 60 24S89 36 89 56V104"
      />
      <Shape color="earth" d="M24 103H96L93 115H27Z" />
      <Shape color="earth" d="M53 25C53 19 67 19 67 25Z" />
    </>
  );
}

function Song() {
  return (
    <Cord
      color="persimmon"
      width={3}
      d="M98 34C101 40 101 48 99 54M106 28C111 37 111 51 106 60M114 22C120 35 120 53 113 66"
    />
  );
}

type Flight = { place: string; color: Color };

const FLOCK: Flight[] = [
  { place: "translate(21 19) scale(-.86 .86) rotate(-12)", color: "paper" },
  { place: "translate(99 20) scale(.86) rotate(-12)", color: "persimmon" },
  { place: "translate(16.5 52) scale(-.72 .72)", color: "indigo" },
  { place: "translate(103.5 57) scale(.72)", color: "paper" },
  { place: "translate(16 85) scale(-.7 .7) rotate(10)", color: "persimmon" },
  { place: "translate(104 90) scale(.7) rotate(10)", color: "indigo" },
];

function FlyingBird({ place, color }: Flight) {
  return (
    <g transform={place} strokeWidth={2}>
      <Shape color="straw" d="M-13 0L-21 4L-13 6Z" />
      <Shape color={color} d="M4 4C5 -7 11 -14 19 -17C20 -7 17 1 11 7Z" />
      <Shape
        color={color}
        d="M-14 2C-12 -3 -6 -3 -4 1C2 3 8 4 14 9L21 11C18 16 11 18 4 16C-4 15 -9 11 -11 6Z"
      />
      <Shape color={color} d="M8 9C7 0 1 -10 -8 -15C-10 -7 -7 4 0 10Z" />
      <Dots at={[[-9, 2]]} r={1.4} />
    </g>
  );
}

export function CagedBird({
  flockGathers = false,
}: {
  flockGathers?: boolean;
}) {
  return (
    <>
      <CageBack />
      <Songbird />
      <CageBars />
      <OpenBeak />
      {flockGathers ? (
        FLOCK.map((flight) => <FlyingBird key={flight.place} {...flight} />)
      ) : (
        <Song />
      )}
    </>
  );
}
