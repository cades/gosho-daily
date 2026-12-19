import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

function ToePrint() {
  return (
    <>
      <Shape
        color="ink"
        d="M-3 -28C-19 -27 -31 -10 -29 8C-27 23 -8 26 -3 14C0 2 0 -16 -3 -28Z"
      />
      <Shape
        color="indigo"
        stroke="none"
        d="M-4.5 -15C-14 -17 -23 -11 -28 -1C-29 19 -10 25 -4 12C-2 2 -2.5 -7 -4.5 -15Z"
      />
      <Oval color="ink" at={[-13, 28]} size={[4, 2.6]} turn={-20} />
    </>
  );
}

function OxLeg({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <Shape
        color="earth"
        d="M-11 3H11C11 12 9 17 9 24L10 35H-10L-9 24C-9 17 -11 12 -11 3Z"
      />
      <Shape
        color="straw"
        d="M-10 35H10L14 47C10 52 2 51 0 48C-2 51 -10 52 -14 47Z"
      />
      <Line d="M0 37V48" />
    </g>
  );
}

export function HoofprintPuddle() {
  return (
    <>
      <Shape
        color="soot"
        d="M3 78C1 50 24 36 58 38C96 36 119 52 117 78C118 106 96 117 60 117C22 117 1 106 3 78Z"
      />
      <OxLeg x={72} />
      <OxLeg x={101} />
      <g transform="translate(45 80) rotate(16) scale(.94)">
        <ToePrint />
        <g transform="scale(-1 1)">
          <ToePrint />
        </g>
        <Cord
          color="straw"
          width={2.4}
          d="M-21 2C-18 -1 -14 -1 -11 2M10 8C13 5 17 5 20 8"
        />
      </g>
      <Dots
        color="earth"
        at={[
          [12, 72],
          [106, 70],
          [94, 100],
          [104, 88],
          [80, 110],
          [24, 54],
        ]}
        r={2}
      />
    </>
  );
}
