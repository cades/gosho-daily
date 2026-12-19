import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

const SPOKE_TURNS = [0, 45, 90, 135];
const BELL_POSITIONS = [52, 66, 80, 94, 108];

function Banner({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 3)`}>
      <Line d="M0 0V28" />
      <Shape
        color="persimmon"
        d="M0 1C8 -3 13 6 25 1C27 4 27 10 25 13C13 18 8 9 0 13Z"
      />
      <Cord color="straw" width={1.8} d="M4 6.5C10 5 14 11 21 8" />
    </g>
  );
}

function Carriage() {
  return (
    <>
      <Shape color="straw" d="M53 38H107V80H53Z" />
      <Shape color="leaf" d="M60 38H100V72H60Z" />
      <Line d="M60 50H100M60 57H100M60 64H100" />
      {BELL_POSITIONS.map((x) => (
        <Oval key={x} color="straw" at={[x, 42]} size={[3.8, 4.2]} />
      ))}
      <Shape
        color="indigo"
        d="M43 36C52 32 56 19 80 19S108 32 117 36C114 41 108 39 104 38H56C52 39 46 41 43 36Z"
      />
      <Line d="M68 21C65 26 64 31 64 37M92 21C95 26 96 31 96 37M80 19V37" />
    </>
  );
}

function GoldenWheel() {
  return (
    <g transform="translate(86 87)">
      {SPOKE_TURNS.map((turn) => (
        <g key={turn} transform={`rotate(${turn})`}>
          <path d="M0 -22V22" strokeWidth={5.6} />
          <Cord color="straw" width={2.2} d="M0 -22V22" />
        </g>
      ))}
      <Shape
        color="earth"
        fillRule="evenodd"
        d="M-27 0A27 27 0 1 1 27 0A27 27 0 1 1 -27 0ZM-20 0A20 20 0 1 1 20 0A20 20 0 1 1 -20 0Z"
      />
      <Oval color="earth" at={[0, 0]} size={[6.5, 6.5]} />
    </g>
  );
}

function Ox() {
  return (
    <>
      <Shape color="paper" d="M20 82V114H30V94H48V114H58L62 78Z" />
      <Shape color="soot" d="M20 108H30V114H20ZM48 108H58.5L58 114H48Z" />
      <Shape
        color="paper"
        d="M20 62C26 52 36 54 44 57C56 55 65 62 65 76C65 90 58 97 45 98C30 99 20 94 18 82Z"
      />
      <Shape
        color="straw"
        d="M11 53C2 49 1 40 6 33C8 41 12 45 18 47ZM23 49C29 47 34 41 33 32C40 39 38 51 28 56Z"
      />
      <Shape
        color="paper"
        d="M10 51C16 46 25 47 28 54C30 65 24 75 19 82C14 87 5 85 5 78C5 71 8 61 10 51Z"
      />
      <Shape
        color="straw"
        d="M7 71C13 70 20 74 20 80C15 88 5 85 5 78C5 75 6 73 7 71Z"
      />
      <Dots at={[[15, 61]]} r={1.9} />
      <Dots at={[[10, 77]]} r={1.3} />
    </>
  );
}

function Harness() {
  return (
    <>
      <Cord color="persimmon" width={3.4} d="M36 56C41 68 40 84 34 97" />
      <path d="M36 70L86 87" strokeWidth={7} />
      <Cord color="soot" width={3.4} d="M36 70L86 87" />
      <path d="M33 51L40 73" strokeWidth={7.4} />
      <Cord color="soot" width={3.8} d="M33 51L40 73" />
    </>
  );
}

export function WhiteOxCart() {
  return (
    <>
      <Banner x={55} />
      <Banner x={91} />
      <Carriage />
      <Ox />
      <Harness />
      <GoldenWheel />
    </>
  );
}
