import { Cord, Dots, Line, Shape } from "../gifts/shapes";

function WhiteBird() {
  return (
    <g transform="translate(23.5 -2.5) scale(.8)" strokeWidth={2.2}>
      <Shape color="persimmon" d="M86 19.5L76 25L86 26Z" />
      <Shape
        color="paper"
        d="M101 25C103 15 110 8 117 6C118 15 115 23 109 28Z"
      />
      <Shape
        color="paper"
        d="M84 22C87 18 92 18 94 22C99 24 106 25 112 31L118 33C115 38 108 39 102 37C95 36 91 31 89 26Z"
      />
      <Shape color="paper" d="M106 30C104 21 99 12 91 6C88 14 91 25 98 31Z" />
      <Dots at={[[89, 22]]} r={1.2} />
    </g>
  );
}

function NeighingFace() {
  return (
    <>
      <Shape color="persimmon" d="M24 7L46 4L38 23L24 19Z" />
      <Shape
        color="paper"
        d="M-4 -11C10 -14 26 -10 41 -9C49 -8 54 -4 53 1C52 7 45 8 39 6C33 4 29 5 26 8C28 13 34 15 38 19C40 24 36 28 31 25C24 20 18 20 11 21C1 21 -7 14 -9 5"
      />
      <Shape color="paper" d="M33 5L43 7L41 11.500L33 9Z" />
      <Dots at={[[47, -3]]} r={1.4} />
      <Dots at={[[16, -2]]} r={2.5} />
    </>
  );
}

function SilentFace() {
  return (
    <>
      <Shape
        color="paper"
        d="M-4 -11C8 -14 20 -10 34 -8C45 -7 51 -2 50 5C49 11 44 14 37 13C29 13 21 19 12 21C1 21 -7 14 -9 5M49 6C46 7.500 42 8 38 7"
      />
      <Dots at={[[45, -2]]} r={1.4} />
      <Shape color="ink" d="M15 -5L12 2C15 3 18 -2 15 -5Z" />
    </>
  );
}

function EarsAndForelock() {
  return (
    <>
      <Shape color="paper" d="M2 -10C2 -18 6 -23 11 -25C13 -19 12 -13 9 -9Z" />
      <Shape color="soot" d="M-6 -11C1 -18 9 -15 17 -6C11 -7 5 -5 -1 -3Z" />
      <Shape color="paper" d="M-8 -8C-10 -16 -7 -22 -3 -26C2 -21 3 -14 1 -9Z" />
    </>
  );
}

function Knoll() {
  return (
    <>
      <Shape
        color="leaf"
        d="M3 116C4 106 16 101 32 102C50 103 62 97 82 99C102 100 116 107 117 116Z"
      />
      <Line d="M24 111L22 107M28 111L29 106M92 110L90 106M96 110L98 105" />
    </>
  );
}

const POSES = {
  neighing: {
    neck: "M4 110C2 94 6 84 16 78C27 70 30 60 34 48L58 60C58 76 70 88 72 108Z",
    mane: "M38 37C28 31 18 34 12 42C17 42 20 43 21 45C13 47 9 53 7 61C12 59 15 59 17 61C11 65 8 71 7 80C20 84 31 72 38 57Z",
    head: "translate(41 51) rotate(-44)",
    Face: NeighingFace,
    Sky: WhiteBird,
  },
  silent: {
    neck: "M4 110C2 94 6 84 16 78C28 62 44 42 64 37L74 66C64 72 70 92 72 108Z",
    mane: "M79 31C54 25 30 46 14 74C15 81 18 86 22 89C23 83 25 79 28 77C29 82 31 85 35 87C35 79 37 73 41 69C42 74 44 77 48 79C49 67 56 55 73 46Z",
    head: "translate(74 44) rotate(66)",
    Face: SilentFace,
    Sky: null,
  },
} as const;

export function WhiteHorse({ pose }: { pose: keyof typeof POSES }) {
  const { neck, mane, head, Face, Sky } = POSES[pose];
  return (
    <>
      {Sky && <Sky />}
      <Shape color="paper" d={neck} />
      <g transform={head}>
        <Face />
      </g>
      <Shape color="soot" d={mane} />
      <g transform={head}>
        <EarsAndForelock />
      </g>
      <Knoll />
    </>
  );
}
