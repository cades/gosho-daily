import { Cord, Line, Shape } from "../gifts/shapes";
import { MoonMarks } from "./FullMoon";

export const POND =
  "M22 24C40 9 84 9 102 25C119 42 119 84 103 100C86 115 36 115 18 99C2 84 4 40 22 24Z";

function RippledMoon() {
  return (
    <>
      <g stroke="none">
        <Shape
          color="paper"
          d="M39 66Q35.6 66 34 63A30 30 0 1 1 88 63Q86.4 66 83 66ZM41 69H88A3 3 0 0 1 88 75H41A3 3 0 0 1 41 69ZM40 78H77A2.7 2.7 0 0 1 77 83.4H40A2.7 2.7 0 0 1 40 78ZM54 86.4H76A2.3 2.3 0 0 1 76 91H54A2.3 2.3 0 0 1 54 86.4Z"
        />
      </g>
      <g transform="translate(3 4)">
        <MoonMarks />
      </g>
    </>
  );
}

export function Rocks() {
  return (
    <>
      <Shape
        color="soot"
        d="M87 20C85 11 94 5 102 8C111 8 118 16 116 25C115 32 107 33 101 31C95 31 89 28 87 20Z"
      />
      <Shape
        color="earth"
        d="M76 109C74 99 84 92 92 95C98 92 110 95 114 103C117 111 112 115 104 115H84C79 115 77 113 76 109Z"
      />
      <Shape
        color="soot"
        d="M5 108C3 98 10 91 19 93C30 91 40 98 40 107C40 114 35 115 29 115H13C8 115 6 113 5 108Z"
      />
      <Line d="M94 15C98 13 102 14 104 17M86 103C88 100 91 100 94 101M14 101C17 99 21 99 24 101" />
    </>
  );
}

export function Reeds() {
  return (
    <Shape
      color="leaf"
      d="M12 95C6 78 4 58 7 38C12 56 15 74 18 93ZM18 94C17 74 19 52 27 30C28 54 27 76 25 94ZM24 95C25 84 30 72 40 64C36 76 32 86 31 96Z"
    />
  );
}

export function MoonInPond() {
  return (
    <>
      <Shape color="indigo" d={POND} />
      <RippledMoon />
      <Cord color="straw" width={2} d="M99 48H107M101 84H108M60 101H74" />
      <Reeds />
      <Rocks />
    </>
  );
}
