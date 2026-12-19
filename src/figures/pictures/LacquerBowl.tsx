import { Cord, Line, Oval, Shape } from "../gifts/shapes";

function RushMat() {
  return (
    <>
      <Shape color="straw" d="M17 84H103L117 111H3Z" />
      <Line d="M12 93H26M94 93H108M8 102H112" />
    </>
  );
}

function Shine() {
  return (
    <g stroke="none">
      <Shape
        color="paper"
        d="M15 49C17 63 25 75 37 82C40 84 43 80 39 77C29 70 23 62 21 50C20 45 14 45 15 49ZM27 55C29 63 34 69 41 73C44 75 46 71 43 69C37 65 34 61 33 55C32 51 26 51 27 55Z"
      />
    </g>
  );
}

export function LacquerBowl() {
  return (
    <>
      <RushMat />
      <Shape color="ink" d="M39 84H81L84 98C74 103 46 103 36 98Z" />
      <Shape color="ink" d="M6 32C6 64 28 90 60 90C92 90 114 64 114 32Z" />
      <Oval color="soot" at={[60, 32]} size={[54, 19]} />
      <Cord color="straw" width={2.6} d="M78 20.5C88 22.5 95 25.5 99 29" />
      <Shine />
    </>
  );
}
