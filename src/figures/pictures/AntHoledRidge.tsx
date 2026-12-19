import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

type Point = [number, number];

function RicePlant({ at: [x, y] }: { at: Point }) {
  return (
    <Shape
      color="leaf"
      transform={`translate(${x} ${y})`}
      d="M-3 0C-5 -16 -7 -25 -12 -31C-4 -30 -1 -23 0 -16C0 -28 2 -38 7 -44C8 -33 6 -24 4 -14C6 -20 9 -24 14 -25C10 -18 6 -10 4 0Z"
    />
  );
}

function Ant({ at: [x, y], turn = 0 }: { at: Point; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Line d="M-1 0L-6 8M1 0V8M3 0L8 8M12 -6L15 -12M14 -5L20 -8" />
      <Oval color="soot" at={[-8, -3]} size={[7, 5]} />
      <Oval color="soot" at={[1.5, -2]} size={[3.4, 2.8]} />
      <Oval color="soot" at={[9.5, -3.5]} size={[4.8, 4.2]} />
    </g>
  );
}

function PaddyWater() {
  return (
    <>
      <Shape
        color="indigo"
        d="M3 51C8 47 12 47 17 51C22 55 27 55 32 51C36 48 40 48 43 50C39 68 36 90 34 116H8C5 116 3 114 3 111Z"
      />
      <Cord color="straw" width={2.6} d="M10 66H26M10 82H18M14 98H26" />
    </>
  );
}

function Ridge() {
  return (
    <>
      <Shape
        color="earth"
        d="M34 116C36 88 40 58 46 42C50 34 82 34 87 42C94 58 95 82 98 102H112C116 102 117 104 117 107V111C117 114 115 116 112 116Z"
      />
      <Dots
        at={[
          [55, 50],
          [74, 48],
          [46, 92],
          [88, 92],
          [52, 108],
        ]}
        r={1.6}
      />
    </>
  );
}

function LeakThroughHole() {
  return (
    <>
      <Shape
        color="indigo"
        d="M40 58C50 54 55 62 63 65C73 68 80 62 91 64C105 67 109 82 110 99C116 99 118 105 113 108H93C88 105 90 99 96 99C96 88 95 77 88 75C78 74 71 79 61 76C51 73 48 67 38 70Z"
      />
      <Cord
        color="straw"
        width={2.4}
        d="M47 63C52 65 55 70 62 71M96 70C101 76 103 84 103 94"
      />
    </>
  );
}

export function AntHoledRidge() {
  return (
    <>
      <RicePlant at={[14, 54]} />
      <RicePlant at={[33, 53]} />
      <Ridge />
      <PaddyWater />
      <LeakThroughHole />
      <Ant at={[65, 28]} />
      <Ant at={[67, 94]} turn={-8} />
    </>
  );
}
