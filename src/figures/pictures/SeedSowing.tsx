import { Line, Shape } from "../gifts/shapes";

type Point = [number, number];
type Placement = [...Point, number];

function Seed({ place: [x, y, turn] }: { place: Placement }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Shape color="paper" d="M-9.5 0C-6 -6.6 4 -7 9.5 0C4 7 -6 6.6 -9.5 0Z" />
      <Line d="M-4.5 .6C-1 -.8 2 -.6 4.5 .4" />
    </g>
  );
}

function SeedsAt({ places }: { places: Placement[] }) {
  return places.map((place) => <Seed key={place.join()} place={place} />);
}

export function Seeds() {
  return (
    <>
      <Shape
        color="straw"
        d="M40 70L105 46C111 43 117 48 115 55C112 68 106 76 98 84L60 92Z"
      />
      <Shape color="paper" d="M42 62L54 40L72 22L90 38L102 60L90 80H56Z" />
      <SeedsAt
        places={[
          [72, 17, -24],
          [60, 29, -50],
          [81, 29, 35],
          [69, 34, 12],
          [49, 43, -35],
          [91, 43, 55],
          [78, 45, -20],
          [62, 47, 20],
          [48, 58, 25],
          [99, 57, 25],
          [86, 59, -35],
          [70, 61, 6],
          [80, 73, -10],
        ]}
      />
      <Shape
        color="straw"
        d="M30 70C40 70 46 66 51 60C55 55 62 58 60 64C58 71 55 75 54 78C64 82 78 82 90 73L107 57C112 53 118 57 115 63C108 80 92 98 74 102C58 105 46 102 34 100Z"
      />
      <Line d="M101 80C97 79 94 77 92 74M86 94C82 92 79 88 78 84" />
      <Shape
        color="indigo"
        d="M2 72L30 62C36 72 39 90 37 106L10 116C4 104 2 86 2 72Z"
      />
      <Line d="M22 65C28 76 31 94 29 109" />
    </>
  );
}

const MOUND =
  "M3 116C3 101 11 94 21 94S39 101 40 106C42 99 50 94 60 94S78 100 80 106C82 99 90 94 99 94S117 101 117 116Z";

export function Sower() {
  return (
    <>
      <Shape color="earth" d={MOUND} />
      <Line d="M14 106H20M54 105H60M94 106H100" />
      <SeedsAt
        places={[
          [63, 74, 75],
          [83, 78, 50],
          [103, 72, 95],
          [44, 84, 110],
          [100, 92, 20],
        ]}
      />
      <Shape
        color="straw"
        d="M34 28C48 14 70 12 86 22C98 29 108 38 111 48C113 55 106 58 102 53L92 43C97 50 99 54 99 58C99 64 92 65 89 59L79 46C83 53 84 57 83 61C82 66 75 66 73 60L66 47C66 53 66 56 64 59C61 63 55 61 55 55L54 46C46 50 40 48 34 46Z"
      />
      <Shape
        color="indigo"
        d="M2 8L34 4C42 16 45 34 42 52L10 62C4 46 2 26 2 8Z"
      />
      <Line d="M26 5C33 18 36 38 34 54" />
    </>
  );
}

function Sprout({ at: [x, y], scale }: { at: Point; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Shape color="leaf" d="M-1.8 0V-12H1.8V0Z" />
      <Shape
        color="leaf"
        d="M0 -11C-3 -20 -11 -22 -17 -20C-16 -12 -9 -8 0 -11Z"
      />
      <Shape color="leaf" d="M0 -11C2 -20 10 -24 17 -22C16 -13 9 -8 0 -11Z" />
    </g>
  );
}

export function Field() {
  return (
    <>
      <Shape color="soot" d="M28 20H92L118 100V114H2V100Z" />
      <Shape color="earth" d="M32 20H47L35 105C34 115 4 115 5 105Z" />
      <Shape color="earth" d="M52 20H68L76 105C77 115 43 115 44 105Z" />
      <Shape color="earth" d="M73 20H88L115 105C116 115 86 115 85 105Z" />
      {[20, 60, 100].map((x) => (
        <Sprout key={x} at={[x, 101]} scale={1} />
      ))}
      {[31, 60, 89].map((x) => (
        <Sprout key={x} at={[x, 63]} scale={0.78} />
      ))}
      {[38, 60, 82].map((x) => (
        <Sprout key={x} at={[x, 34]} scale={0.6} />
      ))}
    </>
  );
}
