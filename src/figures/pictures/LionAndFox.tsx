import { Dots, Line, Oval, Shape } from "../gifts/shapes";

const MANE_CURLS = [
  { at: [73, 17], turn: 60 },
  { at: [54, 16], turn: 30 },
  { at: [38, 27], turn: 10 },
  { at: [30, 45], turn: -20 },
  { at: [34, 64], turn: -50 },
  { at: [50, 77], turn: -90 },
  { at: [70, 83], turn: -130 },
] as const;

export function Mane() {
  return (
    <>
      <Oval color="earth" at={[58, 48]} size={[28, 33]} turn={-20} />
      {MANE_CURLS.map(({ at: [x, y], turn }) => (
        <g key={turn} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <Oval color="earth" at={[0, 0]} size={[12.5, 12.5]} />
          <Line d="M-12.5 0C-10 9 6 9 6 0C6 -6 -3 -6 -3 0" />
        </g>
      ))}
    </>
  );
}

export function LionTail() {
  return (
    <Shape
      color="earth"
      d="M24 108C10 104 4 92 6 78C8 70 2 64 5 54C9 58 11 59 13 57C12 50 15 44 22 41C21 50 29 54 28 64C27 72 20 76 20 84C20 92 24 96 30 98Z"
    />
  );
}

function LionBody() {
  return (
    <>
      <Shape color="straw" d="M72 76L87 72V106H96C102 106 102 115 96 115H76Z" />
      <Shape
        color="straw"
        d="M44 58C28 66 16 82 17 102C17 110 22 115 30 115H82C88 115 88 106 82 106H79C78 98 82 90 82 78Z"
      />
      <Line d="M28 90C34 79 51 82 52 95C52 101 49 104 45 106H54C60 106 60 115 54 115M64 92L62 115M75 111.500V115" />
    </>
  );
}

export function LionFace() {
  return (
    <>
      <Shape color="persimmon" d="M74 46L102 41L92 72L76 68Z" />
      <Shape
        color="straw"
        d="M60 22C72 14 83 16 89 23C97 22 108 25 109 32C110 39 105 44 98 44C91 43 85 45 80 47C79 57 85 63 93 64C101 67 96 78 87 77C72 78 56 71 49 56C44 42 50 28 60 22Z"
      />
      <Shape color="paper" d="M89 44.500L92.500 52L96 44Z" />
      <Shape
        color="ink"
        d="M100 23C106 22 111 26 109 31C105 32 101 29 100 23Z"
      />
      <Shape
        color="earth"
        d="M68 28C71 17 84 15 91 24C86 23 83 25 81 30C77 26 73 26 68 28Z"
      />
      <Dots at={[[84, 32]]} r={2.4} />
      <Dots
        at={[
          [93, 35],
          [98, 37],
          [91, 39.5],
        ]}
      />
      <Oval color="straw" at={[57, 34]} size={[6.5, 7.5]} turn={-25} />
    </>
  );
}

export function RoaringLion() {
  return (
    <>
      <LionTail />
      <LionBody />
      <Mane />
      <LionFace />
    </>
  );
}

function FoxTail() {
  return (
    <>
      <Shape
        color="persimmon"
        d="M82 84C88 78 88 66 90 56C92 44 102 34 112 32C118 46 116 66 106 78C100 86 92 92 84 94Z"
      />
      <Shape
        color="paper"
        d="M91 52C93 43 102 34 112 32C115 39 116 46 115 53C110 49 107 50 105 54C101 49 96 49 91 52Z"
      />
    </>
  );
}

function FoxBody() {
  return (
    <>
      <Shape
        color="soot"
        d="M50 88L42 112H35C32 112 32 107 36 107L40 88ZM84 90L86 112H79C76 112 76 107 80 107L74 94Z"
      />
      <Shape
        color="persimmon"
        d="M38 66C48 72 60 74 72 74C84 74 92 80 91 90C91 98 94 104 96 112H89C85 112 85 108 87 107C83 104 79 101 76 97C68 99 60 98 56 97C54 102 54 108 54 112H47C43 112 43 108 46 107C44 99 36 92 34 80Z"
      />
      <Shape
        color="paper"
        d="M30 68L48 70C51 82 47 90 42 92C36 88 32 80 30 68Z"
      />
    </>
  );
}

function FoxHead() {
  return (
    <g transform="rotate(8 42 60)">
      <Shape color="persimmon" d="M46 46L59 31C63 42 61 52 54 58Z" />
      <Shape color="soot" d="M14 54L34 58L30 70L21 70Z" />
      <Shape
        color="persimmon"
        d="M33 43L42 24C49 31 52 40 52 48C56 58 52 70 42 75C34 78 25 79 18 77C13 75 14 70 19 70C25 70 29 68 31 63L12 55C7 53 8 47 12 47C20 47 27 46 33 43Z"
      />
      <Dots at={[[35, 53]]} r={2.2} />
      <Dots at={[[10.5, 50]]} r={2.8} />
    </g>
  );
}

export function BarkingFox() {
  return (
    <>
      <FoxTail />
      <FoxBody />
      <FoxHead />
    </>
  );
}
