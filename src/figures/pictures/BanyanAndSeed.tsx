import { Cord, Line, Oval, Shape } from "../gifts/shapes";
import { type Limb, Limbs } from "./Limbs";

type Point = [number, number];

const FAR_FINGERS = [
  "M46 56C44 36 50 22 62 14",
  "M50 54C52 34 64 20 80 16",
  "M54 54C62 36 78 26 96 28",
];

const PINCHING_FINGERS = [
  "M52 64C62 44 84 40 92 58",
  "M50 88C64 96 80 94 91 82",
];

const PALM = "M24 72C30 58 44 48 58 50C64 60 62 74 64 86C58 100 44 108 34 108Z";

function FingerOutlines({ fingers }: { fingers: string[] }) {
  return fingers.map((d) => <path key={d} d={d} strokeWidth={18.6} />);
}

function FingerFills({ fingers }: { fingers: string[] }) {
  return fingers.map((d) => <Cord key={d} color="straw" d={d} width={15} />);
}

export function TinySeed() {
  return (
    <>
      {FAR_FINGERS.map((d) => (
        <g key={d}>
          <FingerOutlines fingers={[d]} />
          <FingerFills fingers={[d]} />
        </g>
      ))}
      <FingerOutlines fingers={PINCHING_FINGERS} />
      <Shape color="straw" d={PALM} />
      <FingerFills fingers={PINCHING_FINGERS} />
      <Cord
        color="persimmon"
        width={3}
        d="M106 62L112 58M108 71H115M106 80L112 84"
      />
      <Oval color="earth" at={[94, 70.5]} size={[4, 3.2]} turn={-20} />
      <Shape
        color="indigo"
        d="M2 76L26 62C36 74 42 92 42 110L16 118C6 106 2 92 2 76Z"
      />
      <Line d="M19 66C29 78 35 96 35 112" />
    </>
  );
}

const TRUNKS: Limb[] = [
  { width: 15, d: "M60 44V90" },
  { width: 5, d: "M58 62C48 56 38 54 30 46" },
  { width: 5, d: "M62 62C72 56 82 54 90 46" },
  { width: 3.4, d: "M14 48V92" },
  { width: 3.4, d: "M106 48V92" },
  { width: 2.6, d: "M36 50V74" },
  { width: 2.6, d: "M84 50V74" },
];

function OxCart({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-11 -11H8L18 -2" strokeWidth={2.6} />
      <Shape
        color="persimmon"
        d="M-10 -11L-12 -22C-5 -27 5 -27 10 -22L8 -11Z"
      />
      <Oval color="straw" at={[-1, -8]} size={[7.6, 7.6]} />
      <Line d="M-1 -15V-1M-8 -8H6" />
    </g>
  );
}

export function SpreadingBanyan() {
  return (
    <>
      <Shape
        color="earth"
        d="M2 98C20 82 100 82 118 98C118 112 98 117 60 117C22 117 2 112 2 98Z"
      />
      <Limbs limbs={TRUNKS} />
      <Shape
        color="leaf"
        d="M12 54C2 54 0 42 7 37C2 27 12 18 21 21C24 9 40 5 48 11C56 1 74 2 79 11C90 5 102 12 101 21C112 19 119 30 113 38C120 44 116 55 107 54C101 60 91 59 87 54C81 60 71 59 66 54C60 59 51 59 46 54C40 60 30 59 27 54C23 58 16 58 12 54Z"
      />
      <Line d="M18 36C22 32 28 33 30 37M38 22C42 18 48 19 50 23M68 20C72 16 78 17 80 21M50 42C54 38 60 39 62 43M88 34C92 30 98 31 100 35" />
      <OxCart at={[34, 96]} />
      <OxCart at={[86, 96]} />
      <OxCart at={[17, 114]} />
      <OxCart at={[56, 115]} />
      <OxCart at={[95, 114]} />
    </>
  );
}
