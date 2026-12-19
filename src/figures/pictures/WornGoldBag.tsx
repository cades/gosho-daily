import { Cord, Line, Shape } from "../gifts/shapes";

type Placement = { at: [number, number]; turn?: number };

function Nugget({ at: [x, y], turn = 0 }: Placement) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Shape
        color="straw"
        d="M-8 1C-9 -5 -4 -8 0 -7C5 -9 9 -4 8 0C9 5 4 8 0 6C-4 8 -8 6 -8 1Z"
      />
      <Shape
        color="earth"
        stroke="none"
        d="M7 -4C9 5 4 7 0 5C-4 7 -7 5 -7 1C-1 4 4 2 7 -4Z"
      />
    </g>
  );
}

export function Gleam({ at: [x, y] }: Placement) {
  return (
    <Shape
      color="paper"
      transform={`translate(${x} ${y})`}
      d="M0 -8C1 -2 2 -1 8 0C2 1 1 2 0 8C-1 2 -2 1 -8 0C-2 -1 -1 -2 0 -8Z"
    />
  );
}

function Grime() {
  return (
    <g stroke="none">
      <Shape
        color="earth"
        d="M12 92C18 88 22 97 29 95C35 94 35 104 43 103C52 102 54 109 63 107C72 104 78 109 86 104C92 98 100 102 108.5 94C110 108 100 114 60 114C22 114 10 110 12 92Z"
      />
      <Shape
        color="ink"
        opacity={0.35}
        d="M84 58C88 53 96 58 95 64C101 68 96 77 90 74C84 76 80 70 84 66C81 63 81 60 84 58ZM42 50C48 47 54 51 52 56C49 61 40 58 42 50Z"
      />
      <Shape color="leaf" d="M97 80C101 78 104 83 101 86C98 88 94 83 97 80Z" />
    </g>
  );
}

export function WornGoldBag() {
  return (
    <>
      <Shape color="ink" d="M29 25C36 12 84 12 91 25L82 42H38Z" />
      <Nugget at={[44, 22]} turn={-15} />
      <Nugget at={[76, 22]} turn={20} />
      <Nugget at={[60, 15]} />
      <Nugget at={[57, 27]} turn={-10} />
      <Shape
        color="soot"
        d="M27 23C34 32 41 28 47 32L52 40L57 32C63 33 67 29 73 33L76 37L80 31C85 30 89 27 93 23C97 30 89 38 84 43C102 54 114 78 110 98C108 112 96 115 60 115C24 115 12 112 10 98C6 78 18 54 36 43C31 38 23 30 27 23Z"
      />
      <Grime />
      <Cord color="persimmon" width={4} d="M36 44C50 49 70 49 84 44" />
      <Shape
        color="ink"
        d="M45 80C46 74 50 75 52 67C57 71 62 68 67 70C72 69 76 73 85 70C81 77 88 82 85 90C82 97 75 95 74 103C68 98 62 101 56 100C50 99 50 94 42 94C47 89 44 85 45 80Z"
      />
      <Nugget at={[58, 79]} turn={10} />
      <Nugget at={[75, 80]} turn={-15} />
      <Nugget at={[58, 92]} turn={-10} />
      <Nugget at={[72, 92]} turn={12} />
      <Shape color="earth" d="M18 68L36 61L40 79L21 85Z" />
      <Line d="M22 63L25 70M31 59.5L33 66.5M35.5 71L42.5 69.5M16 76.5L23 75M27 79.5L29 86.5" />
      <Nugget at={[103, 109]} />
      <Nugget at={[15, 110]} turn={20} />
      <Gleam at={[100, 12]} />
      <Gleam at={[20, 14]} />
    </>
  );
}
