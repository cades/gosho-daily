import { Cord, Line, Oval, Shape } from "../gifts/shapes";

type Point = [number, number];

const SPOKE_TURNS = [0, 45, 90, 135];

function Wheel({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${x} ${y}) scale(.72 1)`}>
      {SPOKE_TURNS.map((turn) => (
        <g key={turn} transform={`rotate(${turn})`}>
          <path d="M0 -28V28" strokeWidth={6.4} />
          <Cord color="straw" width={2.8} d="M0 -28V28" />
        </g>
      ))}
      <Shape
        color="earth"
        fillRule="evenodd"
        d="M-34 0A34 34 0 1 1 34 0A34 34 0 1 1 -34 0ZM-26 0A26 26 0 1 1 26 0A26 26 0 1 1 -26 0Z"
      />
      <Oval color="soot" at={[0, 0]} size={[8, 8]} />
    </g>
  );
}

function Shaft({ d }: { d: string }) {
  return (
    <>
      <path d={d} strokeWidth={7.4} />
      <Cord color="soot" width={3.8} d={d} />
    </>
  );
}

export function TwoWheeledCart() {
  return (
    <g transform="translate(-6 -5) scale(1.07)">
      <Wheel at={[84, 47]} />
      <Shaft d="M86 58L114 70" />
      <Shape color="straw" d="M8 48L46 33L99 55L61 72Z" />
      <Shape color="soot" d="M8 48L61 72V79L8 55ZM61 72L99 55V62L61 79Z" />
      <Line d="M20 43L74 66M33 38L87 60" />
      <Shaft d="M58 76L100 95M100 95L114 70" />
      <Wheel at={[34, 76]} />
    </g>
  );
}
