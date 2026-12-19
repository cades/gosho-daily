import { Cord, Line, Shape } from "../gifts/shapes";

function Flint() {
  return (
    <>
      <Shape color="soot" d="M-21 4L-13 -14L4 -19L19 -9L22 8L8 19L-12 17Z" />
      <Line d="M-13 -14L-4 -3L19 -9M-4 -3L-12 17M-4 -3L8 19" />
      <Cord color="straw" width={2.4} d="M-8 -12L2 -15" />
    </>
  );
}

function StoneSlab() {
  return (
    <>
      <Shape color="indigo" d="M-24 -2L-10 -14L18 -12L25 0L12 12L-16 10Z" />
      <Shape
        color="indigo"
        d="M-24 -2L-16 10L12 12L25 0V7L12 19L-16 17L-24 5Z"
      />
      <Cord color="straw" width={2.4} d="M-12 -5L-6 -9M0 4L9 4.5" />
    </>
  );
}

function Tinder() {
  return (
    <>
      <Shape
        color="straw"
        d="M14 112L4 109L12 103L3 98L14 94C16 89 19 86 23 84L19 76L30 79C35 76 39 75 44 74L45 65L54 72C60 71 66 71 72 73L80 65L80 75C86 77 90 79 94 82L104 77L101 88C105 91 107 94 108 98L118 98L109 105L115 111L104 113C80 117 36 117 14 112Z"
      />
      <Line d="M18 103C24 90 38 82 56 82M28 109C34 96 48 89 66 90M64 80C82 81 95 89 101 101M50 109C58 99 72 96 88 101M74 108C82 106 88 106 94 108M36 88C46 92 52 98 54 104M84 86C78 88 74 91 72 96" />
    </>
  );
}

function Hand() {
  return (
    <>
      <Shape
        color="straw"
        d="M14 25L26 22C33 18 43 19 47 25C50 30 48 34 45 35C49 38 48 43 44 44C46 48 43 52 39 51C38 55 33 56 29 54L14 53Z"
      />
      <Line d="M45 35L35 34M44 44L34 43M39 51L32 50" />
      <Shape color="indigo" d="M10 17L19 19C22 31 22 46 19 59L10 61Z" />
    </>
  );
}

function Sparks() {
  return (
    <Cord
      color="persimmon"
      width={3.4}
      d="M47 58L42 66M73 58L78 66M60 5V12M46 7L49 14M74 7L71 14"
    />
  );
}

function YoungFlame() {
  return (
    <>
      <Shape
        color="persimmon"
        d="M60 106C46 106 40 97 43 88C45 81 50 80 51 74C55 77 57 80 57 84C61 79 62 75 61 70C71 77 79 86 78 94C77 102 70 106 60 106Z"
      />
      <Shape
        color="paper"
        d="M60 106C53 106 50 101 52 96C54 92 59 91 60 86C66 92 69 96 68 100C67 104 64 106 60 106Z"
      />
    </>
  );
}

export function FireMaking({ tools }: { tools: "apart" | "together" }) {
  if (tools === "apart")
    return (
      <>
        <g transform="translate(29 34) scale(1.15)">
          <Flint />
        </g>
        <g transform="translate(88 34) scale(1.1)">
          <StoneSlab />
        </g>
        <Tinder />
      </>
    );
  return (
    <>
      <Tinder />
      <g transform="translate(0 -4)">
        <YoungFlame />
      </g>
      <g transform="translate(45 35)">
        <Flint />
      </g>
      <g transform="translate(77 34) rotate(68)">
        <StoneSlab />
      </g>
      <g transform="translate(-8 0)">
        <Hand />
      </g>
      <g transform="translate(128 0) scale(-1 1)">
        <Hand />
      </g>
      <Sparks />
    </>
  );
}
