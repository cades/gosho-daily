import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

const FLIGHT_FEATHER_TURNS = [62, 44, 26, 8];

function LeftWing() {
  return (
    <>
      {FLIGHT_FEATHER_TURNS.map((turn) => (
        <g key={turn} transform={`translate(-34 -20) rotate(${turn})`}>
          <Shape color="soot" d="M-5.5 0V28C-5.5 37 5.5 37 5.5 28V0Z" />
        </g>
      ))}
      <Shape
        color="paper"
        d="M-3 -14C-12 -18 -20 -32 -34 -34C-46 -35 -55 -27 -56 -16C-52 -12 -47 -11 -44 -13C-43 -5 -35 -3 -31 -7C-29 4 -21 6 -18 0C-15 9 -8 11 -4 8Z"
      />
      <Line d="M-12 -11C-20 -15 -26 -23 -37 -24" />
    </>
  );
}

export function BirdWithTwoWings() {
  return (
    <g transform="translate(57 65) rotate(24) scale(.96)">
      <Cord color="soot" width={2.6} d="M-2.6 30V48M2.6 30V48" />
      <Shape color="soot" d="M-5 20L-10 34C-6 39 6 39 10 34L5 20Z" />
      <LeftWing />
      <g transform="scale(-1 1)">
        <LeftWing />
      </g>
      <Shape
        color="paper"
        d="M-3.6 -42C-4 -30 -9 -22 -9 -6C-9 12 -6 24 0 30C6 24 9 12 9 -6C9 -22 4 -30 3.6 -42Z"
      />
      <Shape color="straw" d="M-3 -50L0 -64L3 -50Z" />
      <Oval color="paper" at={[0, -46]} size={[5.6, 6.6]} />
      <Dots color="persimmon" at={[[0, -48]]} r={3} />
    </g>
  );
}
