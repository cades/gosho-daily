import { Dots, Line, Shape } from "../gifts/shapes";
import { ScenePanel } from "./ScenePanel";

type Point = [number, number];

function Tuft({ at: [x, y], scale = 1 }: { at: Point; scale?: number }) {
  return (
    <Shape
      color="leaf"
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M-8 0C-9 -8 -12 -12 -16 -14C-9 -15 -5 -11 -3 -7C-3 -14 -1 -19 2 -22C5 -16 5 -11 3 -7C6 -11 10 -13 14 -12C11 -8 9 -5 8 0C4 2 -4 2 -8 0Z"
    />
  );
}

export function GreatEarth() {
  return (
    <>
      <ScenePanel color="paper" />
      <Shape color="straw" d="M4 19H26A3.5 3.5 0 0 1 26 26H4Z" />
      <Shape
        color="soot"
        d="M4 36L14 32L22 35L34 29L46 35L60 33L72 36L86 30L96 35L106 32L116 36V44H4Z"
      />
      <Shape
        color="earth"
        d="M4 40C40 36.5 80 36.5 116 40V102Q116 116 102 116H18Q4 116 4 102Z"
      />
      <g stroke="none">
        <Shape
          color="straw"
          d="M5 47C24 43 46 46 62 46C46 50 22 51 5 50ZM115 53C96 49 74 52 58 56C76 60 98 60 115 58ZM5 66C22 60 50 63 70 69C50 75 22 75 5 73ZM115 80C98 74 72 78 54 87C74 95 98 94 115 90Z"
        />
      </g>
      <Line d="M66 45H76M104 48H110M14 57H24M48 56H56M18 79C26 76 34 76 42 79M60 104C70 100 80 100 92 104" />
      <Dots
        at={[
          [48, 82],
          [78, 72],
          [100, 103],
          [54, 98],
        ]}
        r={1.6}
      />
      <Tuft at={[96, 46]} scale={0.22} />
      <Tuft at={[36, 64]} scale={0.4} />
      <Tuft at={[94, 78]} scale={0.6} />
      <Tuft at={[28, 108]} />
    </>
  );
}
