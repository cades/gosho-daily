import { Cord, Shape } from "../gifts/shapes";
import { CommonerHead, HEAD_OUTLINES } from "./Commoner";

const LEGS = "M13 82H35V106H40C43 109 41 112 38 112H25V92L23 112H11L13 106Z";

const UPRIGHT = {
  head: "translate(-1 10) scale(.7)",
  robe: "M18 47C12 51 11 62 12 72L9 91H39L36 70C37 58 36 51 31 47Z",
  sash: "M14 70H35",
  hand: "M17 78C16 85 18 89 22 89C26 89 27 84 26 78Z",
  sleeve: "M17 54C14 60 14 70 14 80H28C30 70 30 60 28 54C26 50 19 50 17 54Z",
} as const;

const BENT = {
  head: "translate(41.7 6) rotate(35) scale(.7)",
  robe: "M9 91C4 70 12 46 30 41C40 40 45 52 38 61C33 68 33 78 36 91Z",
  sash: "M10 71C17 68 25 70 32 75",
  hand: "M40 82C39 90 42 94 45 94C49 94 50 88 49 82Z",
  sleeve: "M28 51C28 62 34 74 37 84H50C50 72 47 59 42 51C38 46 29 45 28 51Z",
} as const;

const POSTURES = { upright: UPRIGHT, bent: BENT } as const;

type Posture = (typeof POSTURES)[keyof typeof POSTURES];

function Person({ posture }: { posture: Posture }) {
  return (
    <>
      <Shape color="earth" d={LEGS} />
      <Shape color="indigo" d={posture.robe} />
      <Cord color="persimmon" width={4} d={posture.sash} />
      <Shape color="straw" d={posture.hand} />
      <Shape color="indigo" d={posture.sleeve} />
      <g transform={posture.head} strokeWidth={2.2}>
        <CommonerHead />
      </g>
    </>
  );
}

function Shadow({ posture }: { posture: Posture }) {
  return (
    <g className="fill-gift-soot stroke-gift-soot">
      <path d={LEGS} />
      <path d={posture.robe} />
      <path d={posture.hand} />
      <path d={posture.sleeve} />
      <g transform={posture.head}>
        {HEAD_OUTLINES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </g>
  );
}

export function BodyAndShadow({ posture }: { posture: keyof typeof POSTURES }) {
  return (
    <>
      <Shape color="paper" d="M48 3H118V104H48Z" />
      <Shape color="earth" d="M48 98H118V104H48Z" />
      <path
        className="fill-gift-soot"
        stroke="none"
        d="M11 112H40L94 104H65Z"
      />
      <g transform="translate(54 -8)">
        <Shadow posture={POSTURES[posture]} />
      </g>
      <Person posture={POSTURES[posture]} />
    </>
  );
}
